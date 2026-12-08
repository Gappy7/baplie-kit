import type { DateValue } from "@baplie-kit/core";
import type { Finding, Rule, RuleOptions } from "../../types.js";
import { locatePlan } from "../locate.js";

interface Opts extends RuleOptions {
  crossPortToleranceHours: number;
}

const PORT_FORMATS = { v3: ["102", "203", "205", "303"], v2: ["101", "201", "301"] } as const;
const MESSAGE_FORMATS = { v3: ["102", "203"], v2: ["101", "201", "301"] } as const;
const FOUR_DIGIT_YEAR = new Set(["102", "203", "205", "303"]);

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Calendar and clock check of the digits of a value in a two-digit-year format (no century). */
function twoDigitValid(raw: string): boolean {
  const m = /^(\d\d)(\d\d)(\d\d)(\d\d)?(\d\d)?/.exec(raw);
  if (!m) return false;
  const month = Number(m[2]);
  // Leap year unknown without a century: allow 29 February.
  if (month < 1 || month > 12 || Number(m[3]) < 1 || Number(m[3]) > daysIn(2000, month))
    return false;
  return m[4] === undefined || (Number(m[4]) < 24 && Number(m[5]) < 60);
}

/** Why a date value is unusable, or undefined. */
function problem(d: DateValue, allowed: readonly string[]): string | undefined {
  const f = d.format ?? "";
  if (!allowed.includes(f))
    return `format '${f}' is not allowed here (allowed: ${allowed.join(", ")})`;
  if (FOUR_DIGIT_YEAR.has(f)) {
    if (d.iso === undefined) return "not a valid date and time for that format";
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d.iso);
    if (m && Number(m[3]) > daysIn(Number(m[1]), Number(m[2])))
      return "the day does not exist in that month";
    return undefined;
  }
  return twoDigitValid(d.raw) ? undefined : "not a valid date and time for that format";
}

interface Instant {
  /** Minutes since 1970-01-01 in the value's own clock (UTC when `zoned`). */
  min: number;
  hasTime: boolean;
  zoned: boolean;
}

function instant(d: DateValue | undefined): Instant | undefined {
  const m = d?.iso
    ? /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(Z|[+-]\d\d:\d\d)?)?$/.exec(d.iso)
    : null;
  if (!m || Number(m[3]) > daysIn(Number(m[1]), Number(m[2]))) return undefined;
  const base = Date.UTC(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4] ?? 0),
    Number(m[5] ?? 0),
  );
  let min = base / 60000;
  const z = m[6];
  if (z !== undefined && z !== "Z") {
    min -= (z.startsWith("-") ? -1 : 1) * (Number(z.slice(1, 3)) * 60 + Number(z.slice(4, 6)));
  }
  return { min, hasTime: m[4] !== undefined, zoned: z !== undefined };
}

/** `a` is earlier than `b` by more than `tolMin` minutes; false when they cannot be compared. */
function earlierBy(a: Instant, b: Instant, tolMin: number): boolean {
  if (a.zoned !== b.zoned) return false;
  if (!a.hasTime || !b.hasTime) {
    return Math.floor(a.min / 1440) + Math.floor(tolMin / 1440) < Math.floor(b.min / 1440);
  }
  return a.min + tolMin < b.min;
}

export const rule: Rule<Opts> = {
  id: "BPL-HDR-005",
  title: "Dates impossible or in a format the MIG does not allow",
  severity: "warning",
  appliesTo: ["v2", "v3"],
  requires: [],
  migRef:
    "3.1.1 pos 00030, pos 00180 (DTM 137, 132, 133, 136, 178); 2.2.1 p. 4, p. 10; open question Q-DTM-2",
  explanation:
    "Message and port dates are checked for an allowed format qualifier (v3 port times 102, 203, 205, 303; message date 102, 203; v2 101, 201, 301), for a real calendar date and clock time, and for order: the arrival at the departure port (ATA, 178) must not be after its departure (ATD, 136), and the arrival at the next port (ETA, 132) must not be before the departure (ETD 133 or ATD 136). Port times are local (3.1.1 pos 00180; 2.2.1 p. 10) and the two ports may be in different time zones, so the ETA comparison allows the tolerance option (Q-DTM-2); values with and without a zone are not compared with each other. Two-digit-year values (v2) are checked for month, day and time only, and their order is not checked (no century is guessed).",
  options: {
    defaults: { crossPortToleranceHours: 24 },
    describe: {
      crossPortToleranceHours:
        "Hours by which the ETA at the next port may precede the departure time without a report; the two times are local to different ports. Configurable heuristic (no MIG limit), 24 covers any pair of time zones",
    },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    const family = ctx.family === "v3" ? "v3" : "v2";
    const { dates } = ctx.plan.voyage;
    const items: [string, DateValue | undefined, readonly string[]][] = [
      ["Message date (DTM 137)", ctx.plan.extensions.messageDate, MESSAGE_FORMATS[family]],
      ["ETD (DTM 133)", dates.etd, PORT_FORMATS[family]],
      ["ETA (DTM 132)", dates.eta, PORT_FORMATS[family]],
      ["ATD (DTM 136)", dates.atd, PORT_FORMATS[family]],
      ["ATA (DTM 178)", dates.ata, PORT_FORMATS[family]],
    ];
    const add = (message: string, fix: string) =>
      out.push({ message, location: locatePlan(ctx.plan), fix });
    for (const [label, d, allowed] of items) {
      const why = d && problem(d, allowed);
      if (d && why)
        add(`${label} '${d.raw}': ${why}`, "Send a real date and time in an allowed format");
    }
    const tol = options.crossPortToleranceHours * 60;
    const order = (
      early: [string, DateValue | undefined],
      late: [string, DateValue | undefined],
      tolMin: number,
    ) => {
      const a = instant(early[1]);
      const b = instant(late[1]);
      if (a && b && earlierBy(b, a, tolMin)) {
        add(
          `${late[0]} '${late[1]?.raw}' is before ${early[0]} '${early[1]?.raw}'`,
          "Check the dates and their time zones",
        );
      }
    };
    order(["ATA", dates.ata], ["ATD", dates.atd], 0);
    order(["ETD", dates.etd], ["ETA at the next port", dates.eta], tol);
    order(["ATD", dates.atd], ["ETA at the next port", dates.eta], tol);
    return out;
  },
};
