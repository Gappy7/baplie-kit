import type { Segment } from "../../edifact/types.js";
import type { GroupRule } from "../grammar/engine.js";
import { hasIso6346Shape } from "../iso6346.js";
import { MapperBase, type MapperOptions, nonEmpty } from "../mapper-base.js";
import type {
  Contact,
  DangerousGood,
  DateValue,
  Equipment,
  PlanParty,
  Reefer,
  ReeferSetting,
  SourceSpan,
  StowageLocation,
} from "../model.js";
import { parsePosition } from "../position.js";
import { decodeSizeType } from "../sizetype.js";
import { cv, el, ensure, lengthOf, num, opt, partyOf, toKg } from "../util.js";
import { V3_GRAMMAR } from "./grammar.js";
import * as Q from "./qualifiers.js";

export type V3MapperOptions = MapperOptions;

const MIG = "BAPLIE 3.1.1 MIG §4.4";

/**
 * Maps the segments of one BAPLIE 3.1 message (UNH…UNT) to a `StowagePlan`. Event visitor over
 * the table-driven grammar: no lookahead, only structural diagnostics (BPL-SYN-005..009).
 */
export class V3Mapper extends MapperBase {
  protected readonly mig = MIG;
  protected readonly label = "BAPLIE 3.1";

  private locGroup: SourceSpan | undefined;
  private related: { qualifier: string; reference: string; date?: DateValue } | undefined;
  private party: PlanParty | undefined;
  private contactTarget: Contact[] | undefined;
  private contact: Contact | undefined;
  private sg8: { qualifier: string; unlocode?: string } | undefined;
  private setting: ReeferSetting | undefined;
  private dg: DangerousGood | undefined;

  constructor(o: V3MapperOptions) {
    super(o, V3_GRAMMAR);
  }

  // ---- grammar events --------------------------------------------------------------------

  open(g: GroupRule, trigger: Segment) {
    switch (g.name) {
      case "SG6":
        this.locGroup = this.span(trigger);
        this.loc = undefined;
        this.eq = undefined;
        break;
      case "SG7": {
        const eq: Equipment = {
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
        this.eq = eq;
        this.loc?.equipment.push(eq);
        break;
      }
      case "SG8":
        this.sg8 = undefined;
        break;
      case "SG9":
        this.setting = {};
        break;
      case "SG11":
        this.dg = undefined;
        break;
      case "SG3":
        this.contactTarget = this.party?.contacts;
        this.contact = undefined;
        break;
      case "SG12":
        this.contactTarget = undefined;
        this.contact = undefined;
        break;
    }
  }

  close(g: GroupRule) {
    switch (g.name) {
      case "SG6": {
        const l = this.loc;
        if (l) {
          l.status = l.blockReason ? "blocked" : l.equipment.length > 0 ? "occupied" : "empty";
        }
        if (this.locGroup)
          this.locGroup.segmentCount = this.lastIdx - this.locGroup.segmentIndex + 1;
        this.loc = undefined;
        this.eq = undefined;
        break;
      }
      case "SG7":
        if (this.eq) this.eq.source.segmentCount = this.lastIdx - this.eq.source.segmentIndex + 1;
        this.eq = undefined;
        break;
      case "SG9":
        this.closeReefer();
        break;
      case "SG11":
        this.dg = undefined;
        break;
    }
  }

  private closeReefer() {
    const r = this.eq?.reefer;
    const first = r?.schedule[0];
    if (!r || !first) return;
    if (first.setTemp) r.setTemp = first.setTemp;
    if (first.range) r.range = first.range;
    if (first.settingUnknown) r.settingUnknown = true;
    if (first.from) r.from = first.from;
  }

  segment(rule: { tag: string }, s: Segment, path: readonly string[]) {
    this.curPath = path;
    this.lastIdx = s.span.segmentIndex;
    const g = path[path.length - 1] ?? "";
    switch (g) {
      case "":
        return this.header(s);
      case "SG1":
        return this.sg1(s);
      case "SG2":
        return this.sg2(s);
      case "SG3":
      case "SG12":
        return this.contactSeg(s);
      case "SG4":
        return this.sg4(s);
      case "SG5":
        return this.sg5(s);
      case "SG6":
        return this.sg6(s);
      case "SG7":
        return this.sg7(s);
      case "SG8":
        return this.sg8seg(s);
      case "SG9":
        return this.sg9(s);
      case "SG10":
        return this.sg10(s);
      case "SG11":
        return this.sg11(s);
    }
    void rule;
  }

  // ---- message level ---------------------------------------------------------------------

  private header(s: Segment) {
    switch (s.tag) {
      case "UNH":
        return this.unh(s);
      case "BGM":
        return this.bgm(s);
      case "DTM": {
        if (cv(s, 0, 0) !== "137") return this.reject(s, "unknown-qualifier", "only DTM+137 here");
        const d = this.dtm(s);
        if (d) this.plan.extensions.messageDate = d;
        return;
      }
      case "UNS":
        if (cv(s, 0) !== "D") this.reject(s, "malformed", "UNS must be UNS+D");
        return;
    }
  }

  private bgm(s: Segment) {
    const m = this.plan.meta;
    const c002 = el(s, 0);
    const scope = Q.BGM_1001[c002[0] ?? ""];
    if (scope) m.scope = scope.to;
    else if (nonEmpty(c002[0] ?? "")) this.reject(s, "unknown-qualifier", `BGM type ${c002[0]}`);
    let detail = c002[3] ?? "";
    if (detail === "" && Q.BGM_1000.has(c002[2] ?? "")) {
      detail = c002[2] ?? "";
      this.variant("bgm-c002-layout", s);
    }
    if (Q.BGM_1000.has(detail)) m.scopeDetail = detail as "SINGLEOP" | "LOADONLY";
    else if (detail !== "") this.reject(s, "unknown-qualifier", `BGM 1000 ${detail}`);
    const doc = cv(s, 1, 0);
    if (doc !== "") this.plan.extensions.documentNumber = doc;
    let stage = cv(s, 4);
    if (stage === "" && cv(s, 3) !== "") {
      stage = cv(s, 3);
      this.variant("bgm-stage-4343", s);
    }
    const st = Q.BGM_1373[stage];
    if (st) m.stage = st.to;
    else if (stage !== "") this.variant("bgm-stage-code", s);
  }

  private sg1(s: Segment) {
    if (s.tag === "RFF") {
      const c = el(s, 0);
      if (!Q.RFF_HEADER.has(c[0] ?? "") || (c[1] ?? "") === "") {
        return this.reject(s, "unknown-qualifier", `RFF ${c[0] ?? ""}`);
      }
      this.related = { qualifier: c[0] ?? "", reference: c[1] ?? "" };
      ensure(this.plan.extensions, "relatedMessages", []).push(this.related);
    } else if (s.tag === "DTM") {
      if (cv(s, 0, 0) !== "171" || !this.related) {
        return this.reject(s, "unknown-qualifier", "only DTM+171 here");
      }
      const d = this.dtm(s);
      if (d) this.related.date = d;
    }
  }

  private sg2(s: Segment) {
    const q = cv(s, 0);
    const party = partyOf(el(s, 1));
    if (!Q.NAD_HEADER.has(q) || !party) {
      this.party = undefined;
      return this.reject(s, party ? "unknown-qualifier" : "malformed", `NAD ${q}`);
    }
    this.party = { qualifier: q, party, contacts: [] };
    ensure(this.plan.extensions, "parties", []).push(this.party);
  }

  /** CTA/COM in SG3 (header party) and SG12 (dangerous goods). */
  private contactSeg(s: Segment) {
    const inDg = this.curPath[this.curPath.length - 1] === "SG12";
    if (inDg && this.contactTarget === undefined) this.contactTarget = this.dg?.contacts;
    if (s.tag === "CTA") {
      const fn = cv(s, 0);
      if (fn === "" || !this.contactTarget) return this.reject(s, "malformed", "CTA without party");
      this.contact = { function: fn, ...opt("name", cv(s, 1, 1)), comms: [] };
      this.contactTarget.push(this.contact);
    } else {
      const value = cv(s, 0, 0);
      if (value === "" || !this.contact) return this.reject(s, "malformed", "COM without contact");
      this.contact.comms.push({ means: cv(s, 0, 1), value });
    }
  }

  private sg4(s: Segment) {
    const v = this.plan.voyage;
    switch (s.tag) {
      case "TDT":
        return this.tdtMain(s);
      case "RFF": {
        if (cv(s, 0, 0) !== "VON" || cv(s, 0, 1) === "") {
          return this.reject(s, "unknown-qualifier", `RFF ${cv(s, 0, 0)}`);
        }
        v.loadingVoyage = cv(s, 0, 1);
        return;
      }
      case "FTX":
        ensure(this.plan.extensions, "notes", []).push(this.text(s));
    }
  }

  private tdtMain(s: Segment) {
    const v = this.plan.voyage;
    if (cv(s, 0) !== "20") return this.reject(s, "unknown-qualifier", `TDT ${cv(s, 0)}`);
    if (cv(s, 1) !== "") v.voyageNumber = cv(s, 1);
    const op = partyOf(el(s, 4));
    if (op) v.vessel.operator = op;
    // C222 is element 8 (§4.4). Examples put it one or two '+' short (Q-TDT-1), and §5.12 drops
    // the empty 1131: `9354351:11:ANINA` = id, agency, name.
    let c222 = el(s, 8);
    if (!c222.some(nonEmpty)) {
      for (const at of [7, 6]) {
        const c = el(s, at);
        if (c.length > 1 && nonEmpty(c[0] ?? "")) {
          c222 = c;
          this.variant("tdt-c222-short", s);
          break;
        }
      }
    }
    if (c222.length === 3 && (c222[1] === "11" || c222[1] === "296")) {
      c222 = [c222[0] ?? "", "", c222[1] ?? "", c222[2] ?? ""];
    }
    const [id = "", list = "", agency = "", name = ""] = c222;
    if (name !== "") v.vessel.name = name;
    if (id === "") {
      if (s.elements.slice(5).some((e) => e.some(nonEmpty))) {
        this.reject(
          s,
          "malformed",
          "vessel identification not found where §4.4 or the examples put it",
        );
      }
      return;
    }
    let kind: "imo" | "callSign" | undefined;
    if (list === "IMO") kind = "imo";
    else if (list === "CALLSIGN") kind = "callSign";
    else if (list === "" && agency === "11") kind = "imo";
    else if (list === "" && agency === "296") kind = "callSign";
    if (list === "" && kind) this.variant("tdt-c222-no-list", s);
    if (kind) v.vessel[kind] = id;
    else this.reject(s, "unknown-qualifier", `vessel id list '${list}' agency '${agency}'`);
  }

  private sg5(s: Segment) {
    if (s.tag === "LOC") {
      const t = Q.LOC_PORT[cv(s, 0)];
      if (!t) return this.reject(s, "unknown-qualifier", `LOC ${cv(s, 0)}`);
      const p = this.port(s);
      if (p) this.plan.voyage[t.to] = p;
      return;
    }
    const t = Q.DTM_PORT[cv(s, 0, 0)];
    if (!t) return this.reject(s, "unknown-qualifier", `DTM ${cv(s, 0, 0)}`);
    const d = this.dtm(s);
    if (!d) return;
    if (this.plan.voyage.dates[t.to]) return this.reject(s, "malformed", `second DTM ${t.to}`);
    this.plan.voyage.dates[t.to] = d;
  }

  // ---- stowage location (SG6) ------------------------------------------------------------

  private sg6(s: Segment) {
    switch (s.tag) {
      case "LOC":
        return this.locSeg(s);
      case "FTX": {
        const l = this.loc;
        const c107 = el(s, 2);
        if (cv(s, 0) !== "AGW" || !l || (c107[0] ?? "") === "" || l.blockReason) {
          return this.reject(s, "unknown-qualifier", "only one FTX+AGW with a code");
        }
        if (c107[1] === "STOWLOC") this.variant("blocking-stowloc", s);
        l.blockReason = {
          code: c107[0] ?? "",
          ...opt("list", c107[1]),
          ...opt("text", el(s, 3).filter(nonEmpty).join(" ")),
        };
        return;
      }
      case "RFF": {
        const c = el(s, 0);
        if (c[0] !== "EQ" || (c[1] ?? "") === "" || !this.loc) {
          return this.reject(s, "unknown-qualifier", `RFF ${c[0] ?? ""}`);
        }
        this.loc.blockedBy = c[1] ?? "";
        return;
      }
      case "CNT": {
        const n = num(cv(s, 0, 1));
        if (cv(s, 0, 0) !== "8" || n === undefined || !this.loc) {
          return this.reject(s, "malformed", "CNT+8:n expected");
        }
        this.loc.declaredCount = (this.loc.declaredCount ?? 0) + n;
      }
    }
  }

  private locSeg(s: Segment) {
    const c = el(s, 1);
    const p = parsePosition(c[0] ?? "", { ...opt("list", c[1]), ...opt("agency", c[2]) });
    if (p.scheme !== "stoloc" && ((c[1] ?? "") === "" || (c[2] ?? "") === "")) {
      this.variant("loc147-no-agency", s);
    }
    if (p.padded) this.variant("pos-6digit", s);
    const key = p.iso9711 ?? p.raw;
    const group = this.locGroup ?? this.span(s);
    const known = this.byPosition.get(key);
    if (known) {
      this.loc = known;
      known.sourceGroups.push(group);
      this.o.emit({
        ruleId: "BPL-SYN-006",
        severity: "info",
        message: `Location ${p.raw} declared in more than one group: groups merged, equipment kept in order`,
        location: this.where(s),
        migRef: `${MIG} pos 00200 (Q-STR-2)`,
      });
      return;
    }
    const { padded: _padded, ...position } = p;
    const l: StowageLocation = {
      position,
      status: "empty",
      equipment: [],
      source: group,
      sourceGroups: [group],
    };
    this.loc = l;
    this.byPosition.set(key, l);
    this.plan.locations.push(l);
  }

  // ---- equipment (SG7) -------------------------------------------------------------------

  private sg7(s: Segment) {
    const e = this.eq;
    if (!e) return this.reject(s, "malformed", "no equipment group");
    switch (s.tag) {
      case "EQD":
        return this.eqd(s, e);
      case "NAD":
        return this.nadEquipment(s, e, "operator", "slotOwner");
      case "MEA":
        return this.meaEquipment(s, e);
      case "HAN": {
        const c = el(s, 0);
        if ((c[0] ?? "") === "") return this.reject(s, "malformed", "HAN without a code");
        e.handling.push({ code: c[0] ?? "", ...opt("list", c[1]), ...opt("text", c[3]) });
        return;
      }
      case "DIM":
        return this.dim(s, e);
      case "RFF":
        return this.rffEquipment(s, e);
      case "GDS": {
        const code = cv(s, 0, 0);
        if (code === "") return this.reject(s, "malformed", "GDS without a code");
        ensure(this.ext(), "hsCodes", []).push(code);
        return;
      }
      case "FTX": {
        if (cv(s, 0) === "AAY" && cv(s, 2, 0) !== "") {
          ensure(this.ext(), "vgmDocs", []).push({
            code: cv(s, 2, 0),
            ...opt("list", cv(s, 2, 1)),
            fields: el(s, 3),
          });
        } else {
          e.freeTexts.push(this.text(s));
        }
      }
    }
  }

  private eqd(s: Segment, e: Equipment) {
    e.kind = cv(s, 0);
    const [id = "", list = ""] = el(s, 1);
    if (id !== "") {
      e.id = id;
      const t = Q.EQD_1131[list];
      if (t) {
        e.idKind = t.to;
        e.idList = list;
      } else {
        e.idKind = hasIso6346Shape(id) ? "iso6346" : "non-iso";
        if (list === "") this.variant("eqd-id-no-list", s);
        else {
          e.idList = list;
          this.reject(s, "unknown-qualifier", `equipment id list ${list}`);
        }
      }
    }
    const size = cv(s, 2, 0);
    if (size !== "") {
      e.sizeType = size;
      const d = decodeSizeType(size);
      if (d) {
        e.sizeTypePartial = d.partial;
        if (d.lengthFt !== undefined) e.lengthFt = d.lengthFt;
        e.heightCode = d.heightCode;
        if (d.typeGroup !== undefined) e.typeGroup = d.typeGroup;
      }
    }
    if (cv(s, 4) !== "") {
      this.ext().equipmentStatus = cv(s, 4);
      this.variant("eqd-status-8249", s);
    }
    const fe = cv(s, 5);
    const t = Q.EQD_8169[fe];
    if (t) e.fullEmpty = t.to;
    else if (fe !== "") this.reject(s, "unknown-qualifier", `EQD 8169 ${fe}`);
  }

  /** NAD in SG7 (CF/GF) and SG10 (CF of an attached unit). */
  private nadEquipment(s: Segment, e: Equipment, op: "operator", owner: "slotOwner") {
    const q = cv(s, 0);
    const party = partyOf(el(s, 1));
    if (!party) return this.reject(s, "malformed", `NAD ${q} without a party code`);
    const key = q === "CF" ? op : q === "GF" ? owner : undefined;
    if (key && !e[key]) {
      e[key] = party;
    } else if (q === "CA") {
      this.variant("nad-ca-sg7", s);
      ensure(this.ext(), "parties", []).push({ qualifier: q, party, contacts: [] });
    } else {
      this.reject(s, key ? "malformed" : "unknown-qualifier", `NAD ${q}`);
    }
  }

  private meaEquipment(s: Segment, e: Equipment) {
    const code = cv(s, 1, 0);
    let target = Q.MEA_6313[code]?.to;
    if (cv(s, 0) !== "AAE") return this.reject(s, "unknown-qualifier", `MEA ${cv(s, 0)}/${code}`);
    if (!target) {
      const v = Q.MEA_6313_VARIANTS[code];
      if (v) {
        target = v.to;
        this.variant(v.id, s);
      }
    }
    if (!target) return this.reject(s, "unknown-qualifier", `MEA 6313 ${code}`);
    const unit = cv(s, 2, 0);
    const value = cv(s, 2, 1);
    switch (target) {
      case "gross":
      case "vgm":
      case "tare": {
        const key = { gross: "grossKg", vgm: "vgmKg", tare: "tareKg" }[target] as
          | "grossKg"
          | "vgmKg"
          | "tareKg";
        const kg = toKg(unit, value);
        if (kg === undefined || e.weights[key] !== undefined) {
          return this.reject(s, "malformed", `MEA ${code}: weight unit/value or duplicate`);
        }
        e.weights[key] = kg;
        return;
      }
      case "maxStack": {
        const kg = toKg(unit, value);
        if (kg === undefined) return this.reject(s, "malformed", "MEA BRK value");
        this.ext().maxStackWeight = { kg, ...opt("significance", cv(s, 1, 1)) };
        return;
      }
      case "vcg": {
        const l = lengthOf(unit, value);
        if (!l) return this.reject(s, "malformed", "MEA vertical centre of gravity value");
        this.ext().vcg = l;
        return;
      }
      default: {
        const n = num(value);
        if (n === undefined || unit === "") return this.reject(s, "malformed", `MEA ${code}`);
        const key = { humidity: "humidity", airFlow: "airFlow", oxygen: "oxygen", co2: "co2" }[
          target
        ] as "humidity" | "airFlow" | "oxygen" | "co2";
        const atm = ensure(this.ext(), "atmosphere", {});
        atm[key] = { value: n, unit };
      }
    }
  }

  private dim(s: Segment, e: Equipment) {
    const q = cv(s, 0);
    const c = el(s, 1);
    const unit = c[0] ?? "";
    const oog = Q.DIM_OOG[q];
    if (oog) {
      const l = lengthOf(unit, c[oog.at]);
      if (!l) return this.reject(s, "malformed", `DIM ${q} value not in the expected position`);
      ensure(e, "oog", {})[oog.to] = l;
      return;
    }
    if (!Q.DIM_OTHER.has(q)) return this.reject(s, "unknown-qualifier", `DIM ${q}`);
    const length = num(c[1]);
    const width = num(c[2]);
    const height = num(c[3]);
    if (unit === "" || (length === undefined && width === undefined && height === undefined)) {
      return this.reject(s, "malformed", `DIM ${q} without unit or value`);
    }
    ensure(this.ext(), "dimensions", []).push({
      qualifier: q,
      unit,
      ...(length !== undefined && { length }),
      ...(width !== undefined && { width }),
      ...(height !== undefined && { height }),
    });
  }

  private rffEquipment(s: Segment, e: Equipment) {
    const c = el(s, 0);
    const q = c[0] ?? "";
    if (!Q.RFF_EQUIPMENT.has(q)) return this.reject(s, "unknown-qualifier", `RFF ${q}`);
    let value = c[1] ?? "";
    if (value === "" && q === "SQ" && cv(s, 1, 0) !== "") {
      value = cv(s, 1, 0);
      this.variant("rff-sq-plus", s);
    }
    if (value === "") return this.reject(s, "malformed", `RFF ${q} without a value`);
    if (q === "SQ") {
      const n = num(value);
      if (n === undefined || !Number.isInteger(n)) return this.reject(s, "malformed", "RFF+SQ");
      e.sequence = n;
    } else if (q === "BN") {
      e.bookingRefs.push(value);
    } else {
      ensure(this.ext(), "references", []).push({ qualifier: q, value });
    }
  }

  // ---- routing (SG8), temperature (SG9), attached (SG10) ---------------------------------

  private sg8seg(s: Segment) {
    const e = this.eq;
    if (!e) return this.reject(s, "malformed", "no equipment group");
    switch (s.tag) {
      case "LOC": {
        const q = cv(s, 0);
        const t = Q.LOC_EQUIPMENT[q];
        if (!t) return this.reject(s, "unknown-qualifier", `LOC ${q}`);
        if (cv(s, 1, 1) !== "" || cv(s, 1, 2) !== "") this.variant("loc-sg8-list", s);
        const p = this.port(s);
        if (!p) return;
        this.sg8 = { qualifier: q, unlocode: p.unlocode };
        if (t.to === "other") e.ports.other.push({ qualifier: q, port: p });
        else e.ports[t.to] = p;
        return;
      }
      case "TSR": {
        const [p = "", list = "", agency = ""] = el(s, 2);
        const n = num(p);
        if (n === undefined || !this.sg8) return this.reject(s, "malformed", "TSR priority");
        if (list !== "PRI" || agency !== "ZZZ") this.variant("tsr-list", s);
        ensure(this.ext(), "transportPriorities", []).push({
          locQualifier: this.sg8.qualifier,
          ...opt("unlocode", this.sg8.unlocode),
          priority: n,
        });
        return;
      }
      case "TDT": {
        if (cv(s, 0) !== "30") return this.reject(s, "unknown-qualifier", `TDT ${cv(s, 0)}`);
        const code = cv(s, 2, 0);
        e.ports.onCarriage = {
          ...opt("modeCode", code),
          ...opt("mode", Q.TDT_MODE[code]),
          ...opt("voyage", cv(s, 1)),
        };
      }
    }
  }

  private sg9(s: Segment) {
    const e = this.eq;
    const cur = this.setting;
    if (!e || !cur) return this.reject(s, "malformed", "no temperature group");
    switch (s.tag) {
      case "TMP": {
        if (cv(s, 0) !== "2") return this.reject(s, "unknown-qualifier", `TMP ${cv(s, 0)}`);
        const reefer: Reefer = ensure(e, "reefer", { active: true, schedule: [] });
        reefer.schedule.push(cur);
        const [v = "", unit = ""] = el(s, 1);
        if (v === "" && unit === "") return;
        const n = num(v);
        if (n === undefined || (unit !== "CEL" && unit !== "FAH")) {
          return this.reject(s, "malformed", "TMP value or unit");
        }
        if (n === -999 && unit === "CEL") cur.settingUnknown = true;
        else cur.setTemp = { value: n, unit };
        return;
      }
      case "RNG": {
        if (cv(s, 0) !== "5") return this.reject(s, "unknown-qualifier", `RNG ${cv(s, 0)}`);
        const [unit = "", min = "", max = ""] = el(s, 1);
        const lo = num(min);
        const hi = num(max);
        if ((unit !== "CEL" && unit !== "FAH") || (lo === undefined && hi === undefined)) {
          return this.reject(s, "malformed", "RNG unit or values");
        }
        cur.range = {
          unit,
          ...(lo !== undefined && { min: lo }),
          ...(hi !== undefined && { max: hi }),
        };
        return;
      }
      case "DTM": {
        if (cv(s, 0, 0) !== "194") return this.reject(s, "unknown-qualifier", "only DTM+194");
        const d = this.dtm(s);
        if (d) cur.from = d;
      }
    }
  }

  private sg10(s: Segment) {
    const e = this.eq;
    if (!e) return this.reject(s, "malformed", "no equipment group");
    if (s.tag === "EQA") {
      const id = cv(s, 1, 0);
      if (!Q.EQA_8053.has(cv(s, 0)) || id === "") {
        return this.reject(s, "malformed", "EQA kind or id");
      }
      e.attached.push({ kind: cv(s, 0), id });
      return;
    }
    const last = e.attached[e.attached.length - 1];
    const party = partyOf(el(s, 1));
    if (cv(s, 0) !== "CF" || !last || !party) return this.reject(s, "malformed", "NAD+CF expected");
    last.operator = party;
  }

  // ---- dangerous goods (SG11) ------------------------------------------------------------

  private sg11(s: Segment) {
    switch (s.tag) {
      case "DGS":
        return this.dgs(s);
      case "ATT":
        return this.att(s);
      case "MEA": {
        const dg = this.dg;
        const code = cv(s, 1, 0);
        const [unit = "", v = "", mn = "", mx = ""] = el(s, 2);
        const value = num(v);
        const min = num(mn);
        const max = num(mx);
        if (
          !dg ||
          cv(s, 0) !== "AAE" ||
          !Q.DG_MEA_6313.has(code) ||
          (value === undefined && min === undefined && max === undefined)
        ) {
          return this.reject(s, "unknown-qualifier", `DG MEA ${code}`);
        }
        dg.measurements.push({
          qualifier: code,
          ...opt("unit", unit),
          ...(value !== undefined && { value }),
          ...(min !== undefined && { min }),
          ...(max !== undefined && { max }),
        });
        return;
      }
      case "FTX": {
        if (cv(s, 0) !== "AAC" || !this.dg) return this.reject(s, "unknown-qualifier", "FTX");
        this.dg.additionalInfo = this.text(s).text;
      }
    }
  }

  private dgs(s: Segment) {
    const reg = cv(s, 0);
    if (reg !== "IMD" && reg !== "CFR") return this.reject(s, "unknown-qualifier", `DGS ${reg}`);
    const dg: DangerousGood = {
      regulation: reg,
      subsidiaryRisks: [],
      segregationGroups: [],
      specialHazards: [],
      measurements: [],
      contacts: [],
    };
    const c205 = el(s, 1);
    if ((c205[0] ?? "") !== "") dg.imdgClass = c205[0] ?? "";
    let amendment = c205[2] ?? "";
    if (amendment === "" && /^\d{2}-\d{2}$/.test(c205[1] ?? "")) {
      amendment = c205[1] ?? "";
      this.variant("dgs-amendment-8078", s);
    }
    if (amendment !== "") dg.amendment = amendment;
    if (cv(s, 2, 0) !== "") dg.unNumber = cv(s, 2, 0);
    const [fp = "", fpUnit = ""] = el(s, 3);
    if (fp !== "") {
      const n = num(fp);
      if (n === undefined) this.reject(s, "malformed", "DGS flashpoint");
      else {
        if (!/^\d{1,3}$/.test(fp)) this.variant("dgs-flashpoint", s);
        dg.flashpoint = { value: n, unit: fpUnit };
      }
    }
    if (cv(s, 4) !== "") dg.packingGroup = cv(s, 4);
    if (cv(s, 5) !== "") dg.emsNumber = cv(s, 5);
    if (cv(s, 6) !== "") dg.mfag = cv(s, 6);
    dg.subsidiaryRisks = el(s, 8).slice(1).filter(nonEmpty);
    this.dg = dg;
    this.eq?.dangerousGoods.push(dg);
  }

  private att(s: Segment) {
    const dg = this.dg;
    const type = cv(s, 1, 0);
    if (!dg || cv(s, 0) !== "26" || !Q.ATT_TYPES.has(type)) {
      return this.reject(s, dg ? "unknown-qualifier" : "malformed", `ATT 26/${type}`);
    }
    let any = false;
    for (let i = 2; i <= 6; i++) {
      const c = el(s, i);
      if (!c.some(nonEmpty)) continue;
      any = true;
      const code = c[0] ?? "";
      switch (type) {
        case "AGR":
          dg.aggregateState = code;
          break;
        case "HAZ":
          dg.specialHazards.push(code);
          break;
        case "QTY":
          dg.specialQuantity = code;
          break;
        case "SEG":
          dg.segregationGroups.push(code);
          break;
        case "UNX":
          dg.variant = code;
          break;
        case "BNR":
        case "PSN":
        case "TNM": {
          // §4.4: BNR value in C956.9019, PSN/TNM text in C956.9018; C956.1131 repeats the type.
          let v = type === "BNR" ? code : (c[3] ?? "");
          let odd = (c[1] ?? "") !== type;
          if (v === "") {
            v =
              type === "BNR"
                ? (c[3] ?? "")
                : (c.find((x, k) => k !== 1 && k !== 3 && x !== "ZZZ" && x !== "") ?? "");
            odd = true;
          }
          if (v === "") {
            any = false;
            break;
          }
          if (odd) this.variant("att-layout", s);
          if (type === "BNR") dg.bookingRef = v;
          else if (type === "PSN") dg.properShippingName = v;
          else dg.technicalName = v;
        }
      }
    }
    if (!any) this.reject(s, "malformed", `ATT ${type} without a value`);
  }
}
