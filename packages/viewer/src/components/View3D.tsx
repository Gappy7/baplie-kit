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
  DOUBLE_BOTTOM,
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
/**
 * Opacity of the other units while one is selected. Materials are always `transparent` (opacity 1
 * when not ghosted): flipping `transparent` on a compiled material would need a shader rebuild
 * (three bakes an OPAQUE define into the program), so only opacity and depthWrite change.
 */
export const GHOST_OPACITY = 0.06;

export interface MaterialState {
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
}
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
  ghost,
  onMaterial,
  onHover,
  onPick,
}: {
  inst: InstanceClass;
  units: readonly UnitRow[];
  palette: Palette;
  mode: Parameters<typeof cellStyle>[0];
  ghost: boolean;
  onMaterial: (key: string, m: MaterialState) => void;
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

  // Report the material as three.js holds it, for the status element (and the e2e tests).
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read whenever ghosting changes
  useEffect(() => {
    const m = ref.current?.material as THREE.MeshLambertMaterial | undefined;
    if (m)
      onMaterial(inst.cls.key, {
        transparent: m.transparent,
        opacity: m.opacity,
        depthWrite: m.depthWrite,
      });
    invalidate();
  }, [ghost, inst, onMaterial, invalidate]);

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
      <meshLambertMaterial transparent opacity={ghost ? GHOST_OPACITY : 1} depthWrite={!ghost} />
    </instancedMesh>
  );
});

/** The selected unit, opaque, over the ghosted others. */
function SelectedBox({
  unit,
  layout,
  palette,
  mode,
}: {
  unit: UnitRow;
  layout: Layout;
  palette: Palette;
  mode: Parameters<typeof cellStyle>[0];
}) {
  const c = unitCentre(unit, layout);
  return (
    <mesh
      position={[c.x, c.y, c.z]}
      scale={[c.size[0] + 0.1, c.size[1] + 0.1, c.size[2] + 0.1]}
      raycast={noRaycast}
      renderOrder={20}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial
        color={colorOf(cellStyle(mode, unit, palette).fill)}
        emissive={colorOf(cellStyle(mode, unit, palette).fill)}
        emissiveIntensity={0.35}
        transparent
        depthTest={false}
      />
    </mesh>
  );
}

/** A thin vertical pin above the selected unit, so it can be found from afar. */
function Pin({ centre, top }: { centre: { x: number; y: number; z: number }; top: number }) {
  const len = Math.max(1, top - centre.y);
  return (
    <group renderOrder={22}>
      <mesh
        position={[centre.x, centre.y + len / 2, centre.z]}
        raycast={noRaycast}
        renderOrder={22}
      >
        <boxGeometry args={[0.35, len, 0.35]} />
        <meshBasicMaterial color="#10202F" transparent depthTest={false} />
      </mesh>
      <mesh position={[centre.x, top, centre.z]} raycast={noRaycast} renderOrder={22}>
        <sphereGeometry args={[1.3, 12, 8]} />
        <meshBasicMaterial color="#10202F" transparent depthTest={false} />
      </mesh>
    </group>
  );
}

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
      <lineSegments geometry={edges} raycast={noRaycast} renderOrder={21}>
        <lineBasicMaterial color={color} transparent depthTest={false} />
      </lineSegments>
      {fill !== undefined && (
        <mesh geometry={UNIT_BOX} raycast={noRaycast} renderOrder={19}>
          <meshBasicMaterial color="#ffffff" transparent opacity={fill} depthTest={false} />
        </mesh>
      )}
    </group>
  );
}

const HULL_BELOW = "#2c3e52";
const HULL_ABOVE = "#d3dbe3";
const COVER = "#7e8c9a";

/** Plan outline: tapered bow forward (-x), rounded stern aft. */
function hullShape(hull: Hull): THREE.Shape {
  const { minX, sternX, halfBeam: b, bowLength: bl } = hull;
  const r = Math.min(b * 0.7, (sternX - minX) / 4);
  const s = new THREE.Shape();
  s.moveTo(minX, -b);
  s.lineTo(sternX - r, -b);
  s.quadraticCurveTo(sternX, -b, sternX, -b + r);
  s.lineTo(sternX, b - r);
  s.quadraticCurveTo(sternX, b, sternX - r, b);
  s.lineTo(minX, b);
  s.bezierCurveTo(minX - bl * 0.55, b, minX - bl * 0.9, b * 0.45, minX - bl, 0);
  s.bezierCurveTo(minX - bl * 0.9, -b * 0.45, minX - bl * 0.55, -b, minX, -b);
  return s;
}

/**
 * Low-poly ship: opaque hull (dark below the waterline, light above), hatch covers between the
 * hold and the deck stacks, deckhouse with bridge wing and funnel. `xray` makes hull and covers
 * transparent so the hold shows.
 */
function Ship({
  hull,
  xray,
  onMaterial,
}: {
  hull: Hull;
  xray: boolean;
  onMaterial: (key: string, m: MaterialState) => void;
}) {
  const hullRef = useRef<THREE.Mesh>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read whenever x-ray changes
  useEffect(() => {
    const m = hullRef.current?.material as THREE.MeshLambertMaterial | undefined;
    if (m)
      onMaterial("hull", {
        transparent: m.transparent,
        opacity: m.opacity,
        depthWrite: m.depthWrite,
      });
  }, [xray, onMaterial]);
  const water = hull.holdHeight * 0.6;
  const lower = useMemo(
    () =>
      new THREE.ExtrudeGeometry(hullShape(hull), {
        depth: water + DOUBLE_BOTTOM,
        bevelEnabled: false,
      }),
    [hull, water],
  );
  const upper = useMemo(
    () =>
      new THREE.ExtrudeGeometry(hullShape(hull), {
        depth: hull.holdHeight - water,
        bevelEnabled: false,
      }),
    [hull, water],
  );
  const covers = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const m = covers.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    // Centred in the hatch gap, with a clear slot above (deck tiers) and below (hold tiers).
    const y = hull.holdHeight + 0.3;
    hull.hatches.forEach((h, i) => {
      mat.compose(
        new THREE.Vector3(h.x, y, 0),
        new THREE.Quaternion(),
        new THREE.Vector3(h.length, 0.22, hull.halfBeam * 2 - 1),
      );
      m.setMatrixAt(i, mat);
    });
    m.instanceMatrix.needsUpdate = true;
    invalidate();
  }, [hull, invalidate]);

  const hs = hull.house;
  const top = hull.holdHeight + hs.height;
  const op = xray ? 0.2 : 1;
  const solid = {
    transparent: true,
    opacity: op,
    depthWrite: !xray,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  } as const;
  return (
    <group>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <mesh ref={hullRef} geometry={lower} position={[0, 0, -DOUBLE_BOTTOM]} raycast={noRaycast}>
          <meshLambertMaterial color={HULL_BELOW} {...solid} />
        </mesh>
        <mesh geometry={upper} position={[0, 0, water]} raycast={noRaycast}>
          <meshLambertMaterial color={HULL_ABOVE} {...solid} />
        </mesh>
      </group>
      <instancedMesh
        ref={covers}
        args={[UNIT_BOX, undefined, hull.hatches.length]}
        raycast={noRaycast}
      >
        <meshLambertMaterial color={COVER} {...solid} />
      </instancedMesh>
      <mesh position={[hs.x, hull.holdHeight + hs.height / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[hs.length, hs.height, hs.width]} />
        <meshLambertMaterial color="#f1f3f5" />
      </mesh>
      <mesh position={[hs.x - hs.length * 0.2, top + 1.5, 0]} raycast={noRaycast}>
        <boxGeometry args={[hs.length * 0.55, 3, hs.width + 3]} />
        <meshLambertMaterial color="#e3e8ed" />
      </mesh>
      <mesh position={[hs.x + hs.length * 0.22, top + 3, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[1.7, 2.1, 6, 14]} />
        <meshLambertMaterial color="#34495e" />
      </mesh>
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
  ghost,
  xray,
  onMaterial,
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
  ghost: boolean;
  xray: boolean;
  onMaterial: (key: string, m: MaterialState) => void;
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

  // The preset the camera is on, until the user moves it: it is refitted when the view resizes.
  const current = useRef<{ name: Preset; at?: number | undefined } | undefined>(undefined);
  const fitCurrent = useCallback(
    (smooth: boolean) => {
      const p = current.current;
      if (p) apply(presetPose(p.name, hull, aspectRef.current, p.at), smooth);
    },
    [hull, apply],
  );

  // Pan limits and the first pose, once per plan.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const { min, max } = hull.bounds;
    const pad = 80;
    c.setBoundary(
      new THREE.Box3(
        new THREE.Vector3(min.x - pad, min.y - pad, min.z - pad),
        new THREE.Vector3(max.x + pad, max.y + pad, max.z + pad),
      ),
    );
    current.current = { name: "overview" };
    fitCurrent(false);
    const stop = () => {
      current.current = undefined;
    };
    c.addEventListener("controlstart", stop);
    return () => c.removeEventListener("controlstart", stop);
  }, [hull, fitCurrent]);

  // Resizing the view refits the preset (until the user has moved the camera).
  // biome-ignore lint/correctness/useExhaustiveDependencies: the aspect is what changes
  useEffect(() => fitCurrent(false), [aspect, fitCurrent]);

  useEffect(() => {
    rig.current = {
      go: (name) => {
        const s = viewerStore.getState();
        const unit = s.selection.unit !== undefined ? units[s.selection.unit] : undefined;
        const bay = unit?.bay ?? s.data?.view.bays[s.bay]?.bay;
        const at = bay === undefined ? undefined : bayX(bay);
        apply(presetPose(name, hull, aspectRef.current, at), true);
        // Set after the move starts: setLookAt may emit controlstart.
        current.current = { name, at };
      },
      flyTo: (i) => {
        const u = units[i];
        if (u?.bay === undefined) return;
        apply(unitPose(unitCentre(u, layout)), true);
        current.current = undefined;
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
        maxDistance={(hull.bounds.max.x - hull.bounds.min.x) * 3}
        maxPolarAngle={Math.PI * 0.56}
        smoothTime={0.25}
        dollyToCursor
      />
      <Ship hull={hull} xray={xray} onMaterial={onMaterial} />
      {instances.map((inst) => (
        <Boxes
          key={inst.cls.key}
          inst={inst}
          units={units}
          palette={palette}
          mode={mode}
          ghost={ghost && sel !== undefined}
          onMaterial={onMaterial}
          onHover={onHover}
          onPick={onPick}
        />
      ))}
      {sel?.bay !== undefined && sel.row !== undefined && sel.tier !== undefined && (
        <>
          {ghost && <SelectedBox unit={sel} layout={layout} palette={palette} mode={mode} />}
          <Outline centre={unitCentre(sel, layout)} color="#10202F" grow={0.35} />
          {ghost && <Pin centre={unitCentre(sel, layout)} top={hull.bounds.max.y + 4} />}
        </>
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
  const [materials, setMaterials] = useState<Record<string, MaterialState>>({});
  const onMaterial = useCallback(
    (key: string, m: MaterialState) => setMaterials((p) => ({ ...p, [key]: m })),
    [],
  );
  const rig = useRef<Rig | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [fps, setFps] = useState<number | undefined>();

  const units = data?.view.units;
  const selected = selUnit !== undefined ? units?.[selUnit] : undefined;
  const ghost = toggles.ghostOthers && selected !== undefined;
  // Hold contents hide behind an opaque hull: see through it when they are what is being looked at.
  const xray =
    toggles.xray ||
    toggles.onlyDiagnostics ||
    toggles.hideDeck ||
    (selected?.tier !== undefined && bandOfTier(selected.tier) === "hold");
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
              checked={toggles.xray}
              onChange={(e) => setView3d({ xray: e.target.checked })}
            />
            X-ray hull
          </label>
          <label title="Draw all other units semi-transparent while one is selected">
            <input
              type="checkbox"
              checked={toggles.ghostOthers}
              onChange={(e) => setView3d({ ghostOthers: e.target.checked })}
            />
            Ghost other units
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
            camera={{ fov: 40, near: 3, far: 4000, position: [0, 80, 200] }}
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
              ghost={toggles.ghostOthers}
              xray={xray}
              onMaterial={onMaterial}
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
          data-ghost={ghost}
          data-xray={xray}
          data-materials={JSON.stringify(materials)}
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
