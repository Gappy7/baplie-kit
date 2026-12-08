import type { Segment } from "../../edifact/types.js";
import type { GroupRule } from "../grammar/engine.js";
import { hasIso6346Shape } from "../iso6346.js";
import { MapperBase, type MapperOptions, nonEmpty } from "../mapper-base.js";
import type {
  DangerousGood,
  Equipment,
  PlanParty,
  Reefer,
  ReeferSetting,
  SourceSpan,
  StowageLocation,
} from "../model.js";
import { type ParsedPosition, parsePosition } from "../position.js";
import { decodeSizeType } from "../sizetype.js";
import { cv, el, ensure, lengthOf, num, opt, partyOf, toKg } from "../util.js";
import { V2_GRAMMAR } from "./grammar.js";
import * as Q from "./qualifiers.js";

export type V2MapperOptions = MapperOptions;

const MIG = "BAPLIE 2.2.1 MIG ch. 4";

/** Cargo data of a v2 cell that is collected before it can be attached to its equipment. */
interface Cell {
  group: SourceSpan;
  /** Units of this cell: the leading one first (EQD of the first grp3). */
  units: Equipment[];
  setting: ReeferSetting;
  tmp: boolean;
  rng: boolean;
  /** First `LOC+11`, for the Q-V2-LOC-1 note. */
  discharge?: Segment;
  /** A `LOC+13` or `LOC+83` follows `LOC+11`: it may be the first, not the final, POD. */
  furtherPort: boolean;
  eqd: boolean;
  trigger: Segment;
  rff: boolean;
}

/**
 * Maps the segments of one BAPLIE 2.2.1 message (UNH…UNT) to a `StowagePlan`. v2 hangs the cargo
 * data (weight, temperature, ports, references) on the cell (grp2) and the equipment (grp3) after
 * it, so one `Equipment` is created when the cell opens and receives both. Repeated cells with the
 * same `LOC+147` are merged into one location (pp. 13, 35).
 */
export class V2Mapper extends MapperBase {
  protected readonly mig = MIG;
  protected readonly label = "BAPLIE 2.2.1";

  private cell: Cell | undefined;
  private dg: DangerousGood | undefined;

  constructor(o: V2MapperOptions) {
    super(o, V2_GRAMMAR);
  }

  protected posRef(pos: string): string {
    return `${MIG} p. ${pos}`;
  }

  // ---- grammar events --------------------------------------------------------------------

  open(g: GroupRule, trigger: Segment) {
    switch (g.name) {
      case "grp2": {
        const group = this.span(trigger);
        const eq = this.newUnit(trigger);
        this.loc = undefined;
        this.eq = eq;
        this.cell = {
          group,
          units: [eq],
          setting: {},
          tmp: false,
          rng: false,
          furtherPort: false,
          eqd: false,
          trigger,
          rff: false,
        };
        break;
      }
      case "grp3": {
        const c = this.cell;
        // A second grp3 in one cell is a further unit: the cargo data stays with the first.
        if (c?.eqd) {
          const eq = this.newUnit(trigger);
          c.units.push(eq);
          this.loc?.equipment.push(eq);
          this.eq = eq;
        }
        if (c) c.eqd = true;
        break;
      }
      case "grp4":
        this.dg = undefined;
        break;
    }
  }

  close(g: GroupRule) {
    switch (g.name) {
      case "grp2": {
        const c = this.cell;
        if (c) {
          this.closeReefer(c);
          if (!c.rff) this.variant("v2-rff-missing", c.trigger);
          if (c.discharge && c.furtherPort) this.variant("v2-loc11-ambiguous", c.discharge);
          const end = this.lastIdx;
          c.group.segmentCount = end - c.group.segmentIndex + 1;
          for (const u of c.units) u.source.segmentCount = end - u.source.segmentIndex + 1;
        }
        this.cell = undefined;
        this.loc = undefined;
        this.eq = undefined;
        break;
      }
      case "grp4":
        this.dg = undefined;
        break;
    }
  }

  /** TMP/RNG of the cell become the reefer of the leading unit; no TMP = not plugged in (p. 20). */
  private closeReefer(c: Cell) {
    const lead = c.units[0];
    if (!lead || (!c.tmp && !c.rng)) return;
    const r: Reefer = { active: c.tmp, schedule: [c.setting] };
    if (c.setting.setTemp) r.setTemp = c.setting.setTemp;
    if (c.setting.range) r.range = c.setting.range;
    lead.reefer = r;
  }

  private newUnit(trigger: Segment): Equipment {
    return {
      idKind: "missing",
      kind: "",
      sizeTypePartial: false,
      weights: {},
      ports: { other: [] },
      dangerousGoods: [],
      handling: [],
      attributes: [],
      bookingRefs: [],
      freeTexts: [],
      attached: [],
      source: this.span(trigger),
    };
  }

  segment(_rule: { tag: string }, s: Segment, path: readonly string[]) {
    this.curPath = path;
    this.lastIdx = s.span.segmentIndex;
    switch (path[path.length - 1] ?? "") {
      case "":
        return this.header(s);
      case "grp1":
        return this.grp1(s);
      case "grp2":
        return this.grp2(s);
      case "grp3":
        return this.grp3(s);
      case "grp4":
        return this.grp4(s);
    }
  }

  // ---- message level ---------------------------------------------------------------------

  private header(s: Segment) {
    switch (s.tag) {
      case "UNH":
        return this.unh(s);
      case "BGM": {
        // C002 is not used in v2 (p. 3); 1004 document number, 1225 function.
        const doc = cv(s, 1, 0);
        if (doc !== "") this.plan.extensions.documentNumber = doc;
        const fn = cv(s, 2, 0);
        if (fn !== "") this.plan.extensions.messageFunction = fn;
        return;
      }
      case "DTM": {
        if (cv(s, 0, 0) !== "137") return this.reject(s, "unknown-qualifier", "only DTM+137 here");
        const d = this.dtm(s);
        if (d) this.plan.extensions.messageDate = d;
        return;
      }
      case "RFF": {
        const c = el(s, 0);
        if (!Q.RFF_HEADER.has(c[0] ?? "") || (c[1] ?? "") === "") {
          return this.reject(s, "unknown-qualifier", `RFF ${c[0] ?? ""}`);
        }
        this.variant("v2-header-rff", s);
        ensure(this.plan.extensions, "relatedMessages", []).push({
          qualifier: c[0] ?? "",
          reference: c[1] ?? "",
        });
        return;
      }
      case "NAD": {
        const qual = cv(s, 0);
        const party = partyOf(el(s, 1));
        if (!Q.NAD_HEADER.has(qual) || !party) {
          return this.reject(s, party ? "unknown-qualifier" : "malformed", `NAD ${qual}`);
        }
        this.variant("v2-header-nad", s);
        ensure(this.plan.extensions, "parties", []).push({
          qualifier: qual,
          party,
          contacts: [],
        });
      }
    }
  }

  private grp1(s: Segment) {
    const v = this.plan.voyage;
    switch (s.tag) {
      case "TDT":
        return this.tdt(s);
      case "LOC": {
        const t = Q.LOC_PORT[cv(s, 0)];
        if (!t) return this.reject(s, "unknown-qualifier", `LOC ${cv(s, 0)}`);
        const p = this.port(s);
        if (p) v[t.to] = p;
        return;
      }
      case "DTM": {
        const t = Q.DTM_PORT[cv(s, 0, 0)];
        if (!t) return this.reject(s, "unknown-qualifier", `DTM ${cv(s, 0, 0)}`);
        const d = this.dtm(s);
        if (!d) return;
        if (v.dates[t.to]) return this.reject(s, "malformed", `second DTM ${t.to}`);
        v.dates[t.to] = d;
        return;
      }
      case "RFF":
        if (cv(s, 0, 0) !== "VON" || cv(s, 0, 1) === "") {
          return this.reject(s, "unknown-qualifier", `RFF ${cv(s, 0, 0)}`);
        }
        v.loadingVoyage = cv(s, 0, 1);
        return;
      case "FTX":
        this.variant("v2-grp1-ftx", s);
        ensure(this.plan.extensions, "notes", []).push(this.text(s));
    }
  }

  /** `TDT+20+<voyage>+++<carrier:172:agency>+++<id:1131:3055:name:nationality>` (p. 7–8). */
  private tdt(s: Segment) {
    const v = this.plan.voyage;
    if (cv(s, 0) !== "20") return this.reject(s, "unknown-qualifier", `TDT ${cv(s, 0)}`);
    if (cv(s, 1) !== "") v.voyageNumber = cv(s, 1);
    const op = partyOf(el(s, 4));
    if (op) v.vessel.operator = op;
    const [id = "", list = "", , name = "", nationality = ""] = el(s, 7);
    if (name !== "") v.vessel.name = name;
    if (nationality !== "") v.vessel.nationality = nationality;
    if (id === "") {
      // Nothing where the manual puts C222: do not drop a vessel id sent elsewhere unnoticed.
      if (name === "" && s.elements.slice(5).some((e) => e.some(nonEmpty))) {
        this.reject(s, "malformed", "vessel identification not found where p. 7 puts it");
      }
      return;
    }
    const t = Q.TDT_1131[list];
    if (t) v.vessel[t.to] = id;
    else this.reject(s, "unknown-qualifier", `vessel id list '${list}' (ZZZ may be an IMO number)`);
  }

  // ---- stowage cell (grp2) ---------------------------------------------------------------

  private grp2(s: Segment) {
    const e = this.eq;
    const c = this.cell;
    if (!e || !c) return this.reject(s, "malformed", "no cell");
    switch (s.tag) {
      case "LOC":
        return cv(s, 0) === "147" ? this.cellLoc(s, e, c) : this.cargoPort(s, e, c);
      case "GID":
        return this.gid(s);
      case "GDS": {
        const code = cv(s, 0, 0);
        if (code === "") return this.reject(s, "malformed", "GDS without a code");
        ensure(this.ext(), "hsCodes", []).push(code);
        return;
      }
      case "FTX":
        return this.cellFtx(s, e);
      case "MEA":
        return this.mea(s, e);
      case "DIM":
        return this.dim(s, e);
      case "TMP":
        return this.tmp(s, c);
      case "RNG":
        return this.rng(s, c);
      case "RFF":
        return this.cellRff(s, e);
    }
  }

  private cellLoc(s: Segment, e: Equipment, c: Cell) {
    const [raw = "", list = "", agency = ""] = el(s, 1);
    const unknown = agency === "ZZZ"; // agreed non-ISO format (p. 13): never normalised
    const p: ParsedPosition = unknown
      ? { raw, scheme: "unknown", deck: "unknown", padded: false }
      : parsePosition(raw, { list, agency });
    if (agency === "") this.variant("v2-loc147-no-agency", s);
    if (p.padded) this.variant("pos-6digit", s);
    const key = `${p.scheme}:${p.iso9711 ?? p.raw}`;
    const known = this.byPosition.get(key);
    if (known) {
      this.loc = known;
      known.sourceGroups.push(c.group);
      known.equipment.push(e);
      this.o.emit({
        ruleId: "BPL-SYN-006",
        severity: "info",
        message: `Location ${p.raw} declared in more than one cell: merged, equipment kept in order`,
        location: this.where(s),
        migRef: `${MIG} p. 13 (Q-V2-STR-3)`,
      });
      return;
    }
    const { padded: _padded, ...position } = p;
    const l: StowageLocation = {
      position,
      status: "occupied",
      equipment: [e],
      source: c.group,
      sourceGroups: [c.group],
    };
    this.loc = l;
    this.byPosition.set(key, l);
    this.plan.locations.push(l);
  }

  private cargoPort(s: Segment, e: Equipment, c: Cell) {
    const qual = cv(s, 0);
    const t = Q.LOC_CARGO[qual];
    if (!t) return this.reject(s, "unknown-qualifier", `LOC ${qual}`);
    const p = this.port(s);
    if (!p) return;
    if (t.to === "other") {
      e.ports.other.push({ qualifier: qual, port: p });
    } else if (e.ports[t.to]) {
      return this.reject(s, "malformed", `second LOC+${qual}`);
    } else {
      e.ports[t.to] = p;
    }
    if (qual === "11") c.discharge = s;
    else if (qual === "13" || qual === "83") c.furtherPort = true;
  }

  /** `GID++<packages>:<type>` (p. 14). */
  private gid(s: Segment) {
    const [n = "", type = ""] = el(s, 1);
    const count = num(n);
    if (n !== "" && count === undefined) return this.reject(s, "malformed", "GID package count");
    if (n === "" && type === "") return this.reject(s, "malformed", "GID without a value");
    this.ext().packages = { ...(count !== undefined && { count }), ...opt("type", type) };
  }

  private cellFtx(s: Segment, e: Equipment) {
    const qual = cv(s, 0);
    const code = cv(s, 3, 0);
    if (qual === "AAY" && cv(s, 2, 0) !== "") {
      ensure(this.ext(), "vgmDocs", []).push({ code: cv(s, 2, 0), fields: el(s, 3) });
      return;
    }
    if (Q.FTX_TEXT.has(qual) || qual === "AAY") {
      e.freeTexts.push(this.text(s));
      return;
    }
    if (qual !== "HAN" && qual !== "CLR" && qual !== "SIN") {
      return this.reject(s, "unknown-qualifier", `FTX ${qual}`);
    }
    const known =
      qual === "HAN"
        ? Q.FTX_HAN.has(code)
        : qual === "CLR"
          ? Q.FTX_CLR.has(code)
          : Q.FTX_SIN.has(code) || Q.FTX_SIN_FLOW.test(code);
    if (known) {
      const entry = { code, list: Q.FTX_LIST[qual] };
      if (qual === "HAN") e.handling.push(entry);
      else e.attributes.push(entry);
    } else if (qual === "SIN") {
      e.freeTexts.push(this.text(s)); // SIN may carry free text (p. 16)
    } else {
      this.reject(s, "unknown-qualifier", `FTX ${qual} code '${code}'`);
    }
  }

  private mea(s: Segment, e: Equipment) {
    const code = cv(s, 0);
    const t = Q.MEA_6311[code];
    if (!t) return this.reject(s, "unknown-qualifier", `MEA ${code}`);
    const unit = cv(s, 2, 0);
    const kg = unit === "KGM" || unit === "LBR" ? toKg(unit, cv(s, 2, 1)) : undefined;
    const key = t.to === "gross" ? "grossKg" : "vgmKg";
    if (kg === undefined || e.weights[key] !== undefined) {
      return this.reject(s, "malformed", `MEA ${code}: weight unit/value or duplicate`);
    }
    e.weights[key] = kg;
  }

  private dim(s: Segment, e: Equipment) {
    const qual = cv(s, 0);
    const c = el(s, 1);
    const unit = c[0] ?? "";
    const oog = Q.DIM_OOG[qual];
    if (oog) {
      const l = lengthOf(unit, c[oog.at]);
      if (!l || e.oog?.[oog.to]) {
        return this.reject(
          s,
          "malformed",
          `DIM ${qual} value not in the expected position or twice`,
        );
      }
      ensure(e, "oog", {})[oog.to] = l;
      return;
    }
    if (!Q.DIM_OTHER.has(qual)) return this.reject(s, "unknown-qualifier", `DIM ${qual}`);
    const length = num(c[1]);
    const width = num(c[2]);
    const height = num(c[3]);
    if (unit === "" || (length === undefined && width === undefined && height === undefined)) {
      return this.reject(s, "malformed", `DIM ${qual} without unit or value`);
    }
    ensure(this.ext(), "dimensions", []).push({
      qualifier: qual,
      unit,
      ...(length !== undefined && { length }),
      ...(width !== undefined && { width }),
      ...(height !== undefined && { height }),
    });
  }

  private tmp(s: Segment, c: Cell) {
    if (cv(s, 0) !== "2") return this.reject(s, "unknown-qualifier", `TMP ${cv(s, 0)}`);
    const [v = "", unit = ""] = el(s, 1);
    const n = num(v);
    if (n === undefined || (unit !== "CEL" && unit !== "FAH")) {
      return this.reject(s, "malformed", "TMP value or unit");
    }
    c.tmp = true;
    c.setting.setTemp = { value: n, unit };
  }

  private rng(s: Segment, c: Cell) {
    const qual = cv(s, 0);
    if (qual !== Q.RNG_REFERENCE && qual !== Q.RNG_VARIANT) {
      return this.reject(s, "unknown-qualifier", `RNG ${qual}`);
    }
    const [unit = "", min = "", max = ""] = el(s, 1);
    const lo = num(min);
    const hi = num(max);
    if ((unit !== "CEL" && unit !== "FAH") || (lo === undefined && hi === undefined)) {
      return this.reject(s, "malformed", "RNG unit or values");
    }
    if (qual === Q.RNG_VARIANT) this.variant("v2-rng-5", s);
    c.rng = true;
    c.setting.range = {
      unit,
      ...(lo !== undefined && { min: lo }),
      ...(hi !== undefined && { max: hi }),
    };
  }

  private cellRff(s: Segment, e: Equipment) {
    const [qual = "", value = ""] = el(s, 0);
    if (this.cell) this.cell.rff = true;
    if (!Q.RFF_CELL.has(qual)) return this.reject(s, "unknown-qualifier", `RFF ${qual}`);
    if (value === "") return this.reject(s, "malformed", `RFF ${qual} without a value`);
    // The mandatory RFF carries a dummy where nothing is known (p. 24): no information, no diag.
    if (qual !== "ET" && value === Q.RFF_DUMMY) return;
    if (qual === "BN") e.bookingRefs.push(value);
    else ensure(this.ext(), "references", []).push({ qualifier: qual, value });
  }

  // ---- equipment (grp3) ------------------------------------------------------------------

  private grp3(s: Segment) {
    const e = this.eq;
    if (!e) return this.reject(s, "malformed", "no equipment");
    switch (s.tag) {
      case "EQD":
        return this.eqd(s, e);
      case "EQA": {
        const id = cv(s, 1, 0);
        if (!Q.EQA_8053.has(cv(s, 0)) || id === "") {
          return this.reject(s, "malformed", "EQA kind or id");
        }
        e.attached.push({ kind: cv(s, 0), id });
        return;
      }
      case "NAD":
        return this.cellNad(s, e);
    }
  }

  private eqd(s: Segment, e: Equipment) {
    e.kind = cv(s, 0);
    const [id = "", list = ""] = el(s, 1);
    if (id !== "") {
      e.id = id;
      // v2 has no way to declare an id non-ISO (Q-V2-EQD-3): kind from the shape.
      e.idKind = e.kind === "BB" ? "breakbulk" : hasIso6346Shape(id) ? "iso6346" : "non-iso";
      if (list !== "") e.idList = list;
    }
    const size = cv(s, 2, 0);
    if (size !== "") {
      e.sizeType = size;
      const d = decodeSizeType(size);
      if (d) {
        // `x999` = length only, `xx99` = length and height (p. 25); `9999` = nothing known.
        const placeholder = size.endsWith("99");
        e.sizeTypePartial = d.partial || placeholder;
        if (d.lengthFt !== undefined) e.lengthFt = d.lengthFt;
        if (!size.endsWith("999")) e.heightCode = d.heightCode;
        if (d.typeGroup !== undefined && !placeholder) e.typeGroup = d.typeGroup;
      }
    }
    const status = cv(s, 4);
    if (status !== "") this.ext().equipmentStatus = status;
    const fe = cv(s, 5);
    const t = Q.EQD_8169[fe];
    if (t) e.fullEmpty = t.to;
    else if (fe !== "") this.reject(s, "unknown-qualifier", `EQD 8169 ${fe}`);
  }

  private cellNad(s: Segment, e: Equipment) {
    const qual = cv(s, 0);
    const party = partyOf(el(s, 1));
    if (!party) return this.reject(s, "malformed", `NAD ${qual} without a party code`);
    if (qual === Q.NAD_CELL_CA) {
      const p: PlanParty = { qualifier: qual, party, contacts: [] };
      ensure(this.ext(), "parties", []).push(p);
    } else if (qual === Q.NAD_CELL_CF && !e.operator) {
      this.variant("v2-nad-cf", s);
      e.operator = party;
    } else {
      this.reject(s, qual === Q.NAD_CELL_CF ? "malformed" : "unknown-qualifier", `NAD ${qual}`);
    }
  }

  // ---- dangerous goods (grp4) ------------------------------------------------------------

  private grp4(s: Segment) {
    return s.tag === "DGS" ? this.dgs(s) : this.dgFtx(s);
  }

  private dgs(s: Segment) {
    if (cv(s, 0) !== Q.DGS_8273) return this.reject(s, "unknown-qualifier", `DGS ${cv(s, 0)}`);
    const dg: DangerousGood = {
      regulation: "IMD",
      subsidiaryRisks: [],
      segregationGroups: [],
      specialHazards: [],
      measurements: [],
      contacts: [],
    };
    const [cls = "", page = ""] = el(s, 1);
    if (cls !== "") dg.imdgClass = cls;
    if (page !== "") dg.imdgPage = page;
    if (cv(s, 2, 0) !== "") dg.unNumber = cv(s, 2, 0);
    const [fp = "", fpUnit = ""] = el(s, 3);
    if (fp !== "") {
      const n = num(fp);
      if (n === undefined) this.reject(s, "malformed", "DGS flashpoint");
      else dg.flashpoint = { value: n, unit: fpUnit };
    }
    if (cv(s, 4) !== "") dg.packingGroup = cv(s, 4);
    if (cv(s, 5) !== "") dg.emsNumber = cv(s, 5);
    if (cv(s, 6) !== "") dg.mfag = cv(s, 6);
    // 8126 (element 7) is not used; C235 and C236 follow it in the D.95B directory (p. 29–30).
    if (cv(s, 8, 0) !== "") dg.hazardIdNumber = cv(s, 8, 0);
    if (cv(s, 8, 1) !== "") dg.substanceNumber = cv(s, 8, 1);
    const labels = el(s, 9).filter(nonEmpty);
    if (labels.length > 0) dg.labelMarkings = labels;
    this.dg = dg;
    this.eq?.dangerousGoods.push(dg);
  }

  /** `FTX+AAD+++<name>:<net kg>:<planner ref>`; `NIL` when only the weight/reference is sent. */
  private dgFtx(s: Segment) {
    const dg = this.dg;
    const qual = cv(s, 0);
    if (!dg || !Q.DG_FTX.has(qual)) return this.reject(s, "unknown-qualifier", `FTX ${qual}`);
    const [text = "", weight = "", ref = ""] = el(s, 3);
    const net = weight === "" ? undefined : toKg("KGM", weight);
    if (weight !== "" && net === undefined) {
      return this.reject(s, "malformed", "FTX net weight (4440.2) is not a number");
    }
    if (text !== "" && text !== "NIL") {
      if (qual === "AAD") dg.properShippingName = text;
      else dg.additionalInfo = text;
    }
    if (net !== undefined) dg.netWeightKg = net;
    if (ref !== "") dg.plannerRef = ref;
  }
}
