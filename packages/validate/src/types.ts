import type {
  Diagnostic,
  Equipment,
  Severity,
  StowageLocation,
  StowagePlan,
} from "@baplie-kit/core";

export type Family = "v2" | "v3";

/** What a rule needs besides the plan; a rule is skipped when one is not provided. */
export type Requirement = `refdata:${string}` | "vessel" | "rotation";

export type RuleOptions = Record<string, string | number | boolean>;

export interface Finding {
  message: string;
  /** Set `position` (and `equipmentId`) whenever the finding concerns a cell or a unit. */
  location?: NonNullable<Diagnostic["location"]>;
  fix?: string;
}

export interface OptionSpec<O extends RuleOptions> {
  defaults: O;
  describe: { [K in keyof O]: string };
  /** Closed value sets, checked by the config resolver. */
  allowed?: { [K in keyof O]?: readonly O[K][] };
}

export interface Rule<O extends RuleOptions = RuleOptions> {
  id: `BPL-${string}`;
  title: string;
  /** Default severity, overridable by config. */
  severity: Severity;
  /** Runs when `plan.meta.family` is listed. */
  appliesTo: readonly Family[];
  requires: readonly Requirement[];
  migRef?: string;
  explanation: string;
  options?: OptionSpec<O>;
  /** Pure: no I/O, no clock, never mutates `ctx`. */
  check(ctx: ValidationContext, options: O): Finding[];
}

/** A rule with any option shape, as held in registries. */
export type AnyRule = Rule<RuleOptions>;

export interface UnitRef {
  location: StowageLocation;
  equipment: Equipment;
}

export interface OverlapEntry {
  /** Location in the even (40') bay of the key, if declared. */
  forty?: StowageLocation;
  /** Locations in the odd bays either side, same row and tier, in bay order. */
  twenties: StowageLocation[];
}

export interface ValidationIndex {
  /** Key: normalised `BBBRRTT` (scheme iso9711), else the raw position. */
  byPosition: ReadonlyMap<string, StowageLocation>;
  units: readonly UnitRef[];
  byEquipmentId: ReadonlyMap<string, readonly UnitRef[]>;
  /** Key `BBB:RR`, tiers ascending. iso9711 positions only. */
  byStack: ReadonlyMap<string, readonly StowageLocation[]>;
  /** Key `BBB:RR:TT` with BBB the even bay. */
  overlap: ReadonlyMap<string, OverlapEntry>;
}

export interface ValidationContext {
  plan: StowagePlan;
  family: Family | "unknown";
  /** Reference data by name, e.g. `unlocode`; empty until M4. */
  refdata: Readonly<Record<string, unknown>>;
  vessel?: unknown;
  rotation?: readonly string[];
  /** Built lazily on first access, then shared by all rules. */
  index: ValidationIndex;
}

export interface ValidateOptions {
  /** Parsed `.bapliekitrc.json`; see `resolveConfig`. */
  config?: unknown;
  refdata?: Record<string, unknown>;
  vessel?: unknown;
  rotation?: readonly string[];
  /** Replaces the built-in registry (tests, custom rule sets). */
  rules?: readonly AnyRule[];
}

export interface ValidationSummary {
  errors: number;
  warnings: number;
  infos: number;
  rulesRun: string[];
  rulesSkipped: { id: string; reason: "disabled" | "version" | "requirement" }[];
}

export interface ValidationResult {
  diagnostics: Diagnostic[];
  summary: ValidationSummary;
}
