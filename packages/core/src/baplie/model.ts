/**
 * Canonical stowage-plan model, one for all BAPLIE versions. See docs/adr/0003 for the reasoning.
 * Version-specific data lives in `extensions`.
 */

import type { Severity } from "../edifact/types.js";

export type { Severity };

export type BapliVersion =
  | "2.0"
  | "2.1"
  | "2.1.1"
  | "2.2"
  | "2.2.1"
  | "3.0"
  | "3.1"
  | "3.1.1"
  | "unknown";

/** Where data came from. For groups, `segmentCount` covers the whole group. */
export interface SourceSpan {
  segmentIndex: number;
  segmentCount: number;
  line: number;
  column: number;
  /** Segment text; only with `ParseOptions.keepRaw`. */
  raw?: string;
}

export interface Diagnostic {
  ruleId: string;
  severity: Severity;
  message: string;
  explanation?: string;
  location?: { position?: string; equipmentId?: string; source?: SourceSpan };
  fix?: string;
  migRef?: string;
}

/** `iso` is set only for 4-digit years; no century is ever guessed. */
export interface DateValue {
  raw: string;
  format?: string;
  iso?: string;
}

export interface PortRef {
  unlocode: string;
  terminal?: string;
  /** Enriched from refdata, never by the parser. */
  name?: string;
}

export interface PartyRef {
  code: string;
  /** Code list qualifier (C082.1131), e.g. `LINES`. */
  list?: string;
  /** Code list agency (3055), e.g. `306`. */
  agency?: string;
  name?: string;
}

export interface Length {
  value: number;
  unit: "CMT" | "MMT" | "INH";
}

export interface Measure {
  value: number;
  unit: string;
}

export interface FreeText {
  qualifier: string;
  text: string;
  code?: string;
  list?: string;
}

export interface Contact {
  function: string;
  name?: string;
  comms: { means: string; value: string }[];
}

export interface PlanParty {
  qualifier: string;
  party: PartyRef;
  contacts: Contact[];
}

export interface RelatedMessage {
  qualifier: string;
  reference: string;
  date?: DateValue;
}

export type UnmappedReason = "unknown-segment" | "unknown-qualifier" | "out-of-order" | "malformed";

export interface UnmappedSegment {
  tag: string;
  /** Segment re-serialised with the message's separators. */
  raw: string;
  source: SourceSpan;
  /** Group path, e.g. `SG6/SG7/SG9`; empty at message level. */
  path: string;
  reason: UnmappedReason;
  position?: string;
  equipmentId?: string;
}

export interface PlanExtensions {
  /** BGM C106.1004. */
  documentNumber?: string;
  /** DTM+137. */
  messageDate?: DateValue;
  /** BGM 1225 of a v2 message (9 original, 22 final in series, …); v3 has no such element. */
  messageFunction?: string;
  parties?: PlanParty[];
  relatedMessages?: RelatedMessage[];
  /** FTX in the voyage group. */
  notes?: FreeText[];
  unmapped?: UnmappedSegment[];
}

export interface StowagePlan {
  meta: {
    bapliVersion: BapliVersion;
    family: "v2" | "v3" | "unknown";
    /** `D13B`, `D95B`. */
    directory?: string;
    /** `SMDG31`, `SMDG22`. */
    associationCode?: string;
    scope: "full" | "partial" | "unknown";
    /** BGM C002.1000. */
    scopeDetail?: "SINGLEOP" | "LOADONLY";
    stage: "draft" | "final" | "unknown";
    interchange: {
      sender?: string;
      recipient?: string;
      preparedAt?: DateValue;
      controlRef?: string;
      charset?: string;
      /** UNB 0032: line code the receiver routes on (BAPLIE 2.2.1 p. 1). */
      communicationsAgreementId?: string;
    };
    messageRef?: string;
  };
  voyage: {
    vessel: {
      name?: string;
      imo?: string;
      callSign?: string;
      operator?: PartyRef;
      /** TDT C222.8453, ISO 3166 (v2). */
      nationality?: string;
    };
    /** TDT 8028, discharge voyage. */
    voyageNumber?: string;
    /** RFF+VON. */
    loadingVoyage?: string;
    portOfDeparture?: PortRef;
    nextPortOfCall?: PortRef;
    dates: { etd?: DateValue; eta?: DateValue; atd?: DateValue; ata?: DateValue };
  };
  /** One per distinct position, in message order. */
  locations: StowageLocation[];
  source: SourceSpan;
  extensions: PlanExtensions;
}

export interface StowageLocation {
  position: Position;
  status: "occupied" | "empty" | "blocked";
  blockReason?: { code: string; list?: string; text?: string };
  /** `RFF+EQ` of a blocked location: the unit that causes the block. */
  blockedBy?: string;
  /** `CNT+8` total, summed over merged groups. */
  declaredCount?: number;
  equipment: Equipment[];
  /** First group of the location. */
  source: SourceSpan;
  /** Every group that declared this position (more than one = declared twice, Q-STR-2). */
  sourceGroups: SourceSpan[];
}

export interface Position {
  raw: string;
  scheme: "iso9711" | "stoloc" | "unknown";
  bay?: number;
  row?: number;
  tier?: number;
  /** Normalised `BBBRRTT`, scheme `iso9711` only. */
  iso9711?: string;
  deck: "hold" | "deck" | "unknown";
  deckNumber?: number;
}

export interface Equipment {
  id?: string;
  idKind: "iso6346" | "non-iso" | "tbn" | "breakbulk" | "missing";
  /** Raw C237.1131 (`6346`, `TBN`, `CNID`, `BBID`). */
  idList?: string;
  /** EQD 8053 as sent: CN, BB, BL, CH, TE, DPL. */
  kind: string;
  sizeType?: string;
  sizeTypePartial: boolean;
  lengthFt?: number;
  heightCode?: string;
  typeGroup?: string;
  fullEmpty?: "full" | "empty";
  /** `NAD+CF`. */
  operator?: PartyRef;
  /** `NAD+GF`. */
  slotOwner?: PartyRef;
  weights: { grossKg?: number; vgmKg?: number; tareKg?: number };
  ports: {
    loading?: PortRef;
    discharge?: PortRef;
    finalDestination?: PortRef;
    /** Other LOC qualifiers, kept as sent (64, 65, 68, 70, 76, 97, 198). */
    other: { qualifier: string; port: PortRef }[];
    onCarriage?: { modeCode?: string; mode?: string; voyage?: string };
  };
  reefer?: Reefer;
  dangerousGoods: DangerousGood[];
  oog?: { front?: Length; back?: Length; left?: Length; right?: Length; height?: Length };
  handling: { code: string; list?: string; text?: string }[];
  attributes: { code: string; list?: string; value?: string }[];
  bookingRefs: string[];
  freeTexts: FreeText[];
  /** `RFF+SQ`, 1 = bottommost. */
  sequence?: number;
  /** `EQA` units attached to this one (bundles). */
  attached: { kind: string; id: string; operator?: PartyRef }[];
  extensions?: EquipmentExtensions;
  source: SourceSpan;
}

export interface ReeferSetting {
  from?: DateValue;
  setTemp?: { value: number; unit: "CEL" | "FAH" };
  range?: { min?: number; max?: number; unit: "CEL" | "FAH" };
  /** `-999 CEL`: plugged in, setting unknown. */
  settingUnknown?: boolean;
}

export interface Reefer extends ReeferSetting {
  /** A temperature group is present: the unit is on a power plug. */
  active: boolean;
  /** `setTemp`, `range`, `settingUnknown` above are the first instance (the default setting). */
  schedule: ReeferSetting[];
}

export interface EquipmentExtensions {
  equipmentStatus?: string;
  maxStackWeight?: { kg: number; significance?: string };
  vcg?: Length;
  atmosphere?: { humidity?: Measure; airFlow?: Measure; oxygen?: Measure; co2?: Measure };
  /** DIM 1, 10, 17–23: all components kept, none interpreted (Q-DIM-1). */
  dimensions?: {
    qualifier: string;
    unit: string;
    length?: number;
    width?: number;
    height?: number;
  }[];
  /** RFF EQ / AWN / CN / ALF and other references. */
  references?: { qualifier: string; value: string }[];
  hsCodes?: string[];
  /** `GID` (v2): non-containerised cargo, number and type of packages. */
  packages?: { count?: number; type?: string };
  /** `FTX+AAY` VGM evidence. */
  vgmDocs?: { code: string; list?: string; fields: string[] }[];
  transportPriorities?: { locQualifier: string; unlocode?: string; priority: number }[];
  /** `NAD` with an unexpected qualifier (e.g. CA, Q-NAD-1). */
  parties?: PlanParty[];
}

export interface DangerousGood {
  regulation: "IMD" | "CFR";
  imdgClass?: string;
  unNumber?: string;
  /** UN-number variant from the CVL (ATT+UNX). */
  variant?: string;
  /** IMDG amendment version, e.g. `36-12`. */
  amendment?: string;
  packingGroup?: string;
  flashpoint?: { value: number; unit: string };
  emsNumber?: string;
  mfag?: string;
  subsidiaryRisks: string[];
  segregationGroups: string[];
  properShippingName?: string;
  technicalName?: string;
  aggregateState?: string;
  specialHazards: string[];
  specialQuantity?: string;
  bookingRef?: string;
  measurements: { qualifier: string; unit?: string; value?: number; min?: number; max?: number }[];
  additionalInfo?: string;
  contacts: Contact[];
  /** v2 `DGS` 8078: IMDG Code page number (edition-dependent, Q-V2-DGS-1). */
  imdgPage?: string;
  /** v2 `DGS` C235: hazard identification number / substance number. */
  hazardIdNumber?: string;
  substanceNumber?: string;
  /** v2 `DGS` C236 as sent: whether the primary class is repeated is not stated (Q-V2-DGS-1). */
  labelMarkings?: string[];
  /** v2 `FTX` C108.4440.2: net weight in kg. */
  netWeightKg?: number;
  /** v2 `FTX` C108.4440.3: DG reference of the central planner. */
  plannerRef?: string;
}
