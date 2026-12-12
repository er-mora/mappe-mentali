import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { useMind } from '../store';
import type { LayoutResult } from '../lib/layout';
import { pathEdges } from '../lib/layout';
import { filterView } from '../lib/filter';
import { hiddenNodeIds } from '../lib/visibility';
import { getTheme } from '../lib/themes';
import { tagColor } from '../lib/tags';
import { NodeCard } from './NodeCard';

interface Padding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface View {
  x: number;
  y: number;
  scale: number;
}

const MIN_SCALE = 0.06;
const MAX_SCALE = 2.6;

interface ContentBounds {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

/** Bounds of every card on the plane, in layout pixels. */
function contentBounds(layout: LayoutResult): ContentBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of layout.list) {
    minX = Math.min(minX, node.pos[0] - node.metrics.width / 2);
    maxX = Math.max(maxX, node.pos[0] + node.metrics.width / 2);
    minY = Math.min(minY, node.pos[1] - node.metrics.height / 2);
    maxY = Math.max(maxY, node.pos[1] + node.metrics.height / 2);
  }
  if (!Number.isFinite(minX)) {
    return { minX: -20, minY: -20, width: 40, height: 40 };
  }
  const pad = 48;
  return {
    minX: minX - pad,
    minY: minY - pad,
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
  };
}

function fitView(
  layout: LayoutResult,
  width: number,
  height: number,
  padding: Padding,
): View {
  const bounds = contentBounds(layout);
  const availW = Math.max(80, width - padding.left - padding.right);
  const availH = Math.max(80, height - padding.top - padding.bottom);
  const scale = Math.max(
    MIN_SCALE,
    Math.min(availW / bounds.width, availH / bounds.height, 1.1),
  );
  return {
    scale,
    x: padding.left + (availW - bounds.width * scale) / 2 - bounds.minX * scale,
    y: padding.top + (availH - bounds.height * scale) / 2 - bounds.minY * scale,
  };
}

interface FlatEdge {
  key: string;
  parentId: string;
  childId: string;
  color: string;
  d: string;
}

interface FlatTagEdge {
  key: string;
  tag: string;
  fromId: string;
  toId: string;
  color: string;
  d: string;
}

/**
 * The 2D view: a classic left/right mind map on a single plane.
 * Cards are the same DOM component used by the 3D views, so editing,
 * tags, notes and drag-to-reparent keep working; edges are SVG paths.
 */
export function FlatScene({ layout }: { layout: LayoutResult }) {
  const doc = useMind((s) => s.doc);
  const ui = useMind((s) => s.ui);
  const selectedId = useMind((s) => s.selectedId);
  const hoverId = useMind((s) => s.hoverId);
  const focus = useMind((s) => s.focus);
  const fitToken = useMind((s) => s.fitToken);

  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View>({ x: 0, y: 0, scale: 1 });
  const layoutRef = useRef(layout);
  const [view, setViewState] = useState<View>({ x: 0, y: 0, scale: 1 });
  const [smooth, setSmooth] = useState(true);
  const [panning, setPanning] = useState(false);
  const panRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const setView = useCallback((next: View) => {
    viewRef.current = next;
    setViewState(next);
  }, []);

  const updateView = useCallback(
    (updater: (prev: View) => View) => {
      const next = updater(viewRef.current);
      viewRef.current = next;
      setViewState(next);
    },
    [],
  );

  const padding = useMemo<Padding>(
    () => ({
      left: 16 + (!ui.presentation && ui.outlineOpen ? ui.outlineWidth : 0) + 24,
      right: 16 + (!ui.presentation && ui.inspectorOpen ? 320 : 0) + 24,
      top: ui.presentation ? 48 : 96,
      bottom: ui.presentation ? 56 : 104,
    }),
    [ui.outlineOpen, ui.outlineWidth, ui.inspectorOpen, ui.presentation],
  );
  const paddingRef = useRef(padding);

  // Keep the latest layout/padding available to event handlers and effects
  // without turning them into extra dependencies.
  useLayoutEffect(() => {
    layoutRef.current = layout;
    paddingRef.current = padding;
  });

  const fit = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    setSmooth(true);
    setView(fitView(layoutRef.current, el.clientWidth, el.clientHeight, paddingRef.current));
  }, [setView]);

  // Initial framing and the toolbar's "Adatta alla vista".
  useLayoutEffect(() => {
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitToken]);

  // Keep the map framed when the window changes size.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setSmooth(true);
      setView(fitView(layoutRef.current, el.clientWidth, el.clientHeight, paddingRef.current));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [setView]);

  // Zoom around the pointer with a native listener so preventDefault works.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      setSmooth(false);
      updateView((prev) => {
        const scale = Math.min(
          MAX_SCALE,
          Math.max(MIN_SCALE, prev.scale * Math.exp(-delta * 0.0016)),
        );
        const ratio = scale / prev.scale;
        return {
          scale,
          x: px - (px - prev.x) * ratio,
          y: py - (py - prev.y) * ratio,
        };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [updateView]);

  // Center the requested node, like the Inspector's Focus button does in 3D.
  useEffect(() => {
    if (!focus) return;
    const el = wrapRef.current;
    if (!el) return;
    const node = layoutRef.current.nodes.get(focus.id);
    if (!node) return;
    const pad = paddingRef.current;
    const cx = pad.left + (el.clientWidth - pad.left - pad.right) / 2;
    const cy = pad.top + (el.clientHeight - pad.top - pad.bottom) / 2;
    setSmooth(true);
    updateView((prev) => {
      const scale = focus.keepZoom
        ? prev.scale
        : Math.max(0.55, Math.min(prev.scale, 1.15));
      return { scale, x: cx - node.pos[0] * scale, y: cy - node.pos[1] * scale };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.token]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-node-id]')) return;
    event.preventDefault();
    setSmooth(false);
    setPanning(true);
    panRef.current = {
      x: event.clientX,
      y: event.clientY,
      vx: viewRef.current.x,
      vy: viewRef.current.y,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panRef.current;
    if (!pan) return;
    updateView((prev) => ({
      ...prev,
      x: pan.vx + event.clientX - pan.x,
      y: pan.vy + event.clientY - pan.y,
    }));
  };

  const endPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!panRef.current) return;
    panRef.current = null;
    setPanning(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* the pointer may already have been released */
    }
  };

  const query = ui.search.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return null;
    const hidden = hiddenNodeIds(doc);
    const set = new Set<string>();
    for (const [id, node] of Object.entries(doc.nodes)) {
      if (hidden.has(id)) continue;
      if (
        node.title.toLowerCase().includes(query) ||
        (node.note ?? '').toLowerCase().includes(query)
      ) {
        set.add(id);
      }
    }
    return set;
  }, [query, doc]);

  const graph = useMemo(
    () => filterView(doc, ui.tagFilter, ui.filterFocusId),
    [doc, ui.tagFilter, ui.filterFocusId],
  );

  const activeEdges = useMemo(() => pathEdges(doc, selectedId), [doc, selectedId]);

  const edges = useMemo<FlatEdge[]>(() => {
    const out: FlatEdge[] = [];
    for (const node of layout.list) {
      if (!node.parentId) continue;
      const parent = layout.nodes.get(node.parentId);
      if (!parent) continue;
      const dir = node.pos[0] >= parent.pos[0] ? 1 : -1;
      const x1 = parent.pos[0] + (dir * parent.metrics.width) / 2;
      const x2 = node.pos[0] - (dir * node.metrics.width) / 2;
      const y1 = parent.pos[1];
      const y2 = node.pos[1];
      const dx = Math.max(18, Math.abs(x2 - x1) * 0.45);
      out.push({
        key: `${parent.id}>${node.id}`,
        parentId: parent.id,
        childId: node.id,
        color: node.color,
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dir * dx).toFixed(1)} ${y1.toFixed(
          1,
        )}, ${(x2 - dir * dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      });
    }
    return out;
  }, [layout]);

  const tagEdges = useMemo<FlatTagEdge[]>(() => {
    const theme = getTheme(doc.themeId);
    const groups = new Map<string, string[]>();
    for (const [id, node] of Object.entries(doc.nodes)) {
      for (const tag of node.tags) {
        const list = groups.get(tag);
        if (list) list.push(id);
        else groups.set(tag, [id]);
      }
    }
    const out: FlatTagEdge[] = [];
    for (const [tag, ids] of groups) {
      if (ids.length < 2) continue;
      const color = tagColor(doc, theme, tag);
      for (let i = 0; i < ids.length - 1; i += 1) {
        const from = layout.nodes.get(ids[i]);
        const to = layout.nodes.get(ids[i + 1]);
        if (!from || !to) continue;
        const ax = from.pos[0];
        const ay = from.pos[1];
        const bx = to.pos[0];
        const by = to.pos[1];
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const bow = Math.min(70, len * 0.12);
        const cx = (ax + bx) / 2 - (dy / len) * bow;
        const cy = (ay + by) / 2 + (dx / len) * bow;
        out.push({
          key: `${tag}-${from.id}-${to.id}`,
          tag,
          fromId: from.id,
          toId: to.id,
          color,
          d: `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(
            1,
          )} ${by.toFixed(1)}`,
        });
      }
    }
    return out;
  }, [doc, layout]);

  const bounds = useMemo(() => contentBounds(layout), [layout]);
  const filterActive = graph.active;
  const isVisible = (id: string) => !filterActive || graph.visible.has(id);

  const gridStyle: CSSProperties = {
    backgroundImage:
      'radial-gradient(circle, var(--grid-cell) 1px, transparent 1.4px)',
    backgroundSize: `${34 * view.scale}px ${34 * view.scale}px`,
    backgroundPosition: `${view.x}px ${view.y}px`,
  };

  return (
    <div
      ref={wrapRef}
      className={`flat-scene ${panning ? 'is-panning' : ''}`}
      style={gridStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
    >
      <div
        className={`flat-layer ${smooth ? 'is-smooth' : ''}`}
        style={{ transform: `translate3d(${view.x.toFixed(2)}px, ${view.y.toFixed(
          2,
        )}px, 0) scale(${view.scale.toFixed(4)})` }}
      >
        <svg
          className="flat-edges"
          style={{ left: bounds.minX, top: bounds.minY }}
          width={Math.max(1, bounds.width)}
          height={Math.max(1, bounds.height)}
          viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
          aria-hidden
        >
          {tagEdges.map((edge) => {
            if (!isVisible(edge.fromId) || !isVisible(edge.toId)) return null;
            const emphasized = ui.tagFilter.includes(edge.tag);
            const dim = Boolean(matches && !matches.has(edge.fromId) && !matches.has(edge.toId));
            return (
              <path
                key={edge.key}
                d={edge.d}
                className={`flat-tag-edge ${emphasized ? 'is-emphasized' : ''} ${
                  dim ? 'is-dim' : ''
                }`}
                stroke={edge.color}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          {edges.map((edge) => {
            if (!isVisible(edge.parentId) || !isVisible(edge.childId)) return null;
            const active =
              activeEdges.has(edge.key) ||
              (hoverId !== null &&
                (edge.parentId === hoverId || edge.childId === hoverId));
            const dim = Boolean(
              matches && !matches.has(edge.parentId) && !matches.has(edge.childId),
            );
            return (
              <path
                key={edge.key}
                d={edge.d}
                className={`flat-edge ${active ? 'is-active' : ''} ${dim ? 'is-dim' : ''}`}
                stroke={edge.color}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {layout.list.map((node) =>
          isVisible(node.id) ? (
            <div
              key={node.id}
              className="flat-node"
              style={{ left: node.pos[0], top: node.pos[1] }}
            >
              <NodeCard
                placed={node}
                dimmed={Boolean(matches && !matches.has(node.id))}
                related={graph.active && graph.related.has(node.id)}
                filterFocused={graph.focusId === node.id}
              />
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}
