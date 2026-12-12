import type { MindDoc, MindNode } from '../types';
import type { Theme } from './themes';
import { MAX_SPREAD, MIN_SPREAD } from './spacing';
import { hiddenNodeIds } from './visibility';

export type Vec3 = [number, number, number];

export interface NodeMetrics {
  width: number;
  height: number;
  lines: number;
  fontSize: number;
  lineHeight: number;
  padding: number;
  weight: number;
  root: boolean;
}

export interface PlacedNode {
  id: string;
  parentId: string | null;
  depth: number;
  pos: Vec3;
  metrics: NodeMetrics;
  color: string;
  branch: number;
  childCount: number;
  hiddenCount: number;
  collapsed: boolean;
  hasChildren: boolean;
}

export interface LayoutResult {
  nodes: Map<string, PlacedNode>;
  list: PlacedNode[];
  bounds: { min: Vec3; max: Vec3; center: Vec3 };
  maxDepth: number;
  /** World-space radius of the whole map, used to scale fog, grid and camera range. */
  radius: number;
  /** Half side of the cube for the `cube` layout, used to draw its frame. */
  cubeHalf?: number;
}

export interface LayoutOptions {
  /** Global spacing multiplier driven by the toolbar slider. */
  spread?: number;
  /** Nodes whose children get extra room (Inspector "Espandi"). */
  expanded?: readonly string[];
}

const FONT_UI = '"Inter Variable", "Segoe UI", system-ui, sans-serif';
const FONT_DISPLAY = '"Space Grotesk Variable", "Inter Variable", system-ui, sans-serif';

const STYLES = {
  root: { width: 344, fontSize: 22, lineHeight: 27, padding: 24, weight: 700, root: true },
  l1: { width: 252, fontSize: 16, lineHeight: 21, padding: 17, weight: 650, root: false },
  l2: { width: 218, fontSize: 14, lineHeight: 19, padding: 15, weight: 540, root: false },
  l3: { width: 204, fontSize: 13.2, lineHeight: 18, padding: 14, weight: 500, root: false },
};

function styleFor(depth: number) {
  if (depth === 0) return STYLES.root;
  if (depth === 1) return STYLES.l1;
  if (depth === 2) return STYLES.l2;
  return STYLES.l3;
}

let measureCtx: CanvasRenderingContext2D | null = null;
const lineCache = new Map<string, number>();

function wrapLineCount(text: string, maxWidth: number, font: string): number {
  if (typeof document === 'undefined') return 1;
  const key = `${font}|${maxWidth}|${text}`;
  const cached = lineCache.get(key);
  if (cached !== undefined) return cached;

  if (!measureCtx) {
    const canvas = document.createElement('canvas');
    measureCtx = canvas.getContext('2d');
  }
  if (!measureCtx) return 1;

  measureCtx.font = font;
  let total = 0;
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      total += 1;
      continue;
    }
    let lines = 1;
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureCtx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines += 1;
          current = word;
        } else {
          current = word;
        }
        const wordWidth = measureCtx.measureText(current).width;
        if (wordWidth > maxWidth) {
          const extra = Math.ceil(wordWidth / maxWidth) - 1;
          lines += extra;
        }
      }
    }
    total += lines;
  }
  lineCache.set(key, total);
  return total;
}

export function metricsFor(node: MindNode, depth: number): NodeMetrics {
  const style = styleFor(depth);
  const accentSpace = depth === 0 ? 0 : 5;
  const maxWidth = style.width - style.padding * 2 - accentSpace;
  const font = `${style.weight} ${style.fontSize}px ${depth === 0 ? FONT_DISPLAY : FONT_UI}`;
  const lines = Math.max(1, wrapLineCount(node.title || ' ', maxWidth, font));
  const meta = node.markers.length > 0 || node.note ? 22 : 0;
  const eyebrow = depth === 0 ? 18 : 0;
  const tagWidth = node.tags.reduce((sum, tag) => sum + tag.length * 5 + 16, 0);
  const tagRows = node.tags.length > 0 ? Math.min(3, Math.ceil(tagWidth / maxWidth)) : 0;
  const tags = tagRows > 0 ? tagRows * 18 + 5 : 0;
  const height = style.padding * 2 + lines * style.lineHeight + meta + eyebrow + tags;
  return {
    width: style.width,
    height: Math.max(depth === 0 ? 96 : 46, height),
    lines,
    fontSize: style.fontSize,
    lineHeight: style.lineHeight,
    padding: style.padding,
    weight: style.weight,
    root: depth === 0,
  };
}

function descendantCount(doc: MindDoc, id: string, hidden: Set<string>): number {
  const node = doc.nodes[id];
  if (!node) return 0;
  let n = 0;
  for (const child of node.children) {
    if (hidden.has(child)) continue;
    n += 1 + descendantCount(doc, child, hidden);
  }
  return n;
}

function leafWeight(doc: MindDoc, id: string, hidden: Set<string>): number {
  const node = doc.nodes[id];
  if (!node || hidden.has(id)) return 0;
  const kids = node.children.filter((child) => doc.nodes[child] && !hidden.has(child));
  if (node.collapsed || kids.length === 0) return 1;
  let w = 0;
  for (const child of kids) w += leafWeight(doc, child, hidden);
  return w;
}

interface Ctx {
  doc: MindDoc;
  theme: Theme;
  nodes: Map<string, PlacedNode>;
  list: PlacedNode[];
  /** Nodes hidden directly or through an ancestor. */
  hiddenNodes: Set<string>;
  hidden: Map<string, number>;
  weights: Map<string, number>;
}

function makeContext(doc: MindDoc, theme: Theme): Ctx {
  return {
    doc,
    theme,
    nodes: new Map(),
    list: [],
    hiddenNodes: hiddenNodeIds(doc),
    hidden: new Map(),
    weights: new Map(),
  };
}

function register(
  ctx: Ctx,
  node: MindNode,
  depth: number,
  pos: Vec3,
  branch: number,
  color: string,
): PlacedNode {
  const metrics = metricsFor(node, depth);
  const collapsed = Boolean(node.collapsed) && node.children.length > 0;
  let hidden = 0;
  if (collapsed) {
    hidden = ctx.hidden.get(node.id) ?? descendantCount(ctx.doc, node.id, ctx.hiddenNodes);
    ctx.hidden.set(node.id, hidden);
  }
  const placed: PlacedNode = {
    id: node.id,
    parentId: node.parentId,
    depth,
    pos,
    metrics,
    color,
    branch,
    childCount: collapsed ? 0 : node.children.length,
    hiddenCount: hidden,
    collapsed,
    hasChildren: node.children.length > 0,
  };
  ctx.nodes.set(node.id, placed);
  ctx.list.push(placed);
  return placed;
}

function weightOf(ctx: Ctx, id: string): number {
  const cached = ctx.weights.get(id);
  if (cached !== undefined) return cached;
  const w = leafWeight(ctx.doc, id, ctx.hiddenNodes);
  ctx.weights.set(id, w);
  return w;
}

function childColor(ctx: Ctx, node: MindNode, branch: number): string {
  return node.color ?? ctx.theme.palette[branch % ctx.theme.palette.length];
}

/* ------------------------------------------------------------------ */
/* Radial layouts (cone / orbit)                                       */
/*                                                                     */
/* Cards keep a constant on-screen size, so a ring can only hold a     */
/* limited number of them. We compute how much arc every subtree needs */
/* and use that as the *maximum* spacing: at 100% the map stays        */
/* compact (some overlap is fine and expected in big maps), and the    */
/* toolbar slider grows it up to the point where every card fits.      */
/* ------------------------------------------------------------------ */

const TWO_PI = Math.PI * 2;
const EXPAND_FACTOR = 1.75;
/**
 * A node card keeps a constant on-screen size, so its footprint in world
 * units is fixed: `width * distanceFactor / viewportHeight`. With the
 * default factor this is `width / 75`, which is what the arc budget below
 * compares against.
 */
const CARD_PX_TO_WORLD = 12 / 900;

interface RadialConfig {
  baseRadius: number;
  radiusStep: number;
  yStep: number;
  inner: number;
  gap: number;
}

interface RadialNode {
  id: string;
  node: MindNode;
  depth: number;
  branch: number;
  metrics: NodeMetrics;
  children: RadialNode[];
  need: number;
}

function buildRadialTree(
  doc: MindDoc,
  id: string,
  depth: number,
  branch: number,
  hidden: Set<string>,
): RadialNode | null {
  const node = doc.nodes[id];
  if (!node || hidden.has(id)) return null;
  const kids = node.collapsed
    ? []
    : node.children.filter((c) => doc.nodes[c] && !hidden.has(c));
  return {
    id,
    node,
    depth,
    branch,
    metrics: metricsFor(node, depth),
    children: kids
      .map((child) => buildRadialTree(doc, child, depth + 1, branch, hidden))
      .filter((child): child is RadialNode => child !== null),
    need: 0,
  };
}

function layoutRadial(
  ctx: Ctx,
  config: RadialConfig,
  spread: number,
  expanded: Set<string>,
): Vec3 {
  const { doc, theme } = ctx;
  const root = doc.nodes[doc.rootId];
  register(ctx, root, 0, [0, 0, 0], 0, theme.accent);

  const rootKids = (
    root.collapsed
      ? []
      : root.children.filter((c) => doc.nodes[c] && !ctx.hiddenNodes.has(c))
  )
    .map((id, index) => buildRadialTree(doc, id, 1, index, ctx.hiddenNodes))
    .filter((kid): kid is RadialNode => kid !== null);
  if (rootKids.length === 0) return [0, 0, 0];

  const radiusAt = (depth: number) =>
    config.baseRadius + (depth - 1) * config.radiusStep;
  const gap = config.gap;

  const computeNeed = (rn: RadialNode): number => {
    // Arc the card itself needs on its ring.
    const own = (rn.metrics.width * CARD_PX_TO_WORLD + gap) / radiusAt(rn.depth);
    let childSum = 0;
    for (const child of rn.children) childSum += computeNeed(child);
    let need = own;
    if (rn.children.length > 0) {
      // The parent's own card sits in the middle of its span, so leave a
      // gap for it on the children's ring too. Without this the first
      // child can end up right under the parent in the 3D projection.
      const parentArc =
        (rn.metrics.width * CARD_PX_TO_WORLD + gap) / radiusAt(rn.depth + 1);
      need = Math.max(own, (childSum + parentArc) / config.inner);
    }
    rn.need = need;
    return need;
  };

  let totalNeed = 0;
  for (const kid of rootKids) totalNeed += computeNeed(kid);

  // Spacing at which every branch gets all the arc it asks for. This is
  // the *ceiling*: it is only reached at the far right of the slider, so
  // the map stays compact (and a bit overlapped) by default.
  const needed = Math.max(1, totalNeed / (TWO_PI * 0.96));
  const t = Math.min(1, Math.max(0, (spread - 1) / (MAX_SPREAD - 1)));
  let growth = spread <= 1 ? spread : 1 + (needed - 1) * t;
  // While a branch is being expanded, spread the whole map to its full
  // collision-free spacing. The local ring below keeps the expanded cards
  // compact, so unrelated branches simply move out of the focused view.
  if (expanded.size > 0) growth = Math.max(growth, needed);

  const place = (rn: RadialNode, angle: number, span: number) => {
    const radius = radiusAt(rn.depth) * growth;
    const pos: Vec3 = [
      Math.cos(angle) * radius,
      -rn.depth * config.yStep * growth,
      Math.sin(angle) * radius,
    ];
    register(ctx, rn.node, rn.depth, pos, rn.branch, childColor(ctx, rn.node, rn.branch));
    if (rn.children.length === 0) return;

    let childTotal = 0;
    for (const child of rn.children) childTotal += child.need;
    if (childTotal <= 0) childTotal = 1;
    const inner = span * config.inner;
    // Keep the parent's card free on the children's ring: children are
    // split in two groups around a central gap.
    const parentArc = Math.min(
      inner * 0.6,
      (rn.metrics.width * CARD_PX_TO_WORLD + gap) / (radiusAt(rn.depth + 1) * growth),
    );
    const available = Math.max(0, inner - parentArc);
    let acc = 0;
    let split = rn.children.length;
    for (let i = 0; i < rn.children.length; i++) {
      if (acc + rn.children[i].need / 2 >= childTotal / 2) {
        split = i;
        break;
      }
      acc += rn.children[i].need;
    }
    if (split === 0 && rn.children.length > 1) split = 1;
    if (split === rn.children.length && rn.children.length > 1) split = rn.children.length - 1;

    const left = rn.children.slice(0, split);
    const right = rn.children.slice(split);
    const leftNeed = left.reduce((sum, child) => sum + child.need, 0);
    const rightNeed = right.reduce((sum, child) => sum + child.need, 0);
    const leftSpace = leftNeed > 0 ? (available * leftNeed) / childTotal : 0;
    const rightSpace = available - leftSpace;

    let cursor = angle - parentArc / 2 - leftSpace;
    for (const child of left) {
      const childSpan = leftNeed > 0 ? (child.need / leftNeed) * leftSpace : 0;
      place(child, cursor + childSpan / 2, childSpan);
      cursor += childSpan;
    }
    cursor = angle + parentArc / 2;
    for (const child of right) {
      const childSpan = rightNeed > 0 ? (child.need / rightNeed) * rightSpace : 0;
      place(child, cursor + childSpan / 2, childSpan);
      cursor += childSpan;
    }
  };

  let angle = -Math.PI / 2;
  for (const kid of rootKids) {
    const span = (kid.need / totalNeed) * TWO_PI;
    place(kid, angle + span / 2, span);
    angle += span;
  }

  return [0, 0, 0];
}

function layoutCone(ctx: Ctx, spread: number, expanded: Set<string>): Vec3 {
  return layoutRadial(
    ctx,
    { baseRadius: 5.8, radiusStep: 3.1, yStep: 2.7, inner: 0.88, gap: 0.8 },
    spread,
    expanded,
  );
}

/* ------------------------------------------------------------------ */
/* Orbit — a radial mind map with levels drifting downwards in 3D.     */
/* ------------------------------------------------------------------ */

function layoutOrbit(ctx: Ctx, spread: number, expanded: Set<string>): Vec3 {
  return layoutRadial(
    ctx,
    { baseRadius: 6.2, radiusStep: 3.5, yStep: 1.7, inner: 0.9, gap: 0.8 },
    spread,
    expanded,
  );
}

/* ------------------------------------------------------------------ */
/* Cube — the central topic sits inside a cube; the main branches own  */
/* one face each (wrapping round-robin when there are more than six)   */
/* and their subtrees fan out on the face plane.                       */
/* ------------------------------------------------------------------ */

interface CubeFace {
  /** Outward normal: the face plane lies at `n * half`. */
  n: Vec3;
  /** Tangent axes giving 2D coordinates on the face. */
  u: Vec3;
  v: Vec3;
}

// Front, right and top come first so the default camera orientation shows
// the most "important" branches on the visible faces.
const CUBE_FACES: CubeFace[] = [
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, // front
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, // right
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, // top
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] }, // left
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }, // bottom
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] }, // back
];

const CUBE_MIN_HALF = 9;
const CUBE_PANEL_MARGIN = 1.6;
/** Breathing room between two branch blocks that share the same face. */
const CUBE_BLOCK_GAP = 2.4;
const CUBE_SUNBURST_GAP = 0.9;
const CUBE_SUNBURST_INNER = 0.9;
/** Extra breathing room used when a cube branch is expanded from the Inspector. */
const CUBE_EXPAND_GAP = 2.8;
/** Expansions on the central topic push the six faces outwards. */
const CUBE_ROOT_EXPAND = 1.25;

interface FaceBranchLayout {
  branch: RadialNode;
  points: Array<{ rn: RadialNode; u: number; v: number }>;
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
}

/** Footprint of a whole card, used so neighbours never overlap. */
function cardFootprint(node: RadialNode): number {
  return (Math.max(node.metrics.width, node.metrics.height) * CARD_PX_TO_WORLD) / 2;
}

/** Translate a face-local subtree rigidly by (du, dv). */
function translateFaceSubtree(
  points: Map<string, FaceBranchLayout['points'][number]>,
  rn: RadialNode,
  du: number,
  dv: number,
) {
  const point = points.get(rn.id);
  if (!point) return;
  point.u += du;
  point.v += dv;
  for (const child of rn.children) translateFaceSubtree(points, child, du, dv);
}

/**
 * Inspector "Espandi" on a cube face: fan a node's direct children around it
 * on the face plane, moving their subtrees rigidly so the sunburst structure
 * stays intact while the branch gets room to breathe.
 */
function expandFaceBranch(
  branch: RadialNode,
  points: FaceBranchLayout['points'],
  expanded: Set<string>,
) {
  if (expanded.size === 0) return;
  const byId = new Map(points.map((point) => [point.rn.id, point]));

  const expand = (rn: RadialNode) => {
    const parent = byId.get(rn.id);
    if (!parent) return;
    const children = rn.children.filter((child) => byId.has(child.id));
    if (expanded.has(rn.id) && children.length > 0) {
      const n = children.length;
      const outward =
        Math.hypot(parent.u, parent.v) < 0.001 ? 0 : Math.atan2(parent.v, parent.u);
      const span =
        n === 1 ? TWO_PI : Math.min(TWO_PI, Math.PI * (0.9 + 0.22 * Math.max(0, n - 2)));
      const step = n === 1 ? TWO_PI : Math.min(TWO_PI / n, span / (n - 1));
      const start = n === 1 ? outward : outward - (step * (n - 1)) / 2;
      const cardW = Math.max(...children.map((child) => child.metrics.width)) * CARD_PX_TO_WORLD;
      const parentW = rn.metrics.width * CARD_PX_TO_WORLD;
      const minRadius = (parentW + cardW) / 2 + CUBE_EXPAND_GAP;
      const radius = Math.max(minRadius, (cardW + CUBE_EXPAND_GAP) / step);
      children.forEach((child, index) => {
        const point = byId.get(child.id)!;
        const angle = start + index * step;
        translateFaceSubtree(
          byId,
          child,
          parent.u + Math.cos(angle) * radius - point.u,
          parent.v + Math.sin(angle) * radius - point.v,
        );
      });
      children.forEach(expand);
      return;
    }
    for (const child of rn.children) expand(child);
  };

  expand(branch);
}

/**
 * 2D sunburst on the face plane: the branch card stays at the origin while
 * descendants land on concentric rings. Each subtree gets an angular sector
 * proportional to the arc its cards actually need, so the face stays tidy
 * no matter how deep or wide the branch is.
 */
function sunburstLayout(
  branch: RadialNode,
  spread: number,
  expanded: Set<string>,
): FaceBranchLayout {
  const ringAt = (depth: number) =>
    Math.max(3.9, (4.8 + (depth - 2) * 3.1) * spread);
  const points: FaceBranchLayout['points'] = [{ rn: branch, u: 0, v: 0 }];
  const needs = new Map<string, number>();

  const ownArc = (node: RadialNode) =>
    (Math.max(node.metrics.width, node.metrics.height) * CARD_PX_TO_WORLD +
      CUBE_SUNBURST_GAP) /
    Math.max(1, ringAt(node.depth));

  const needOf = (node: RadialNode): number => {
    const cached = needs.get(node.id);
    if (cached !== undefined) return cached;
    let childSum = 0;
    for (const child of node.children) childSum += needOf(child);
    const self = ownArc(node);
    const need = node.children.length
      ? Math.max(self, (childSum + self) / CUBE_SUNBURST_INNER)
      : self;
    needs.set(node.id, need);
    return need;
  };

  const placeChildren = (node: RadialNode, angle: number, span: number) => {
    if (node.children.length === 0) return;
    let total = 0;
    for (const child of node.children) total += needOf(child);
    if (total <= 0) total = 1;

    let cursor = angle - span / 2;
    for (const child of node.children) {
      const childSpan = (needOf(child) / total) * span;
      const childAngle = cursor + childSpan / 2;
      const radius = ringAt(child.depth);
      points.push({
        rn: child,
        u: Math.cos(childAngle) * radius,
        v: Math.sin(childAngle) * radius,
      });
      placeChildren(child, childAngle, childSpan * CUBE_SUNBURST_INNER);
      cursor += childSpan;
    }
  };

  if (branch.children.length > 0) {
    // Rotate the fan so the first child points straight up on the face.
    let total = 0;
    for (const child of branch.children) total += needOf(child);
    const firstSpan = (needOf(branch.children[0]) / Math.max(1, total)) * TWO_PI;
    placeChildren(branch, Math.PI / 2 - firstSpan / 2, TWO_PI);
  }

  expandFaceBranch(branch, points, expanded);

  let minU = 0;
  let maxU = 0;
  let minV = 0;
  let maxV = 0;
  for (const point of points) {
    const pad = cardFootprint(point.rn);
    minU = Math.min(minU, point.u - pad);
    maxU = Math.max(maxU, point.u + pad);
    minV = Math.min(minV, point.v - pad);
    maxV = Math.max(maxV, point.v + pad);
  }

  return { branch, points, minU, maxU, minV, maxV };
}

function layoutCube(ctx: Ctx, spread: number, expanded: Set<string>): number {
  const { doc, theme } = ctx;
  const root = doc.nodes[doc.rootId];
  register(ctx, root, 0, [0, 0, 0], 0, theme.accent);

  const rootKids = (
    root.collapsed
      ? []
      : root.children.filter((c) => doc.nodes[c] && !ctx.hiddenNodes.has(c))
  )
    .map((id, index) => buildRadialTree(doc, id, 1, index, ctx.hiddenNodes))
    .filter((kid): kid is RadialNode => kid !== null);

  if (rootKids.length === 0) return CUBE_MIN_HALF + CUBE_PANEL_MARGIN;

  const groups: RadialNode[][] = CUBE_FACES.map(() => []);
  rootKids.forEach((kid, index) => groups[index % CUBE_FACES.length].push(kid));

  const faceBlocks = groups.map((group) =>
    group.map((branch) => sunburstLayout(branch, spread, expanded)),
  );

  interface Placement {
    layout: FaceBranchLayout;
    du: number;
    dv: number;
  }

  // Several branches on one face (more than six main topics) share the face
  // as a grid of cells, each one centred on its block.
  const placements: Placement[][] = faceBlocks.map((blocks) => {
    const count = blocks.length;
    if (count === 0) return [];
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    let cellW = 0;
    let cellH = 0;
    for (const block of blocks) {
      cellW = Math.max(cellW, block.maxU - block.minU);
      cellH = Math.max(cellH, block.maxV - block.minV);
    }
    cellW += CUBE_BLOCK_GAP;
    cellH += CUBE_BLOCK_GAP;
    return blocks.map((block, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const itemsInRow = Math.min(cols, count - row * cols);
      const rowShift = (cols - itemsInRow) / 2;
      const cx = (col + rowShift - (cols - 1) / 2) * cellW;
      const cy = (row - (rows - 1) / 2) * cellH;
      return {
        layout: block,
        du: cx - (block.minU + block.maxU) / 2,
        dv: cy - (block.minV + block.maxV) / 2,
      };
    });
  });

  // The cube half-side fits the widest face panel so every block stays on
  // its face square.
  let half = CUBE_MIN_HALF;
  placements.forEach((facePlacements) => {
    for (const placement of facePlacements) {
      const { layout } = placement;
      half = Math.max(
        half,
        Math.abs(layout.minU + placement.du),
        Math.abs(layout.maxU + placement.du),
        Math.abs(layout.minV + placement.dv),
        Math.abs(layout.maxV + placement.dv),
      );
    }
  });
  half += CUBE_PANEL_MARGIN;
  if (expanded.has(doc.rootId)) half *= CUBE_ROOT_EXPAND;

  placements.forEach((facePlacements, faceIndex) => {
    const face = CUBE_FACES[faceIndex];
    for (const placement of facePlacements) {
      for (const point of placement.layout.points) {
        const u = point.u + placement.du;
        const v = point.v + placement.dv;
        const pos: Vec3 = [
          face.n[0] * half + face.u[0] * u + face.v[0] * v,
          face.n[1] * half + face.u[1] * u + face.v[1] * v,
          face.n[2] * half + face.u[2] * u + face.v[2] * v,
        ];
        register(
          ctx,
          point.rn.node,
          point.rn.depth,
          pos,
          point.rn.branch,
          childColor(ctx, point.rn.node, point.rn.branch),
        );
      }
    }
  });

  return half;
}

/* ------------------------------------------------------------------ */
/* Tree — classic left/right tidy tree, staggered on the Z axis.      */
/* ------------------------------------------------------------------ */

function layoutTree(ctx: Ctx, spread: number, expanded: Set<string>): Vec3 {
  const { doc, theme } = ctx;
  const root = doc.nodes[doc.rootId];
  const rootPlaced = register(ctx, root, 0, [0, 0, 0], 0, theme.accent);

  const kids = root.children.filter(
    (c) => doc.nodes[c] && !ctx.hiddenNodes.has(c),
  );
  const branches = kids.map((id, i) => ({ id, index: i, weight: weightOf(ctx, id) }));
  const sides: Array<Array<{ id: string; index: number; weight: number }>> = [[], []];
  let rightLoad = 0;
  let leftLoad = 0;
  for (const b of branches) {
    if (rightLoad <= leftLoad) {
      sides[0].push(b);
      rightLoad += b.weight;
    } else {
      sides[1].push(b);
      leftLoad += b.weight;
    }
  }

  const slot = 2.65 * spread;
  const xStep = 6.5 * spread;

  sides.forEach((sideBranches, sideIndex) => {
    const sign = sideIndex === 0 ? 1 : -1;
    const leafTotal = sideBranches.reduce((sum, b) => sum + b.weight, 0);
    let cursor = ((leafTotal - 1) * slot) / 2;
    const zMid = (sideBranches.length - 1) / 2;

    const place = (id: string, depth: number, branch: number, z: number, step: number): number => {
      const node = doc.nodes[id];
      if (!node || ctx.hiddenNodes.has(id)) return 0;
      const x = sign * depth * xStep;
      const placed = register(ctx, node, depth, [x, 0, z], branch, childColor(ctx, node, branch));
      if (node.collapsed) {
        const y = cursor;
        cursor -= step;
        placed.pos[1] = y;
        return y;
      }
      const visibleKids = node.children.filter(
        (c) => doc.nodes[c] && !ctx.hiddenNodes.has(c),
      );
      if (visibleKids.length === 0) {
        const y = cursor;
        cursor -= step;
        placed.pos[1] = y;
        return y;
      }
      const childStep = expanded.has(id) ? step * EXPAND_FACTOR : step;
      const ys: number[] = [];
      for (const kid of visibleKids) {
        ys.push(place(kid, depth + 1, branch, z, childStep));
      }
      const y = (ys[0] + ys[ys.length - 1]) / 2;
      placed.pos[1] = y;
      return y;
    };

    sideBranches.forEach((b, i) => {
      place(b.id, 1, b.index, (i - zMid) * 1.55 * spread, slot);
    });
  });

  rootPlaced.pos[1] = 0;
  return [0, 0, 0];
}

/* ------------------------------------------------------------------ */
/* Local expansion                                                     */
/*                                                                     */
/* Expanding a node re-arranges its direct children on a private ring   */
/* around it. The ring radius is derived from the real card width and   */
/* the angular step, so the cards never overlap each other no matter    */
/* the zoom of the camera (their world footprint is constant). Child    */
/* subtrees are translated as a whole, preserving their inner layout.   */
/* ------------------------------------------------------------------ */

const EXPAND_GAP = 1.4;

function translateSubtree(ctx: Ctx, id: string, dx: number, dy: number, dz: number) {
  const placed = ctx.nodes.get(id);
  if (!placed) return;
  placed.pos = [placed.pos[0] + dx, placed.pos[1] + dy, placed.pos[2] + dz];
  for (const child of ctx.doc.nodes[id]?.children ?? []) {
    if (ctx.hiddenNodes.has(child)) continue;
    translateSubtree(ctx, child, dx, dy, dz);
  }
}

function expandRadialBranch(ctx: Ctx, parent: PlacedNode) {
  const node = ctx.doc.nodes[parent.id];
  if (!node || parent.collapsed) return;
  const children = node.children
    .filter((child) => ctx.nodes.has(child) && !ctx.hiddenNodes.has(child))
    .map((child) => ctx.nodes.get(child)!)
    .filter(Boolean);
  if (children.length === 0) return;

  const n = children.length;
  const root = ctx.nodes.get(ctx.doc.rootId);
  const isRoot = parent.id === ctx.doc.rootId;
  const rootPos = root?.pos ?? [0, 0, 0];
  const dx = parent.pos[0] - rootPos[0];
  const dz = parent.pos[2] - rootPos[2];
  const outward = Math.hypot(dx, dz) < 0.001 ? 0 : Math.atan2(dz, dx);

  // A non-root branch opens away from the centre; the gap between the
  // first and last child stays on the inner side, so no child sits on top
  // of the parent or the root.
  const span = isRoot
    ? TWO_PI
    : Math.min(TWO_PI, Math.PI * (0.9 + 0.22 * Math.max(0, n - 2)));
  const step = n === 1 ? TWO_PI : Math.min(TWO_PI / n, span / (n - 1));
  const start = isRoot
    ? -Math.PI / 2
    : n === 1
      ? outward
      : outward - (step * (n - 1)) / 2;

  const cardW =
    Math.max(...children.map((child) => child.metrics.width)) * CARD_PX_TO_WORLD;
  const parentW = parent.metrics.width * CARD_PX_TO_WORLD;
  const minRadius = (parentW + cardW) / 2 + EXPAND_GAP;
  const radius = Math.max(minRadius, (cardW + EXPAND_GAP) / step);
  const childY = parent.pos[1] - 2.2;

  children.forEach((child, index) => {
    const angle = start + index * step;
    const targetX = parent.pos[0] + Math.cos(angle) * radius;
    const targetZ = parent.pos[2] + Math.sin(angle) * radius;
    translateSubtree(
      ctx,
      child.id,
      targetX - child.pos[0],
      childY - child.pos[1],
      targetZ - child.pos[2],
    );
  });
}

function applyExpandedBranches(ctx: Ctx, expanded: Set<string>) {
  if (expanded.size === 0 || ctx.doc.layout === 'tree') return;
  const parents = [...expanded]
    .map((id) => ctx.nodes.get(id))
    .filter((placed): placed is PlacedNode => Boolean(placed))
    .sort((a, b) => a.depth - b.depth);
  for (const parent of parents) {
    if (ctx.hiddenNodes.has(parent.id)) continue;
    expandRadialBranch(ctx, parent);
  }
}

/* ------------------------------------------------------------------ */
/* Flat — a classic two-sided mind map drawn on a single 2D plane.     */
/*                                                                     */
/* Unlike the spatial views, coordinates here are CSS pixels: the      */
/* FlatScene just pans and scales the whole plane, so 1 unit = 1 px.   */
/* ------------------------------------------------------------------ */

const FLAT_H_GAP = 54;
const FLAT_V_GAP = 14;
const FLAT_EXPAND_FACTOR = 1.6;

function layoutFlat(ctx: Ctx, spread: number, expanded: Set<string>): Vec3 {
  const { doc, theme } = ctx;
  const rootNode = doc.nodes[doc.rootId];
  register(ctx, rootNode, 0, [0, 0, 0], 0, theme.accent);

  const rootKids = (
    rootNode.collapsed
      ? []
      : rootNode.children.filter((c) => doc.nodes[c] && !ctx.hiddenNodes.has(c))
  )
    .map((id, index) => buildRadialTree(doc, id, 1, index, ctx.hiddenNodes))
    .filter((kid): kid is RadialNode => kid !== null);

  if (rootKids.length === 0) return [0, 0, 0];

  const hGap = FLAT_H_GAP * spread;
  const vGap = FLAT_V_GAP * spread;
  const rootWidth = metricsFor(rootNode, 0).width;

  // Pick the contiguous split whose two halves carry a similar leaf weight,
  // so the map reads as a balanced left/right tree.
  const weights = rootKids.map((kid) => Math.max(1, weightOf(ctx, kid.id)));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let split = 0;
  let acc = 0;
  let bestDiff = Infinity;
  for (let i = 0; i <= rootKids.length; i += 1) {
    const diff = Math.abs(acc * 2 - totalWeight);
    if (diff < bestDiff) {
      bestDiff = diff;
      split = i;
    }
    acc += weights[i] ?? 0;
  }
  if (split === 0 && rootKids.length > 1) split = 1;
  if (split === rootKids.length && rootKids.length > 1) split = rootKids.length - 1;

  // Fixed columns per depth keep the cards aligned like a tidy mind map.
  const columns = (side: RadialNode[]): number[] => {
    const widths: number[] = [rootWidth];
    const walk = (rn: RadialNode) => {
      widths[rn.depth] = Math.max(widths[rn.depth] ?? 0, rn.metrics.width);
      rn.children.forEach(walk);
    };
    side.forEach(walk);
    return widths;
  };
  const columnX = (widths: number[]): number[] => {
    const xs = [0];
    for (let depth = 1; depth < widths.length; depth += 1) {
      xs[depth] = xs[depth - 1] + widths[depth - 1] / 2 + hGap + widths[depth] / 2;
    }
    return xs;
  };

  // Subtree heights drive vertical packing so sibling cards never overlap.
  const heights = new Map<string, number>();
  const measure = (rn: RadialNode): number => {
    const gap = vGap * (expanded.has(rn.id) ? FLAT_EXPAND_FACTOR : 1);
    let childrenHeight = 0;
    rn.children.forEach((child, index) => {
      childrenHeight += measure(child) + (index > 0 ? gap : 0);
    });
    const height = Math.max(rn.metrics.height, childrenHeight);
    heights.set(rn.id, height);
    return height;
  };

  const placeBranch = (
    rn: RadialNode,
    direction: 1 | -1,
    xs: number[],
    top: number,
  ): number => {
    const slot = heights.get(rn.id) ?? rn.metrics.height;
    const gap = vGap * (expanded.has(rn.id) ? FLAT_EXPAND_FACTOR : 1);
    let childrenHeight = 0;
    rn.children.forEach((child, index) => {
      childrenHeight += (heights.get(child.id) ?? child.metrics.height) + (index > 0 ? gap : 0);
    });

    let y = top + slot / 2;
    if (rn.children.length > 0) {
      let cursor = top + (slot - childrenHeight) / 2;
      let first = 0;
      rn.children.forEach((child, index) => {
        const childY = placeBranch(child, direction, xs, cursor);
        if (index === 0) first = childY;
        cursor += (heights.get(child.id) ?? child.metrics.height) + gap;
        y = (first + childY) / 2;
      });
    }

    register(
      ctx,
      rn.node,
      rn.depth,
      [xs[rn.depth] * direction, y, 0],
      rn.branch,
      childColor(ctx, rn.node, rn.branch),
    );
    return y;
  };

  const placeSide = (kids: RadialNode[], direction: 1 | -1) => {
    if (kids.length === 0) return;
    kids.forEach(measure);
    const xs = columnX(columns(kids));
    let total = 0;
    kids.forEach((kid, index) => {
      total += (heights.get(kid.id) ?? kid.metrics.height) + (index > 0 ? vGap : 0);
    });
    let cursor = -total / 2;
    kids.forEach((kid) => {
      placeBranch(kid, direction, xs, cursor);
      cursor += (heights.get(kid.id) ?? kid.metrics.height) + vGap;
    });
  };

  placeSide(rootKids.slice(0, split), 1);
  placeSide(rootKids.slice(split), -1);

  return [0, 0, 0];
}

/* ------------------------------------------------------------------ */

export function computeLayout(
  doc: MindDoc,
  theme: Theme,
  options: LayoutOptions = {},
): LayoutResult {
  const ctx = makeContext(doc, theme);
  const layout = doc.layout;
  const spread = Math.min(MAX_SPREAD, Math.max(MIN_SPREAD, options.spread ?? 1));
  // Ignore stale expansion requests (hidden, collapsed, empty or unreachable
  // branches), so an old id can never force the full spacing on its own.
  const expanded = new Set(
    (options.expanded ?? []).filter((id) => {
      const node = doc.nodes[id];
      if (!node || node.collapsed || !node.children.length) return false;
      if (ctx.hiddenNodes.has(id)) return false;
      if (
        !node.children.some(
          (child) => doc.nodes[child] && !ctx.hiddenNodes.has(child),
        )
      ) {
        return false;
      }
      let cursor = node.parentId;
      while (cursor) {
        const ancestor = doc.nodes[cursor];
        if (!ancestor || ancestor.collapsed || ctx.hiddenNodes.has(cursor)) return false;
        cursor = ancestor.parentId;
      }
      return true;
    }),
  );
  let cubeHalf: number | undefined;
  if (layout === 'tree') layoutTree(ctx, spread, expanded);
  else if (layout === 'cube') cubeHalf = layoutCube(ctx, spread, expanded);
  else if (layout === 'flat') layoutFlat(ctx, spread, expanded);
  else {
    if (layout === 'orbit') layoutOrbit(ctx, spread, expanded);
    else layoutCone(ctx, spread, expanded);
    applyExpandedBranches(ctx, expanded);
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let maxDepth = 0;
  for (const n of ctx.list) {
    minX = Math.min(minX, n.pos[0]);
    minY = Math.min(minY, n.pos[1]);
    minZ = Math.min(minZ, n.pos[2]);
    maxX = Math.max(maxX, n.pos[0]);
    maxY = Math.max(maxY, n.pos[1]);
    maxZ = Math.max(maxZ, n.pos[2]);
    maxDepth = Math.max(maxDepth, n.depth);
  }
  if (!Number.isFinite(minX)) {
    minX = minY = minZ = maxX = maxY = maxZ = 0;
  }

  const center: Vec3 = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];
  let radius = 0;
  for (const n of ctx.list) {
    radius = Math.max(
      radius,
      Math.hypot(n.pos[0] - center[0], n.pos[1] - center[1], n.pos[2] - center[2]),
    );
  }
  radius = Math.max(radius + 4, 8);

  return {
    nodes: ctx.nodes,
    list: ctx.list,
    maxDepth,
    radius,
    cubeHalf,
    bounds: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      center,
    },
  };
}

export function ancestorIds(doc: MindDoc, id: string | null): Set<string> {
  const set = new Set<string>();
  let current = id;
  while (current) {
    set.add(current);
    current = doc.nodes[current]?.parentId ?? null;
  }
  return set;
}

export function pathEdges(doc: MindDoc, id: string | null): Set<string> {
  const set = new Set<string>();
  let current = id;
  while (current) {
    const node = doc.nodes[current];
    if (node?.parentId) set.add(`${node.parentId}>${current}`);
    current = node?.parentId ?? null;
  }
  return set;
}
