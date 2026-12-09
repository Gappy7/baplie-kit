import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { DEFAULT_MIX, type GenerateOptions, generate, type SynthVersion } from "./generate.js";
import type { PortsSource } from "./ports.js";
import { imoFromStem, vesselFromOvd } from "./vessel.js";
import { writeBaplie } from "./write.js";

const HELP = `Usage: pnpm synth [options] > plan.edi

  --version 3.1|2.2.1     BAPLIE version (default 3.1)
  --seed N                PRNG seed (default 1); same seed, same output
  --teu N                 target load in TEU (default 1000, or capacity x fill with --vessel)
  --fill F                vessel fill 0-1 (default 0.85)
  --vessel FILE           OpenVesselDefinition JSON (bays and slots are read); default: parametric
  --name NAME             vessel name (default SYNTH <capacity>)
  --rotation A,B,C,...    UN/LOCODEs in call order (default: a canned loop chosen by seed)
  --current N             index of the port the plan is made at (default about a third in)
  --deck-tiers N          tiers on deck of the generated vessel, 1-9 (default by size)
  --mix 35,60,5           20'/40'/45' shares in % of units
  --reefer F --dg F --empties F --oog F   fractions of units (defaults 0.08 0.04 0.07 0.005)
  --ports builtin|cache|auto   where candidate ports come from (default builtin)
  --truth FILE            write the ground-truth JSON here
  --no-truth              with --out: do not write <out>.truth.json
  --out FILE              write the EDI here instead of stdout (and <out>.truth.json)
`;

const { values: v } = parseArgs({
  options: {
    version: { type: "string" },
    seed: { type: "string" },
    teu: { type: "string" },
    fill: { type: "string" },
    "deck-tiers": { type: "string" },
    vessel: { type: "string" },
    name: { type: "string" },
    rotation: { type: "string" },
    current: { type: "string" },
    mix: { type: "string" },
    reefer: { type: "string" },
    dg: { type: "string" },
    empties: { type: "string" },
    oog: { type: "string" },
    ports: { type: "string" },
    truth: { type: "string" },
    out: { type: "string" },
    "no-truth": { type: "boolean" },
    help: { type: "boolean", short: "h" },
  },
});

function num(name: string, raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`--${name}: '${raw}' is not a number`);
  return n;
}

function main(): void {
  if (v.help) {
    process.stdout.write(HELP);
    return;
  }
  const version = (v.version ?? "3.1") as SynthVersion;
  if (version !== "3.1" && version !== "2.2.1") throw new Error("--version must be 3.1 or 2.2.1");
  const o: GenerateOptions = { version };
  const set = <K extends keyof GenerateOptions>(k: K, x: GenerateOptions[K] | undefined) => {
    if (x !== undefined) o[k] = x;
  };
  set("seed", num("seed", v.seed));
  set("teu", num("teu", v.teu));
  set("fill", num("fill", v.fill));
  set("deckTiers", num("deck-tiers", v["deck-tiers"]));
  set("currentPort", num("current", v.current));
  set("reeferPct", num("reefer", v.reefer));
  set("dgPct", num("dg", v.dg));
  set("emptyPct", num("empties", v.empties));
  set("oogPct", num("oog", v.oog));
  set("vesselName", v.name);
  set("portsSource", v.ports as PortsSource | undefined);
  if (v.rotation) o.rotation = v.rotation.split(",").map((p) => p.trim().toUpperCase());
  if (v.mix) {
    const [a, b, c] = v.mix.split(",").map(Number);
    if ([a, b, c].some((x) => x === undefined || !Number.isFinite(x)))
      throw new Error("--mix needs three numbers");
    o.mix = { s20: a as number, s40: b as number, s45: c as number };
  } else o.mix = DEFAULT_MIX;
  if (v.vessel) {
    const json = JSON.parse(readFileSync(v.vessel, "utf8")) as {
      shipData?: { shipClass?: string };
    };
    o.vessel = vesselFromOvd(
      json,
      v.name ?? json.shipData?.shipClass ?? "SYNTH OVD",
      imoFromStem(`9999${String((o.seed ?? 1) % 100).padStart(2, "0")}`),
      Math.round(0.1 * 1000), // plugs: 100 unless the vessel file says otherwise
    );
  }
  const g = generate(o);
  const text = writeBaplie(g.plan);
  if (v.out) writeFileSync(v.out, text);
  else process.stdout.write(text);
  const truthPath = v.truth ?? (v.out && !v["no-truth"] ? `${v.out}.truth.json` : undefined);
  if (truthPath) writeFileSync(truthPath, `${JSON.stringify(g.truth)}\n`);
  const t = g.truth.totals;
  process.stderr.write(
    `synth ${version} seed ${g.truth.options.seed}: ${t.units} units, ${t.teu} TEU, ${t.reefers} reefers, ${t.dg} DG, ${t.empties} empty, ${t.oog} OOG; vessel ${g.truth.vessel.name} (${g.truth.vessel.slotsTeu} TEU slots)\n`,
  );
}

try {
  main();
} catch (err) {
  process.stderr.write(`synth: ${(err as Error).message}\n`);
  process.exitCode = 1;
}
