import { CameraControls, Html } from "@react-three/drei";
import { Canvas, type ThreeEvent, useThree } from "@react-three/fiber";
import {
  Component,
  memo,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { cellStyle, type Palette } from "../lib/colors.js";
import {
  bandOfTier,
  bayX,
  buildInstances,
  type CameraPose,
  type Hull,
  hullOf,
  type InstanceClass,
  type Layout,
  makeLayout,
  type Preset,
  presetPose,
  tierY,
  unitCentre,
  unitPose,
} from "../lib/geometry3d.js";
import { webglAvailable } from "../lib/lazy3d.js";
import type { UnitRow } from "../lib/view-index.js";
import { useViewer, viewerStore } from "../store.js";
import { type Hover, Tooltip } from "./BaySection.js";
import { ColorModes } from "./ColorModes.js";
import { Legend } from "./Legend.js";

const noRaycast = () => null;
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const colorCache = new Map<string, THREE.Color>();
const colorOf = (hex: string): THREE.Color => {
  let c = colorCache.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    colorCache.set(hex, c);
  }
  return c;
};

/** All units of one size class: a single draw call, colours per instance. */
const Boxes = memo(function Boxes({
  inst,
  units,
  palette,
  mode,
  onHover,
  onPick,
}: {
  inst: InstanceClass;
  units: readonly UnitRow[];
  palette: Palette;
  mode: Parameters<typeof cellStyle>[0];
  onHover: (h: Hover | undefined) => void;
  onPick: (unit: number) => void;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    m.instanceMatrix.set(inst.matrices);
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.computeBoundingBox();
    invalidate();
  }, [inst, invalidate]);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let n = 0; n < inst.count; n++) {
      const u = units[inst.units[n] as number] as UnitRow;
      m.setColorAt(n, colorOf(cellStyle(mode, u, palette).fill));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    invalidate();
  }, [inst, units, palette, mode, invalidate]);

  const [l, h, w] = inst.cls.dims;
  const unitOf = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    e.instanceId === undefined ? undefined : inst.units[e.instanceId];
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a three.js object, not a DOM element
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, inst.count]}
      onPointerMove={(e) => {
        e.stopPropagation();
        const unit = unitOf(e);
        if (unit !== undefined)
          onHover({ unit, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY });
      }}
      onPointerOut={() => onHover(undefined)}
      onClick={(e) => {
        if (e.delta > 5) return; // a drag (orbit), not a click
        e.stopPropagation();
        const unit = unitOf(e);
        if (unit !== undefined) onPick(unit);
      }}
    >
      <boxGeometry args={[l - 0.1, h - 0.05, w - 0.08]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
});

function Outline({
  centre,
  color,
  grow,
  fill,
}: {
  centre: ReturnType<typeof unitCentre>;
  color: string;
  grow: number;
  fill?: number;
}) {
  const edges = useMemo(() => new THREE.EdgesGeometry(UNIT_BOX), []);
  const [l, h, w] = centre.size;
  return (
    <group position={[centre.x, centre.y, centre.z]} scale={[l + grow, h + grow, w + grow]}>
      <lineSegments geometry={edges} raycast={noRaycast} renderOrder={10}>
        <lineBasicMaterial color={color} depthTest={false} />
      </lineSegments>
      {fill !== undefined && (
        <mesh geometry={UNIT_BOX} raycast={noRaycast} renderOrder={9}>
          <meshBasicMaterial color="#ffffff" transparent opacity={fill} depthTest={false} />
        </mesh>
      )}
    </group>
  );
}

/** Procedural hull (extruded plan outline, pointed bow forward = -x) and one hatch cover per bay. */
function HullAndHatches({ hull }: { hull: Hull }) {
  const geo = useMemo(() => {
    const { minX, maxX, halfBeam: b } = hull;
    const bow = (maxX - minX) * 0.1;
    const s = new THREE.Shape();
    s.moveTo(maxX + 1, -b);
    s.lineTo(minX, -b);
    s.quadraticCurveTo(minX - bow * 0.5, -b, minX - bow, 0);
    s.quadraticCurveTo(minX - bow * 0.5, b, minX, b);
    s.lineTo(maxX + 1, b);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: hull.holdHeight, bevelEnabled: false });
  }, [hull]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geo, 25), [geo]);
  const covers = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const m = covers.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    hull.hatches.forEach((h, i) => {
      mat.compose(
        new THREE.Vector3(h.x, hull.holdHeight + 0.35, 0),
        new THREE.Quaternion(),
        new THREE.Vector3(h.length, 0.3, hull.halfBeam * 2 - 0.6),
      );
      m.setMatrixAt(i, mat);
    });
    m.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [hull, invalidate]);
  return (
    <group>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={geo} raycast={noRaycast} renderOrder={-2}>
          <meshLambertMaterial
            color="#6c7f92"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <lineSegments geometry={edges} raycast={noRaycast}>
          <lineBasicMaterial color="#3d4f61" />
        </lineSegments>
      </group>
      <instancedMesh
        ref={covers}
        args={[UNIT_BOX, undefined, hull.hatches.length]}
        raycast={noRaycast}
        renderOrder={-1}
      >
        <meshLambertMaterial color="#9fb0c0" transparent opacity={0.5} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

export interface Rig {
  go(name: Preset): void;
  flyTo(unit: number): void;
}

function Scene({
  rig,
  layout,
  hull,
  instances,
  units,
  palette,
  mode,
  hasUnknown,
  onHover,
  onPick,
  hover,
}: {
  rig: RefObject<Rig | null>;
  layout: Layout;
  hull: Hull;
  instances: InstanceClass[];
  units: readonly UnitRow[];
  palette: Palette;
  mode: Parameters<typeof cellStyle>[0];
  hasUnknown: boolean;
  onHover: (h: Hover | undefined) => void;
  onPick: (unit: number) => void;
  hover: number | undefined;
}) {
  const controls = useRef<CameraControls>(null);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const selected = useViewer((s) => s.selection.unit);
  const aspect = size.width / Math.max(1, size.height);
  const aspectRef = useRef(aspect);
  aspectRef.current = aspect;

  const apply = useCallback(
    (pose: CameraPose, smooth: boolean) => {
      const c = controls.current;
      if (!c) return;
      void c.setLookAt(...pose.position, ...pose.target, smooth);
      invalidate();
    },
    [invalidate],
  );

  // Pan limits and the first pose, once per plan.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const pad = 80;
    c.setBoundary(
      new THREE.Box3(
        new THREE.Vector3(hull.minX - pad, -60, -hull.halfBeam - pad),
        new THREE.Vector3(hull.maxX + pad, hull.deckTop + pad, hull.halfBeam + pad),
      ),
    );
    apply(presetPose("overview", hull, aspectRef.current), false);
  }, [hull, apply]);

  useEffect(() => {
    rig.current = {
      go: (name) => {
        const s = viewerStore.getState();
        const unit = s.selection.unit !== undefined ? units[s.selection.unit] : undefined;
        const bay = unit?.bay ?? s.data?.view.bays[s.bay]?.bay;
        apply(
          presetPose(name, hull, aspectRef.current, bay === undefined ? undefined : bayX(bay)),
          true,
        );
      },
      flyTo: (i) => {
        const u = units[i];
        if (u?.bay === undefined) return;
        apply(unitPose(unitCentre(u, layout)), true);
      },
    };
    return () => {
      rig.current = null;
    };
  }, [rig, hull, layout, units, apply]);

  const sel = selected !== undefined ? units[selected] : undefined;
  const hov = hover !== undefined && hover !== selected ? units[hover] : undefined;
  const unknownAt = hasUnknown ? tierY(72, layout) + 6 : 0;
  return (
    <>
      <ambientLight intensity={1.1} />
      <hemisphereLight args={["#ffffff", "#8a98a6", 0.7]} />
      <directionalLight position={[hull.maxX, 160, 120]} intensity={1.6} />
      <CameraControls
        ref={controls}
        makeDefault
        minDistance={6}
        maxDistance={(hull.maxX - hull.minX) * 2.5}
        maxPolarAngle={Math.PI * 0.56}
        smoothTime={0.25}
        dollyToCursor
      />
      <HullAndHatches hull={hull} />
      {instances.map((inst) => (
        <Boxes
          key={inst.cls.key}
          inst={inst}
          units={units}
          palette={palette}
          mode={mode}
          onHover={onHover}
          onPick={onPick}
        />
      ))}
      {sel?.bay !== undefined && sel.tier !== undefined && (
        <Outline centre={unitCentre(sel, layout)} color="#10202F" grow={0.35} fill={0.45} />
      )}
      {hov?.bay !== undefined && hov.tier !== undefined && (
        <Outline centre={unitCentre(hov, layout)} color="#10202F" grow={0.2} />
      )}
      {hasUnknown && (
        <Html position={[hull.minX, unknownAt, 0]} className="label3d" zIndexRange={[5, 0]}>
          deck/hold unknown (tiers 72–80)
        </Html>
      )}
    </>
  );
}

/** Legend of the units drawn; memoised so hovering does not recount 10 000 units. */
const DrawnLegend = memo(function DrawnLegend({ instances }: { instances: InstanceClass[] }) {
  const ids = useMemo(() => instances.flatMap((c) => [...c.units]), [instances]);
  return <Legend units={ids} />;
});

function Unavailable({ children }: { children: ReactNode }) {
  return (
    <div className="view3d-unavailable" role="alert" data-testid="view3d-unavailable">
      <h2>The 3D view is not available</h2>
      <p>{children}</p>
      <p className="fine">The bay plan, the table and the diagnostics keep working.</p>
    </div>
  );
}

class GlBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override render() {
    if (!this.state.error) return this.props.children;
    return <Unavailable>The 3D renderer failed to start ({this.state.error.message}).</Unavailable>;
  }
}

const PRESETS: { id: Preset; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "side", label: "Side" },
  { id: "top", label: "Top" },
  { id: "aft", label: "From aft" },
  { id: "bay", label: "Bay focus" },
];

function Viewport() {
  const data = useViewer((s) => s.data);
  const mode = useViewer((s) => s.colorMode);
  const toggles = useViewer((s) => s.view3d);
  const focus = useViewer((s) => s.focus);
  const selUnit = useViewer((s) => s.selection.unit);
  const selectUnit = useViewer((s) => s.selectUnit);
  const setView3d = useViewer((s) => s.setView3d);
  const [hover, setHover] = useState<Hover | undefined>();
  const rig = useRef<Rig | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [fps, setFps] = useState<number | undefined>();

  const units = data?.view.units;
  const layout = useMemo(() => makeLayout(units ?? []), [units]);
  const hull = useMemo(() => hullOf(units ?? [], layout), [units, layout]);
  const instances = useMemo(
    () => buildInstances(units ?? [], layout, toggles),
    [units, layout, toggles],
  );
  const hasUnknown = useMemo(
    () => (units ?? []).some((u) => u.tier !== undefined && bandOfTier(u.tier) === "unknown"),
    [units],
  );

  // A diagnostic click flies the camera to its unit.
  const lastFocus = useRef(focus);
  useEffect(() => {
    if (focus === lastFocus.current) return;
    lastFocus.current = focus;
    const u = viewerStore.getState().selection.unit;
    if (u !== undefined) rig.current?.flyTo(u);
  }, [focus]);

  // Frame rate while the pointer is over the scene is not tracked; this is a one-off probe
  // for the dev overlay (?fps) and the performance check.
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("fps")) return;
    let raf = 0;
    let n = 0;
    let t0 = performance.now();
    const tick = (t: number) => {
      n++;
      if (t - t0 >= 1000) {
        setFps(Math.round((n * 1000) / (t - t0)));
        n = 0;
        t0 = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!data || !units) return null;
  const unit = selUnit !== undefined ? units[selUnit] : undefined;
  const shown = instances.reduce((n, c) => n + c.count, 0);
  const total = data.view.counts.units - data.view.counts.unplaced;
  const hoveredUnit = hover ? units[hover.unit] : undefined;

  return (
    <div className="view3d">
      <div className="view3d-bar">
        <ColorModes />
        <fieldset className="v3-group">
          <legend>Show</legend>
          <label>
            <input
              type="checkbox"
              checked={!toggles.hideDeck}
              onChange={(e) => setView3d({ hideDeck: !e.target.checked })}
            />
            Deck
          </label>
          <label>
            <input
              type="checkbox"
              checked={!toggles.hideHold}
              onChange={(e) => setView3d({ hideHold: !e.target.checked })}
            />
            Hold
          </label>
          <label>
            <input
              type="checkbox"
              checked={toggles.onlyDiagnostics}
              onChange={(e) => setView3d({ onlyDiagnostics: e.target.checked })}
            />
            Only units with diagnostics
          </label>
        </fieldset>
        <fieldset className="v3-group">
          <legend>View</legend>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn-sm"
              onClick={() => rig.current?.go(p.id)}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            className="btn-sm"
            disabled={selUnit === undefined}
            onClick={() => selUnit !== undefined && rig.current?.flyTo(selUnit)}
          >
            Focus unit
          </button>
        </fieldset>
      </div>
      <div className="view3d-stage" ref={stage} onPointerLeave={() => setHover(undefined)}>
        <GlBoundary>
          <Canvas
            frameloop="demand"
            dpr={[1, 1.75]}
            camera={{ fov: 40, near: 0.5, far: 4000, position: [0, 80, 200] }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
            aria-label="3D view of the vessel. Use the bay plan or the table for keyboard navigation."
            role="img"
          >
            <Scene
              rig={rig}
              layout={layout}
              hull={hull}
              instances={instances}
              units={units}
              palette={data.palette}
              mode={mode}
              hasUnknown={hasUnknown}
              onHover={setHover}
              onPick={selectUnit}
              hover={hover?.unit}
            />
          </Canvas>
        </GlBoundary>
        {hover && <Tooltip hover={hover} />}
        {fps !== undefined && <span className="fps">{fps} fps</span>}
      </div>
      <div className="view3d-foot">
        <p
          className="fine"
          role="status"
          data-testid="view3d"
          data-ready="true"
          data-shown={shown}
          data-selected-unit={selUnit ?? ""}
          data-selected-position={unit?.position ?? ""}
          data-hovered-position={hoveredUnit?.position ?? ""}
        >
          {shown} of {total} units drawn.
          {unit
            ? ` Selected ${unit.id ?? "unit"} at ${unit.position}.`
            : " Click a container to select it."}
          {" Drag to orbit, right-drag to pan, wheel to zoom."}
        </p>
        <DrawnLegend instances={instances} />
      </div>
    </div>
  );
}

export default function View3D() {
  if (!webglAvailable())
    return <Unavailable>This browser or device has no WebGL, which the 3D view needs.</Unavailable>;
  return <Viewport />;
}
