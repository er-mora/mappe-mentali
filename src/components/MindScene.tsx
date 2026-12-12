import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useMind } from '../store';
import { pathEdges } from '../lib/layout';
import type { LayoutResult, Vec3 } from '../lib/layout';
import type { LayoutMode } from '../types';
import type { Theme } from '../lib/themes';
import { nodeAnchors } from '../lib/nodeLayer';
import { filterView } from '../lib/filter';
import { hiddenNodeIds } from '../lib/visibility';
import { Edges } from './Edges';

type ControlsLike = {
  target: THREE.Vector3;
  update: () => void;
  addEventListener: (type: string, fn: () => void) => void;
  removeEventListener: (type: string, fn: () => void) => void;
};

const CAMERA_DIR: Record<LayoutMode, [number, number, number]> = {
  cone: [0.26, 1.85, 1],
  orbit: [0.18, 1.95, 1],
  tree: [0.14, 0.18, 1],
  // Three-quarter view so front, right and top faces read at once.
  cube: [0.72, 0.62, 1],
  // The 2D view has its own renderer; this entry only satisfies the map type.
  flat: [0, 0, 1],
};

interface Padding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function fitGoal(
  layout: LayoutResult,
  mode: LayoutMode,
  camera: THREE.PerspectiveCamera,
  size: { width: number; height: number },
  padding: Padding,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const dir = new THREE.Vector3(...CAMERA_DIR[mode]).normalize();
  const center = new THREE.Vector3(...layout.bounds.center);
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(worldUp, dir).normalize();
  const up = new THREE.Vector3().crossVectors(dir, right).normalize();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const aspect = size.width / size.height;
  const availW = Math.max(0.3, (size.width - padding.left - padding.right) / size.width);
  const availH = Math.max(0.3, (size.height - padding.top - padding.bottom) / size.height);
  const df = Math.max(6, Math.min(18, 12 * (size.height / 900)));

  let dist = 14;
  for (const node of layout.list) {
    const rel = new THREE.Vector3(...node.pos).sub(center);
    const x = Math.abs(rel.dot(right)) + (node.metrics.width * df) / size.height / 2;
    const y = Math.abs(rel.dot(up)) + (node.metrics.height * df) / size.height / 2;
    const z = rel.dot(dir);
    const dx = z + x / (tan * aspect * availW);
    const dy = z + y / (tan * availH);
    dist = Math.max(dist, dx, dy);
  }
  dist *= 1.06;

  const offsetPx = (padding.left - padding.right) / 2;
  const visibleWidth = 2 * tan * dist * aspect;
  const target = center.clone().addScaledVector(right, -(offsetPx / size.width) * visibleWidth);
  const pos = target.clone().addScaledVector(dir, dist);
  return { pos, target };
}

function CameraRig({ layout, mode, padding }: { layout: LayoutResult; mode: LayoutMode; padding: Padding }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as unknown as ControlsLike | null;
  const fitToken = useMind((s) => s.fitToken);
  const focus = useMind((s) => s.focus);

  const layoutRef = useRef(layout);
  const paddingRef = useRef(padding);
  layoutRef.current = layout;
  paddingRef.current = padding;

  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  const fit = useCallback(() => {
    goal.current = fitGoal(layoutRef.current, mode, camera, size, paddingRef.current);
  }, [camera, mode, size]);

  useEffect(() => {
    const far = Math.max(400, layout.radius * 12);
    if (Math.abs(camera.far - far) > 1) {
      camera.far = far;
      camera.updateProjectionMatrix();
    }
  }, [camera, layout.radius]);

  useEffect(() => {
    fit();
  }, [fit, fitToken, controls]);

  useEffect(() => {
    if (!focus) return;
    const current = layoutRef.current;
    const node = current.nodes.get(focus.id);
    if (!node) return;

    if (focus.keepZoom) {
      // Pan onto the node without changing the zoom level, so the user keeps
      // reading the same scale while its children spread out.
      const pos = new THREE.Vector3(...node.pos);
      const currentTarget = controls?.target ?? new THREE.Vector3(0, 0, 0);
      const dir = camera.position.clone().sub(currentTarget);
      if (dir.lengthSq() < 0.001) dir.set(0, 0.5, 1);
      dir.normalize();
      const distance = Math.max(4.5, camera.position.distanceTo(currentTarget));
      goal.current = { pos: pos.clone().addScaledVector(dir, distance), target: pos };
      return;
    }

    // Frame the node together with its direct children: in a big map the
    // children can sit far from the parent, and a fixed close-up would
    // leave them outside the viewport.
    const subset = current.list.filter((n) => n.id === node.id || n.parentId === node.id);
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (const n of subset) {
      minX = Math.min(minX, n.pos[0]);
      minY = Math.min(minY, n.pos[1]);
      minZ = Math.min(minZ, n.pos[2]);
      maxX = Math.max(maxX, n.pos[0]);
      maxY = Math.max(maxY, n.pos[1]);
      maxZ = Math.max(maxZ, n.pos[2]);
    }
    const center: Vec3 = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];
    let radius = 8;
    for (const n of subset) {
      radius = Math.max(
        radius,
        Math.hypot(n.pos[0] - center[0], n.pos[1] - center[1], n.pos[2] - center[2]) + 4,
      );
    }
    goal.current = fitGoal(
      {
        ...current,
        list: subset,
        radius,
        bounds: { min: [minX, minY, minZ], max: [maxX, maxY, maxZ], center },
      },
      mode,
      camera,
      size,
      paddingRef.current,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.token]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      goal.current = null;
    };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, [controls]);

  useFrame((_, delta) => {
    if (!goal.current || !controls) return;
    const k = 1 - Math.exp(-delta * 4.6);
    camera.position.lerp(goal.current.pos, k);
    controls.target.lerp(goal.current.target, k);
    controls.update();
    if (
      camera.position.distanceTo(goal.current.pos) < 0.06 &&
      controls.target.distanceTo(goal.current.target) < 0.06
    ) {
      camera.position.copy(goal.current.pos);
      controls.target.copy(goal.current.target);
      controls.update();
      goal.current = null;
    }
  });

  return null;
}

function WheelZoom({ maxDistance }: { maxDistance: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as ControlsLike | null;

  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.('[data-node-id]')) return;
      if (!controls) return;
      event.preventDefault();
      const offset = camera.position.clone().sub(controls.target);
      const dist = offset.length();
      const next = THREE.MathUtils.clamp(
        dist * (1 + Math.sign(event.deltaY) * 0.1),
        5,
        maxDistance,
      );
      offset.setLength(next);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [camera, controls, maxDistance]);

  return null;
}

function CubeFrame({ half, theme }: { half: number; theme: Theme }) {
  const geometry = useMemo(() => {
    const box = new THREE.BoxGeometry(half * 2, half * 2, half * 2);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [half]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        color={theme.accent}
        transparent
        opacity={theme.light ? 0.3 : 0.18}
        depthWrite={false}
      />
    </lineSegments>
  );
}

function RootAura({ pos, theme }: { pos: [number, number, number]; theme: Theme }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = clock.elapsedTime * 0.18;
  });
  return (
    <group position={[pos[0], pos[1] - 1.05, pos[2]]}>
      <group ref={group}>
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[3.2, 3.26, 128]} />
          <meshBasicMaterial
            color={theme.accent}
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[4.15, 4.18, 128]} />
          <meshBasicMaterial
            color={theme.accent2}
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[4.5, 72]} />
          <meshBasicMaterial
            color={theme.accent}
            transparent
            opacity={0.055}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {[0, 2.1, 4.2].map((angle, i) => (
          <mesh
            key={angle}
            position={[
              Math.cos(angle) * (i === 1 ? 4.16 : 3.23),
              0,
              Math.sin(angle) * (i === 1 ? 4.16 : 3.23),
            ]}
          >
            <sphereGeometry args={[i === 1 ? 0.035 : 0.055, 10, 10]} />
            <meshBasicMaterial color={i === 1 ? theme.accent2 : theme.accent} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Projects every placed node into screen space and drives the DOM anchors.
 * The scale mirrors drei's `distanceFactor` math so cards feel like they
 * live in the scene instead of floating on top of it.
 */
function NodeProjector({ layout }: { layout: LayoutResult }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const v = useMemo(() => new THREE.Vector3(), []);

  // Get nodes matching tag filter
  const tagFilter = useMind((s) => s.ui.tagFilter);
  const filterFocusId = useMind((s) => s.ui.filterFocusId);
  const doc = useMind((s) => s.doc);
  const view = useMemo(
    () => filterView(doc, tagFilter, filterFocusId),
    [tagFilter, filterFocusId, doc],
  );

  useFrame(() => {
    const h = size.height || 1;
    const distanceFactor = Math.max(6, Math.min(18, 12 * (h / 900)));
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = size.width / 2;
    const halfH = size.height / 2;

    for (const node of layout.list) {
      const el = nodeAnchors.get(node.id);
      if (!el) continue;
      // Hide nodes that are neither filtered nor related to the focused one.
      if (view.active && !view.visible.has(node.id)) {
        el.style.visibility = 'hidden';
        continue;
      }
      v.set(node.pos[0], node.pos[1], node.pos[2]);
      const dist = camera.position.distanceTo(v);
      v.project(camera);
      if (v.z > 1) {
        if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
        continue;
      }
      const x = (v.x + 1) * halfW;
      const y = (1 - v.y) * halfH;
      const scale = distanceFactor / (2 * tan * Math.max(0.25, dist));
      el.style.visibility = 'visible';
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      el.style.zIndex = String(Math.max(0, 200000 - Math.round(dist * 100)));
    }
  });

  return null;
}

function SceneContents({
  layout,
  theme,
  padding,
}: {
  layout: LayoutResult;
  theme: Theme;
  padding: Padding;
}) {
  const doc = useMind((s) => s.doc);
  const selectedId = useMind((s) => s.selectedId);
  const hoverId = useMind((s) => s.hoverId);
  const autoRotate = useMind((s) => s.ui.autoRotate);
  const query = useMind((s) => s.ui.search).trim().toLowerCase();
  const tagFilter = useMind((s) => s.ui.tagFilter);
  const filterFocusId = useMind((s) => s.ui.filterFocusId);

  const activeEdges = useMemo(() => pathEdges(doc, selectedId), [doc, selectedId]);
  const matches = useMemo(() => {
    if (!query) return null;
    const hidden = hiddenNodeIds(doc);
    const set = new Set<string>();
    for (const [id, node] of Object.entries(doc.nodes)) {
      if (hidden.has(id)) continue;
      if (node.title.toLowerCase().includes(query) || (node.note ?? '').toLowerCase().includes(query)) {
        set.add(id);
      }
    }
    return set;
  }, [query, doc]);

  const root = layout.nodes.get(doc.rootId);
  const floorY = layout.bounds.min[1] - 3.6;
  const center = layout.bounds.center;
  const extent = layout.radius;
  const fogDensity = 0.0075 * Math.min(1, 20 / Math.max(20, extent));
  const gridUnit = Math.max(2, extent / 40);
  const gridFade = Math.max(78, extent * 3.4);
  const sparkleScale = Math.max(72, extent * 2.8);
  const sparkleHeight = Math.max(40, extent * 1.8);
  const maxDistance = Math.max(150, extent * 8);

  return (
    <>
      <fogExp2 attach="fog" args={[theme.fog, fogDensity]} />
      <CameraRig layout={layout} mode={doc.layout} padding={padding} />
      <WheelZoom maxDistance={maxDistance} />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.55}
        zoomSpeed={0.85}
        panSpeed={0.7}
        minDistance={4.5}
        maxDistance={maxDistance}
        autoRotate={autoRotate}
        autoRotateSpeed={0.45}
        screenSpacePanning
      />
      <Grid
        position={[0, floorY, 0]}
        cellSize={gridUnit}
        cellThickness={0.55}
        cellColor={theme.gridCell}
        sectionSize={gridUnit * 5}
        sectionThickness={1.1}
        sectionColor={theme.gridSection}
        fadeDistance={gridFade}
        fadeStrength={1.4}
        infiniteGrid
        followCamera={false}
        side={THREE.DoubleSide}
      />
      <Sparkles
        count={90}
        scale={[sparkleScale, sparkleHeight, sparkleScale]}
        position={[center[0], center[1], center[2]]}
        size={1.5}
        speed={0.18}
        opacity={theme.light ? 0.28 : 0.4}
        color={theme.sparkle}
        noise={0.5}
      />
      {root && <RootAura pos={root.pos} theme={theme} />}
      {doc.layout === 'cube' && layout.cubeHalf ? (
        <CubeFrame half={layout.cubeHalf} theme={theme} />
      ) : null}
      <NodeProjector layout={layout} />
      <Edges
        doc={doc}
        layout={layout}
        activeEdges={activeEdges}
        hoverId={hoverId}
        dim={Boolean(matches)}
        tagFilter={tagFilter}
        filterFocusId={filterFocusId}
      />
    </>
  );
}

export function MindScene({ layout, theme }: { layout: LayoutResult; theme: Theme }) {
  const ui = useMind((s) => s.ui);

  const padding = useMemo<Padding>(
    () => ({
      left: 16 + (!ui.presentation && ui.outlineOpen ? ui.outlineWidth : 0) + 24,
      right: 16 + (!ui.presentation && ui.inspectorOpen ? 320 : 0) + 24,
      top: ui.presentation ? 48 : 96,
      bottom: ui.presentation ? 56 : 104,
    }),
    [ui.outlineOpen, ui.outlineWidth, ui.inspectorOpen, ui.presentation],
  );

  return (
    <Canvas
      camera={{ position: [0, 18, 44], fov: 45, near: 0.1, far: 400 }}
      dpr={[1, 1.8]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <SceneContents layout={layout} theme={theme} padding={padding} />
    </Canvas>
  );
}
