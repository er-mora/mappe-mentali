import { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { LayoutMode, MindDoc } from '../types';
import type { LayoutResult, Vec3 } from '../lib/layout';
import { getTheme } from '../lib/themes';
import { tagColor } from '../lib/tags';

interface Edge {
  key: string;
  from: Vec3;
  to: Vec3;
  color: string;
  parentColor: string;
}

function sampleCurve(from: Vec3, to: Vec3, mode: LayoutMode): THREE.Vector3[] {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const c1 = a.clone();
  const c2 = b.clone();

  if (mode === 'cone') {
    c1.y -= Math.min(2.6, Math.max(1.1, Math.abs(b.y - a.y) * 0.55));
    c2.y += 1.5;
  } else if (mode === 'tree') {
    const dx = (b.x - a.x) * 0.52;
    c1.x += dx;
    c2.x -= dx;
  } else if (mode === 'cube') {
    // Bow the link away from the cube centre so every face keeps its own
    // slightly domed mesh instead of a flat tangle of lines.
    const mid = a.clone().lerp(b, 0.5);
    const out = mid.clone();
    if (out.lengthSq() > 0.0001) out.normalize();
    else out.set(0, 0.3, 0);
    mid.addScaledVector(out, Math.min(1.6, a.distanceTo(b) * 0.08));
    c1.lerp(mid, 0.4);
    c2.lerp(mid, 0.4);
  } else {
    const mid = a.clone().lerp(b, 0.5);
    c1.lerp(mid, 0.45);
    c2.lerp(mid, 0.45);
    c1.y += 0.35;
    c2.y += 0.35;
  }

  return new THREE.CubicBezierCurve3(a, c1, c2, b).getPoints(22);
}

// Build edges connecting nodes that share tags
interface TagEdge {
  key: string;
  fromId: string;
  toId: string;
  tag: string;
  from: Vec3;
  to: Vec3;
  color: string;
}

function tagEdges(doc: MindDoc, layout: LayoutResult): TagEdge[] {
  const edges: TagEdge[] = [];
  const tagToNodes = new Map<string, string[]>();
  const theme = getTheme(doc.themeId);

  // Group nodes by tag
  for (const [id, node] of Object.entries(doc.nodes)) {
    for (const tag of node.tags) {
      if (!tagToNodes.has(tag)) tagToNodes.set(tag, []);
      tagToNodes.get(tag)!.push(id);
    }
  }

  // Create edges between nodes sharing each tag
  for (const [tag, nodeIds] of tagToNodes) {
    if (nodeIds.length < 2) continue;
    // Create edges between consecutive nodes
    for (let i = 0; i < nodeIds.length - 1; i++) {
      const fromId = nodeIds[i];
      const toId = nodeIds[i + 1];
      const fromPlaced = layout.nodes.get(fromId);
      const toPlaced = layout.nodes.get(toId);
      if (!fromPlaced || !toPlaced) continue;

      edges.push({
        key: `${fromId}>${toId}_tag-${tag}`,
        fromId,
        toId,
        tag,
        from: fromPlaced.pos,
        to: toPlaced.pos,
        color: tagColor(doc, theme, tag),
      });
    }
  }

  return edges;
}

function gradient(from: string, to: string, count: number): THREE.Color[] {
  const a = new THREE.Color(from);
  const b = new THREE.Color(to);
  const out: THREE.Color[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(a.clone().lerp(b, i / (count - 1)));
  }
  return out;
}

interface EdgesProps {
  doc: MindDoc;
  layout: LayoutResult;
  activeEdges: Set<string>;
  hoverId: string | null;
  dim: boolean;
  tagFilter: string[];
  filterFocusId: string | null;
}

export function Edges({
  doc,
  layout,
  activeEdges,
  hoverId,
  dim,
  tagFilter,
  filterFocusId,
}: EdgesProps) {
  const edges = useMemo<Edge[]>(() => {
    const out: Edge[] = [];
    for (const node of layout.list) {
      if (!node.parentId) continue;
      const parent = layout.nodes.get(node.parentId);
      if (!parent) continue;
      out.push({
        key: `${parent.id}>${node.id}`,
        from: parent.pos,
        to: node.pos,
        color: node.color,
        parentColor: parent.color,
      });
    }
    return out;
  }, [layout]);

  const tagConnEdges = useMemo(() => {
    const filtered: Array<{ key: string; from: Vec3; to: Vec3; color: string; points: THREE.Vector3[] }> = [];
    for (const edge of tagEdges(doc, layout)) {
      // With a filter active only show edges for the selected tags.
      if (tagFilter.length && !tagFilter.includes(edge.tag)) continue;
      filtered.push({ ...edge, points: sampleCurve(edge.from, edge.to, doc.layout) });
    }
    return filtered;
  }, [doc, layout, tagFilter]);

  const geometries = useMemo(
    () =>
      edges.map((edge) => {
        const points = sampleCurve(edge.from, edge.to, doc.layout);
        return {
          ...edge,
          points,
          colors: gradient(edge.parentColor, edge.color, points.length),
        };
      }),
    [edges, doc.layout],
  );

  // Edges that connect the focused filtered node to its revealed context.
  const focusEdges = useMemo(() => {
    const set = new Set<string>();
    if (!filterFocusId) return set;
    const node = doc.nodes[filterFocusId];
    if (!node || !node.tags.some((tag) => tagFilter.includes(tag))) return set;
    if (node.parentId) set.add(`${node.parentId}>${filterFocusId}`);
    for (const child of node.children) set.add(`${filterFocusId}>${child}`);
    return set;
  }, [doc.nodes, filterFocusId, tagFilter]);

  return (
    <group>
      {geometries.map((edge) => {
        const connected =
          hoverId !== null &&
          (edge.key.startsWith(`${hoverId}>`) || edge.key.endsWith(`>${hoverId}`));
        const active = activeEdges.has(edge.key) || connected || focusEdges.has(edge.key);
        return (
          <group key={edge.key}>
            {active && (
              <Line
                points={edge.points}
                color={edge.color}
                lineWidth={7}
                transparent
                opacity={dim ? 0.04 : 0.13}
                depthWrite={false}
              />
            )}
            <Line
              points={edge.points}
              color={edge.color}
              lineWidth={active ? 2.3 : 1.15}
              transparent
              opacity={dim ? 0.12 : active ? 0.95 : 0.5}
              depthWrite={false}
            />
          </group>
        );
      })}
      {/* Tag-connecting edges between nodes sharing tags */}
      {tagConnEdges.map((edge) => {
        const active = activeEdges.has(edge.key);
        return (
          <group key={edge.key}>
            {active && (
              <Line
                points={edge.points}
                color={edge.color}
                lineWidth={5}
                transparent
                opacity={0.8}
                depthWrite={false}
              />
            )}
            <Line
              points={edge.points}
              color={edge.color}
              lineWidth={2.5}
              transparent
              opacity={0.4}
              depthWrite={false}
            />
          </group>
        );
      })}
    </group>
  );
}
