import type { Finding, Rule } from "../../types.js";

interface Opts extends Record<string, string | number | boolean> {
  scope: "loaded-here" | "all-full";
}

export const rule: Rule<Opts> = {
  id: "BPL-WGT-003",
  title: "VGM missing on full export container",
  severity: "error",
  appliesTo: ["v3"],
  requires: [],
  migRef: "3.1.1 pos 00270 (MEA+AAE+VGM), §5.11",
  explanation:
    "SOLAS requires a verified gross mass for every full container loaded on a vessel. In BAPLIE 3 the VGM is MEA+AAE+VGM. By default only containers loaded at the port of departure of this message are checked; set scope to all-full to check every full container. Containers without a port of loading are not checked in the default scope.",
  options: {
    defaults: { scope: "loaded-here" },
    describe: {
      scope:
        "loaded-here: full containers whose port of loading is the port of departure; all-full: every full container",
    },
    allowed: { scope: ["loaded-here", "all-full"] },
  },
  check(ctx, options) {
    const out: Finding[] = [];
    const dep = ctx.plan.voyage.portOfDeparture?.unlocode;
    for (const { location, equipment: e } of ctx.index.units) {
      if (e.kind !== "CN" || e.fullEmpty !== "full" || e.weights.vgmKg !== undefined) continue;
      if (options.scope === "loaded-here") {
        const pol = e.ports.loading?.unlocode;
        if (dep === undefined || pol !== dep) continue;
      }
      const pos = location.position.iso9711 ?? location.position.raw;
      const who = e.id ?? "(no id)";
      out.push({
        message: `Full container ${who} at ${location.position.raw} has no VGM`,
        location: {
          position: pos,
          ...(e.id !== undefined ? { equipmentId: e.id } : {}),
          source: e.source,
        },
        fix: "Add MEA+AAE+VGM with the verified gross mass",
      });
    }
    return out;
  },
};
