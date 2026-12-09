import { beforeAll, describe, expect, it } from "vitest";
import { createViewerStore } from "../src/store.js";
import { handleMessage } from "../src/worker/handler.js";
import { type LoadedPayload, PROTOCOL_VERSION } from "../src/worker/protocol.js";
import { buffer, demo } from "./helpers.js";

let payload: LoadedPayload;

beforeAll(() => {
  handleMessage(
    {
      v: PROTOCOL_VERSION,
      type: "load",
      id: 1,
      name: "issues.edi",
      bytes: buffer(demo("feeder-1000teu-issues.edi")),
    },
    (m) => {
      if (m.type === "loaded") {
        const { v: _v, type: _t, id: _i, ...rest } = m;
        payload = rest;
      }
    },
  );
});

const ready = () => {
  const s = createViewerStore();
  s.getState().startLoad("issues.edi");
  s.getState().finishLoad({ ok: true, payload });
  return s;
};

describe("viewer store", () => {
  it("goes idle → loading → ready and opens on the first bay with an error", () => {
    const s = createViewerStore();
    expect(s.getState().status).toBe("idle");
    s.getState().startLoad("issues.edi");
    expect(s.getState()).toMatchObject({ status: "loading", fileName: "issues.edi" });
    s.getState().finishLoad({ ok: true, payload });
    const st = s.getState();
    expect(st.status).toBe("ready");
    expect(st.data?.view.bays[st.bay]?.worst).toBe("error");
    expect(st.data?.view.bays.slice(0, st.bay).some((b) => b.worst === "error")).toBe(false);
  });

  it("shows a failure and ignores a superseded load", () => {
    const s = createViewerStore();
    s.getState().startLoad("x.edi");
    s.getState().finishLoad({ ok: false, kind: "superseded", message: "" });
    expect(s.getState().status).toBe("loading");
    s.getState().finishLoad({ ok: false, kind: "not-baplie", message: "nope" });
    expect(s.getState()).toMatchObject({
      status: "error",
      error: { kind: "not-baplie", message: "nope" },
    });
  });

  it("selecting a diagnostic selects its unit and moves to its bay", () => {
    const s = ready();
    const { diagnostics, view } = payload;
    const di = diagnostics.findIndex((d) => d.ruleId === "BPL-POS-003");
    s.getState().setBay(0);
    s.getState().selectDiagnostic(di);
    const st = s.getState();
    const unit = view.units[st.selection.unit as number];
    expect(unit?.position).toBe(diagnostics[di]?.location?.position);
    expect(st.selection.diag).toBe(di);
    expect(view.bays[st.bay]?.bay).toBe(14); // 0130702: odd bay 13 belongs to 40' bay 14
  });

  it("a plan-level diagnostic selects no unit", () => {
    const s = ready();
    const di = payload.diagnostics.findIndex((d) => d.ruleId === "BPL-HDR-002");
    s.getState().selectDiagnostic(di);
    expect(s.getState().selection).toEqual({ diag: di });
  });

  it("bay navigation stays in range", () => {
    const s = ready();
    const n = payload.view.bays.length;
    s.getState().setBay(0);
    s.getState().moveBay(-1);
    expect(s.getState().bay).toBe(0);
    s.getState().setBay(n + 5);
    expect(s.getState().bay).toBe(n - 1);
  });

  it("3D toggles and the focus counter (diagnostic clicks only)", () => {
    const s = ready();
    s.getState().setTab("3d");
    expect(s.getState().tab).toBe("3d");
    s.getState().setView3d({ hideDeck: true });
    s.getState().setView3d({ onlyDiagnostics: true });
    expect(s.getState().view3d).toEqual({
      hideDeck: true,
      hideHold: false,
      onlyDiagnostics: true,
      ghostOthers: true,
      xray: false,
    });
    const di = payload.view.diagUnit.findIndex((u) => u >= 0);
    s.getState().selectUnit(0);
    expect(s.getState().focus).toBe(0);
    s.getState().selectDiagnostic(di);
    expect(s.getState().focus).toBe(1);
    expect(s.getState().selection.unit).toBe(payload.view.diagUnit[di]);
  });

  it("severity chips filter; reset keeps the colour mode", () => {
    const s = ready();
    s.getState().filterSeverity("error");
    expect(s.getState().severities).toEqual({ error: true, warning: false, info: false });
    s.getState().filterSeverity("error");
    expect(s.getState().severities).toEqual({ error: true, warning: true, info: true });
    s.getState().filterSeverity("info");
    s.getState().filterSeverity("warning");
    expect(s.getState().severities).toEqual({ error: false, warning: true, info: false });
    s.getState().setColorMode("weight");
    s.getState().reset();
    expect(s.getState()).toMatchObject({
      status: "idle",
      colorMode: "weight",
      severities: { error: true, warning: true, info: true },
    });
  });
});
