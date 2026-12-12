import { useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Plus,
  Search,
  StickyNote,
  Tag,
  X,
} from 'lucide-react';
import { useMind } from '../store';
import { getTheme } from '../lib/themes';
import { colorMap } from '../lib/colors';
import { allTags, tagColor } from '../lib/tags';
import { hiddenNodeIds } from '../lib/visibility';
import {
  DEFAULT_OUTLINE_WIDTH,
  MAX_OUTLINE_WIDTH,
  MIN_OUTLINE_WIDTH,
  loadOutlineView,
  maxOutlineWidth,
  saveOutlineView,
} from '../lib/panels';
import type { OutlineView } from '../lib/panels';
import { IconButton } from './ui';

export function OutlinePanel() {
  const doc = useMind((s) => s.doc);
  const selectedId = useMind((s) => s.selectedId);
  const select = useMind((s) => s.select);
  const focusNode = useMind((s) => s.focusNode);
  const toggleCollapse = useMind((s) => s.toggleCollapse);
  const setAllCollapsed = useMind((s) => s.setAllCollapsed);
  const toggleHidden = useMind((s) => s.toggleHidden);
  const addChild = useMind((s) => s.addChild);
  const setTitle = useMind((s) => s.setTitle);
  const pushHistory = useMind((s) => s.pushHistory);
  const togglePanel = useMind((s) => s.togglePanel);
  const tagFilter = useMind((s) => s.ui.tagFilter);
  const filterByTag = useMind((s) => s.filterByTag);
  const outlineWidth = useMind((s) => s.ui.outlineWidth);
  const setOutlineWidth = useMind((s) => s.setOutlineWidth);
  const fitView = useMind((s) => s.fitView);
  const theme = getTheme(doc.themeId);
  const colors = useMemo(() => colorMap(doc, theme), [doc, theme]);
  const hidden = useMemo(() => hiddenNodeIds(doc), [doc]);

  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const [view, setView] = useState<OutlineView>(() => loadOutlineView());

  const switchView = (next: OutlineView) => {
    if (next === view) return;
    setView(next);
    saveOutlineView(next);
  };
  // Tag groups are children of their node and open by default: only the
  // groups the user explicitly closed live in this set.
  const [closedTagGroups, setClosedTagGroups] = useState<Set<string>>(() => new Set());

  const toggleTagGroup = (id: string) => {
    setClosedTagGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  type OutlineRow =
    | {
        kind: 'node';
        id: string;
        depth: number;
        matched: boolean;
        tagView: boolean;
        tag?: string;
      }
    | { kind: 'tag'; nodeId: string; tag: string; color: string; depth: number }
    | {
        kind: 'tagGroup';
        tag: string;
        color: string;
        count: number;
        active: boolean;
        matched: boolean;
      };

  // While a query is active the outline keeps the matching nodes plus the
  // path that leads to them, forcing those ancestors open.
  const searchState = useMemo(() => {
    if (!search) return null;
    const matches = new Set<string>();
    for (const node of Object.values(doc.nodes)) {
      if (
        node.title.toLowerCase().includes(search) ||
        (node.note ?? '').toLowerCase().includes(search) ||
        node.tags.some((tag) => tag.toLowerCase().includes(search))
      ) {
        matches.add(node.id);
      }
    }
    const forceOpen = new Set<string>();
    for (const id of matches) {
      let parent = doc.nodes[id]?.parentId ?? null;
      while (parent && !forceOpen.has(parent)) {
        forceOpen.add(parent);
        parent = doc.nodes[parent]?.parentId ?? null;
      }
    }
    return { matches, forceOpen };
  }, [doc, search]);

  const rows = useMemo(() => {
    const out: OutlineRow[] = [];
    const searching = search.length > 0;

    if (view === 'tags') {
      const tagNames = allTags(doc).sort((a, b) => a.localeCompare(b));
      for (const tag of tagNames) {
        const tagMatches = searching && tag.toLowerCase().includes(search);
        const tagged = Object.values(doc.nodes).filter((node) => node.tags.includes(tag));
        const visible =
          searching && !tagMatches
            ? tagged.filter(
                (node) =>
                  node.title.toLowerCase().includes(search) ||
                  (node.note ?? '').toLowerCase().includes(search),
              )
            : tagged;
        if (searching && !tagMatches && visible.length === 0) continue;
        out.push({
          kind: 'tagGroup',
          tag,
          color: tagColor(doc, theme, tag),
          count: visible.length,
          active: tagFilter.includes(tag),
          matched: tagMatches,
        });
        const sorted = [...visible].sort((a, b) => a.title.localeCompare(b.title));
        for (const node of sorted) {
          out.push({
            kind: 'node',
            id: node.id,
            depth: 1,
            matched:
              searching &&
              (tagMatches ||
                node.title.toLowerCase().includes(search) ||
                (node.note ?? '').toLowerCase().includes(search)),
            tagView: true,
            tag,
          });
        }
      }
      return out;
    }

    const matches = searchState?.matches ?? null;
    const forceOpen = searchState?.forceOpen ?? null;
    const walk = (id: string, depth: number) => {
      const node = doc.nodes[id];
      if (!node) return;
      // Filter: show node if no tagFilter or if node has a matching tag
      if (tagFilter.length && !node.tags?.some((t) => tagFilter.includes(t))) return;
      const matched = !!matches?.has(id);
      const ancestor = !!forceOpen?.has(id);
      if (searching && !matched && !ancestor) return;
      out.push({ kind: 'node', id, depth, matched, tagView: false });
      const expanded = !node.collapsed || (searching && (matched || ancestor));
      const visibleTags = searching
        ? node.tags.filter((tag) => tag.toLowerCase().includes(search))
        : node.tags;
      const tagGroupOpen = searching || !closedTagGroups.has(id);
      if (expanded && tagGroupOpen && visibleTags.length > 0) {
        for (const tag of visibleTags) {
          out.push({ kind: 'tag', nodeId: id, tag, color: tagColor(doc, theme, tag), depth: depth + 1 });
        }
      }
      if (!expanded) return;
      for (const child of node.children) walk(child, depth + 1);
    };
    walk(doc.rootId, 0);
    return out;
  }, [view, doc, tagFilter, theme, closedTagGroups, search, searchState]);

  const nodeCount = Object.keys(doc.nodes).length;
  const tagGroupCount = useMemo(
    () => rows.reduce((count, row) => (row.kind === 'tagGroup' ? count + 1 : count), 0),
    [rows],
  );
  const matchCount = useMemo(() => {
    if (!search) return 0;
    if (view === 'elements') return searchState?.matches.size ?? 0;
    return rows.reduce(
      (count, row) => (row.kind !== 'tag' && row.matched ? count + 1 : count),
      0,
    );
  }, [search, view, rows, searchState]);
  const maxDepth = useMemo(() => {
    let max = 0;
    const walk = (id: string, depth: number) => {
      max = Math.max(max, depth);
      for (const child of doc.nodes[id]?.children ?? []) walk(child, depth + 1);
    };
    walk(doc.rootId, 0);
    return max;
  }, [doc]);

  const commitEdit = () => {
    if (editing) {
      const value = draft.trim();
      if (value) {
        pushHistory();
        setTitle(editing, value);
      }
    }
    setEditing(null);
  };

  const resizeBy = (delta: number) => {
    setOutlineWidth(useMind.getState().ui.outlineWidth + delta);
    fitView();
  };

  const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = useMind.getState().ui.outlineWidth;
    const limit = maxOutlineWidth();
    const onMove = (moveEvent: PointerEvent) => {
      const next = Math.min(limit, Math.max(MIN_OUTLINE_WIDTH, startWidth + moveEvent.clientX - startX));
      setOutlineWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.body.classList.remove('is-resizing-panel');
      if (Math.abs(useMind.getState().ui.outlineWidth - startWidth) >= 0.5) fitView();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.body.classList.add('is-resizing-panel');
  };

  return (
    <aside className="panel outline-panel" style={{ width: outlineWidth }}>
      <div className="panel-head">
        <div className="panel-title">
          <span>Struttura</span>
          <span className="panel-badge">{nodeCount}</span>
        </div>
        <div className="panel-head-actions">
          {view === 'elements' && (
            <>
              <IconButton
                icon={<ChevronsDownUp size={15} />}
                tip="Comprimi tutto"
                onClick={() => setAllCollapsed(true)}
              />
              <IconButton
                icon={<ChevronsUpDown size={15} />}
                tip="Espandi tutto"
                onClick={() => setAllCollapsed(false)}
              />
            </>
          )}
          <IconButton
            icon={<X size={15} />}
            tip="Chiudi struttura"
            onClick={() => togglePanel('outlineOpen')}
          />
        </div>
      </div>

      <div className="outline-views" role="tablist" aria-label="Vista della struttura">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'elements'}
          className={view === 'elements' ? 'is-active' : ''}
          onClick={() => switchView('elements')}
        >
          Elementi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'tags'}
          className={view === 'tags' ? 'is-active' : ''}
          onClick={() => switchView('tags')}
        >
          Tag
        </button>
      </div>

      <div className="mini-search outline-search">
        <Search size={14} className="mini-search-icon" />
        <input
          value={query}
          placeholder={view === 'tags' ? 'Cerca un tag o un elemento…' : 'Cerca nella struttura…'}
          aria-label={view === 'tags' ? 'Cerca un tag o un elemento' : 'Cerca nella struttura'}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              setQuery('');
            }
          }}
        />
        {search && <span className="mini-search-count">{matchCount}</span>}
        {query && (
          <button
            type="button"
            className="mini-search-clear"
            aria-label="Cancella ricerca"
            onClick={() => setQuery('')}
          >
            <X size={12} />
          </button>
        )}
      </div>

      <div className="outline-list">
        {rows.map((row) => {
          if (row.kind === 'tagGroup') {
            return (
              <div
                key={`tagGroup:${row.tag}`}
                className={`outline-row outline-tag-group ${
                  row.active ? 'is-selected' : ''
                } ${row.matched ? 'is-match' : ''}`}
                style={{ paddingLeft: 8 }}
                title={`Mostra solo gli elementi con il tag “${row.tag}”`}
                onClick={() => filterByTag(row.tag)}
              >
                <span className="outline-twisty is-empty" aria-hidden>
                  <span className="outline-leaf" />
                </span>
                <span className="outline-color" style={{ background: row.color }} />
                <span className="outline-label outline-tag-label">{row.tag}</span>
                <span className="outline-count">{row.count}</span>
              </div>
            );
          }

          if (row.kind === 'tag') {
            const active = tagFilter.includes(row.tag);
            return (
              <div
                key={`tag:${row.nodeId}:${row.tag}`}
                className={`outline-row outline-tag-row ${active ? 'is-selected' : ''}`}
                style={{ paddingLeft: 8 + row.depth * 15 }}
                title={`Filtra i nodi con il tag “${row.tag}”`}
                onClick={() => filterByTag(row.tag)}
              >
                <span className="outline-twisty is-empty" aria-hidden>
                  <span className="outline-leaf" />
                </span>
                <span className="outline-tag" style={{ background: row.color, color: '#fff' }}>
                  {row.tag}
                </span>
              </div>
            );
          }

          const { id, depth, matched, tagView, tag } = row;
          const node = doc.nodes[id];
          if (!node) return null;
          const hasChildren = !tagView && node.children.length > 0;
          const hasTags = !tagView && node.tags.length > 0;
          const hasContent = hasChildren || hasTags;
          const tagOpen = search.length > 0 || !closedTagGroups.has(id);
          const expanded =
            !node.collapsed ||
            (search.length > 0 && (matched || !!searchState?.forceOpen.has(id)));
          const contentOpen = expanded && (!hasTags || tagOpen);
          const isSelected = selectedId === id;
          const isHidden = hidden.has(id);
          return (
            <div
              key={tagView ? `tagitem:${tag}:${id}` : id}
              className={`outline-row ${tagView ? 'outline-tagitem' : ''} ${
                isSelected ? 'is-selected' : ''
              } ${isHidden ? 'is-hidden' : ''} ${matched ? 'is-match' : ''}`}
              style={{ paddingLeft: 8 + depth * 15 }}
              onClick={() => {
                select(id);
                focusNode(id);
              }}
              onDoubleClick={() => {
                setEditing(id);
                setDraft(node.title);
                requestAnimationFrame(() => {
                  inputRef.current?.focus();
                  inputRef.current?.select();
                });
              }}
            >
              <button
                type="button"
                className={`outline-twisty ${hasContent ? '' : 'is-empty'}`}
                aria-label={contentOpen ? 'Comprimi' : 'Espandi'}
                title={
                  search.length > 0
                    ? 'I risultati restano espansi durante la ricerca'
                    : hasContent
                      ? contentOpen
                        ? 'Comprimi ramo e tag'
                        : 'Espandi ramo e tag'
                      : undefined
                }
                disabled={search.length > 0 || !hasContent}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!hasContent) return;
                  const willExpand = !contentOpen;
                  if (hasChildren) {
                    if (willExpand && node.collapsed) toggleCollapse(id);
                    else if (!willExpand && !node.collapsed) toggleCollapse(id);
                  }
                  if (hasTags) {
                    if (willExpand && !tagOpen) toggleTagGroup(id);
                    else if (!willExpand && tagOpen) toggleTagGroup(id);
                  }
                }}
              >
                {hasContent ? (
                  contentOpen ? (
                    <ChevronDown size={13} />
                  ) : (
                    <ChevronRight size={13} />
                  )
                ) : (
                  <span className="outline-leaf" />
                )}
              </button>
              <span
                className="outline-color"
                style={{ background: colors.get(id) ?? theme.accent }}
              />
              {editing === id ? (
                <input
                  ref={inputRef}
                  className="outline-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitEdit();
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setEditing(null);
                    }
                  }}
                />
              ) : (
                <span className="outline-label">{node.title || 'Senza titolo'}</span>
              )}
              {node.note && (
                <span className="outline-note" title="Nota">
                  <StickyNote size={11} />
                </span>
              )}
              {node.markers.length > 0 && (
                <span className="outline-markers">{node.markers.slice(0, 2).join('')}</span>
              )}
              {hasTags && (
                <button
                  type="button"
                  className={`outline-tagtoggle ${tagOpen ? 'is-open' : ''}`}
                  title={
                    search.length > 0
                      ? 'I risultati restano espansi durante la ricerca'
                      : tagOpen
                        ? 'Nascondi i tag del ramo'
                        : `Mostra i tag del ramo (${node.tags.length})`
                  }
                  aria-expanded={tagOpen}
                  aria-label={tagOpen ? 'Nascondi i tag del ramo' : 'Mostra i tag del ramo'}
                  disabled={search.length > 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleTagGroup(id);
                  }}
                >
                  <Tag size={11} />
                  <span>{node.tags.length}</span>
                  <ChevronDown size={10} className="outline-tagtoggle-chev" />
                </button>
              )}
              {hasChildren && <span className="outline-count">{node.children.length}</span>}
              {!tagView && (
                <>
                  <button
                    type="button"
                    className={`outline-hide ${isHidden ? 'is-visible' : ''}`}
                    title={
                      isHidden ? 'Mostra il ramo e i suoi figli' : 'Nascondi il ramo e i suoi figli'
                    }
                    aria-label={isHidden ? 'Mostra il ramo' : 'Nascondi il ramo'}
                    disabled={id === doc.rootId}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleHidden(id);
                    }}
                  >
                    {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    className="outline-add"
                    aria-label="Aggiungi figlio"
                    onClick={(e) => {
                      e.stopPropagation();
                      addChild(id);
                    }}
                  >
                    <Plus size={13} />
                  </button>
                </>
              )}
            </div>
          );
        })}
        {rows.length === 0 && (
          <div className="outline-empty">
            {search
              ? view === 'tags'
                ? `Nessun tag o elemento per “${query.trim()}”`
                : `Nessun nodo per “${query.trim()}”`
              : view === 'tags'
                ? 'Nessun tag registrato'
                : 'Nessun nodo visibile'}
          </div>
        )}
      </div>

      <div className="panel-foot">
        <span>
          {view === 'tags'
            ? `${tagGroupCount} tag · ${nodeCount} nodi`
            : `${nodeCount} nodi · ${maxDepth + 1} livelli`}
        </span>
        <span className="panel-foot-hint">Doppio clic per rinominare</span>
      </div>

      <div
        className="panel-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label="Ridimensiona il pannello Struttura"
        aria-valuenow={Math.round(outlineWidth)}
        aria-valuemin={MIN_OUTLINE_WIDTH}
        aria-valuemax={MAX_OUTLINE_WIDTH}
        tabIndex={0}
        title="Trascina per ridimensionare · doppio clic per ripristinare"
        onPointerDown={startResize}
        onDoubleClick={() => {
          setOutlineWidth(DEFAULT_OUTLINE_WIDTH);
          fitView();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            event.stopPropagation();
            resizeBy(event.key === 'ArrowLeft' ? -16 : 16);
          } else if (event.key === 'Home') {
            event.preventDefault();
            setOutlineWidth(DEFAULT_OUTLINE_WIDTH);
            fitView();
          }
        }}
      />
    </aside>
  );
}
