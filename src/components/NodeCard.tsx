import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { EyeOff, Minus, StickyNote } from 'lucide-react';
import { useMind } from '../store';
import { useAnimation } from '../animationStore';
import type { PlacedNode } from '../lib/layout';
import { getTheme } from '../lib/themes';
import { fallbackTagColor } from '../lib/tags';

interface Props {
  placed: PlacedNode;
  dimmed: boolean;
  related: boolean;
  filterFocused: boolean;
}

export const NodeCard = memo(function NodeCard({
  placed,
  dimmed,
  related,
  filterFocused,
}: Props) {
  const node = useMind((s) => s.doc.nodes[placed.id]);
  const tagColors = useMind((s) => s.doc.tagColors);
  const themeId = useMind((s) => s.doc.themeId);
  const tagFilter = useMind((s) => s.ui.tagFilter);
  const selected = useMind((s) => s.selectedId === placed.id);
  const hovered = useMind((s) => s.hoverId === placed.id);
  const editing = useMind((s) => s.editingId === placed.id);
  const dropTarget = useMind((s) => s.dropTargetId === placed.id);
  const dragging = useMind((s) => s.dragging?.id === placed.id);
  const animationPick = useAnimation((s) => s.pick);
  const animationIndex = useAnimation((s) => s.items.indexOf(placed.id));

  const select = useMind((s) => s.select);
  const setHover = useMind((s) => s.setHover);
  const beginEdit = useMind((s) => s.beginEdit);
  const setTitle = useMind((s) => s.setTitle);
  const setEditing = useMind((s) => s.setEditing);
  const cancelEdit = useMind((s) => s.cancelEdit);
  const addChild = useMind((s) => s.addChild);
  const toggleCollapse = useMind((s) => s.toggleCollapse);
  const toggleHidden = useMind((s) => s.toggleHidden);
  const isRoot = useMind((s) => s.doc.rootId === placed.id);
  const filterByTag = useMind((s) => s.filterByTag);
  const startDrag = useMind((s) => s.startDrag);
  const updateDrag = useMind((s) => s.updateDrag);
  const endDrag = useMind((s) => s.endDrag);

  const theme = getTheme(themeId);

  const taRef = useRef<HTMLTextAreaElement>(null);
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!editing) return;
    const frame = requestAnimationFrame(() => {
      const el = taRef.current;
      if (el) {
        el.focus();
        el.select();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [editing]);

  useLayoutEffect(() => {
    if (!editing) return;
    const el = taRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${el.scrollHeight}px`;
  }, [editing, node?.title]);

  if (!node) return null;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (editing) return;
    const target = event.target as HTMLElement;
    if (target.closest('button, textarea, input, a')) return;
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    select(placed.id);
    if (useAnimation.getState().pick) {
      useAnimation.getState().addItem(placed.id);
      // In pick mode a click only registers the card: never start a drag.
      return;
    }

    dragRef.current = { x: event.clientX, y: event.clientY, moved: false };

    const onMove = (e: PointerEvent) => {
      const start = dragRef.current;
      if (!start) return;
      if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) {
        start.moved = true;
        document.body.classList.add('is-dragging-node');
        startDrag(placed.id, e.clientX, e.clientY);
      }
      if (start.moved) updateDrag(e.clientX, e.clientY);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.body.classList.remove('is-dragging-node');
      if (dragRef.current?.moved) endDrag();
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const style = {
    width: placed.metrics.width,
    '--c': placed.color,
    '--fs': `${placed.metrics.fontSize}px`,
    '--lh': `${placed.metrics.lineHeight}px`,
    '--pad': `${placed.metrics.padding}px`,
    '--weight': `${placed.metrics.weight}`,
    '--delay': `${Math.min(placed.depth, 4) * 40}ms`,
  } as CSSProperties;

  const classes = [
    'node-card',
    `depth-${Math.min(placed.depth, 3)}`,
    selected ? 'is-selected' : '',
    hovered ? 'is-hovered' : '',
    dimmed ? 'is-dimmed' : '',
    related ? 'is-related' : '',
    filterFocused ? 'is-filter-focus' : '',
    dropTarget ? 'is-drop' : '',
    dragging ? 'is-dragging' : '',
    editing ? 'is-editing' : '',
    placed.collapsed ? 'is-collapsed' : '',
    animationPick ? 'is-pickable' : '',
    animationIndex >= 0 ? 'is-animation-picked' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      style={style}
      data-node-id={placed.id}
      data-depth={placed.depth}
      onPointerDown={onPointerDown}
      onDoubleClick={(e) => {
        e.stopPropagation();
        beginEdit(placed.id);
      }}
      onPointerEnter={() => setHover(placed.id)}
      onPointerLeave={() => setHover(null)}
    >
        <span className="node-accent" aria-hidden />

        {animationIndex >= 0 && (
          <span className="node-anim-badge" title={`Elemento ${animationIndex + 1} della sequenza`}>
            {animationIndex + 1}
          </span>
        )}

        {placed.depth === 0 && <span className="node-eyebrow">Mappa mentale 3D</span>}

        {node.markers.length > 0 && (
          <span className="node-markers">
            {node.markers.map((m) => (
              <span key={m} className="node-marker">
                {m}
              </span>
            ))}
          </span>
        )}

        {editing ? (
          <textarea
            ref={taRef}
            className="node-input"
            value={node.title}
            rows={1}
            spellCheck={false}
            onChange={(e) => setTitle(placed.id, e.target.value)}
            onBlur={() => setEditing(null)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                setEditing(null);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
              } else if (e.key === 'Tab') {
                e.preventDefault();
                setEditing(null);
                addChild(placed.id);
              }
            }}
          />
        ) : (
          <span className="node-title">{node.title || 'Senza titolo'}</span>
        )}

        {node.tags.length > 0 && (
          <span className="node-tags">
            {node.tags.map((tag) => {
              const active = tagFilter.includes(tag);
              const color = tagColors[tag] ?? fallbackTagColor(tag, theme);
              return (
                <button
                  key={tag}
                  type="button"
                  className={`node-tag ${active ? 'is-active' : ''}`}
                  style={{ '--tag': color } as CSSProperties}
                  title={active ? `Rimuovi il filtro “${tag}”` : `Filtra solo per “${tag}”`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    filterByTag(tag);
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </span>
        )}

        {node.note && !editing && !selected && (
          <span className="node-note" title={node.note}>
            <StickyNote size={11} strokeWidth={2.2} />
          </span>
        )}

        {selected && !editing && node.note?.trim() && (
          <div
            className="node-note-card"
            role="note"
            aria-label="Nota dell'elemento"
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <span className="node-note-label">
              <StickyNote size={10} strokeWidth={2.4} /> Nota
            </span>
            <p className="node-note-text">{node.note}</p>
          </div>
        )}

        {!isRoot && (
          <button
            type="button"
            className="node-hide"
            title="Nascondi il ramo e tutti i suoi figli"
            aria-label="Nascondi ramo"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              toggleHidden(placed.id);
            }}
          >
            <EyeOff size={11} strokeWidth={2.4} />
          </button>
        )}

        {placed.hasChildren && (
          <button
            type="button"
            className="node-fold"
            title={placed.collapsed ? 'Espandi' : 'Comprimi'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              toggleCollapse(placed.id);
            }}
          >
            {placed.collapsed ? placed.hiddenCount : <Minus size={11} strokeWidth={3} />}
          </button>
        )}
    </div>
  );
});
