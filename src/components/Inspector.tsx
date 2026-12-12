import { useMemo, useRef } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsRight,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  Plus,
  StickyNote,
  Trash2,
  UnfoldHorizontal,
  X,
} from 'lucide-react';
import { useMind } from '../store';
import { getTheme } from '../lib/themes';
import { colorMap } from '../lib/colors';
import { allTags, tagColor } from '../lib/tags';
import { isNodeHidden } from '../lib/visibility';
import { IconButton } from './ui';

const MARKERS = ['⭐', '✅', '❗', '❓', '💡', '🔥', '🎯', '📌', '⏰', '💬', '🚀', '💾'];

export interface TagColorEntry {
  label: string;
  color: string;
}

export function Inspector() {
  const doc = useMind((s) => s.doc);
  const selectedId = useMind((s) => s.selectedId);
  const select = useMind((s) => s.select);
  const setTitle = useMind((s) => s.setTitle);
  const setNote = useMind((s) => s.setNote);
  const setColor = useMind((s) => s.setColor);
  const toggleMarker = useMind((s) => s.toggleMarker);
  const toggleCollapse = useMind((s) => s.toggleCollapse);
  const toggleHidden = useMind((s) => s.toggleHidden);
  const addChild = useMind((s) => s.addChild);
  const duplicateNode = useMind((s) => s.duplicateNode);
  const deleteNode = useMind((s) => s.deleteNode);
  const focusNode = useMind((s) => s.focusNode);
  const pushHistory = useMind((s) => s.pushHistory);
  const togglePanel = useMind((s) => s.togglePanel);
  const toggleTag = useMind((s) => s.toggleTag);
  const expandedIds = useMind((s) => s.ui.expandedIds);
  const toggleExpandChildren = useMind((s) => s.toggleExpandChildren);

  const theme = getTheme(doc.themeId);
  const colors = useMemo(() => colorMap(doc, theme), [doc, theme]);
  const anagrafica = useMemo(() => allTags(doc), [doc]);

  const tagFilter = useMind((s) => s.ui.tagFilter);
  const node = selectedId ? doc.nodes[selectedId] : null;

  const titleDirty = useRef(false);
  const noteDirty = useRef(false);
  const titleOriginal = useRef('');

  const breadcrumb = useMemo(() => {
    const path: string[] = [];
    let cursor = selectedId;
    while (cursor) {
      path.unshift(cursor);
      cursor = doc.nodes[cursor]?.parentId ?? null;
    }
    return path;
  }, [doc, selectedId]);

  if (!node) return null;

  const depth = breadcrumb.length - 1;
  const availableTags = anagrafica.filter((tag) => !(node.tags || []).includes(tag));
  const expanded = expandedIds.includes(node.id);
  const hidden = isNodeHidden(doc, node.id);

  return (
    <aside className="panel inspector-panel">
      <div className="panel-head">
        <div className="panel-title">
          <span>Dettagli</span>
          {node && <span className="panel-badge">L{depth}</span>}
        </div>
        <div className="panel-head-actions">
          <IconButton
            icon={<X size={15} />}
            tip="Chiudi dettagli"
            onClick={() => togglePanel('inspectorOpen')}
          />
        </div>
      </div>

      {!node ? (
        <div className="inspector-empty">
          <span className="empty-orbit">
            <ChevronsRight size={22} />
          </span>
          <h3>Nessun nodo selezionato</h3>
          <p>Clicca un nodo sulla mappa o nella struttura per modificarne titolo, nota, colore e marker.</p>
          <button type="button" className="btn-primary" onClick={() => select(doc.rootId)}>
            Vai all'argomento centrale
          </button>
        </div>
      ) : (
        <>
          <div className="inspector-scroll">
            <nav className="breadcrumb" aria-label="Percorso">
              {breadcrumb.slice(-3).map((id, i, arr) => (
                <span key={id} className="breadcrumb-item">
                  <button
                    type="button"
                    className={id === selectedId ? 'is-current' : ''}
                    onClick={() => select(id)}
                  >
                    {doc.nodes[id]?.title || '—'}
                  </button>
                  {i < arr.length - 1 && <ChevronRight size={11} />}
                </span>
              ))}
            </nav>

            {hidden && (
              <div className="inspector-hidden-note">
                <EyeOff size={13} />
                <span>Questo ramo è nascosto sulla mappa con tutti i suoi figli.</span>
              </div>
            )}

            <section className="field">
              <label className="field-label" htmlFor="node-title">
                Titolo
                {selectedId === doc.rootId && <span className="field-tag">centrale</span>}
              </label>
              <input
                id="node-title"
                className="field-input"
                value={node?.title ?? ''}
                spellCheck={false}
                onFocus={() => {
                  titleOriginal.current = node?.title ?? '';
                }}
                onChange={(e) => {
                  if (!titleDirty.current) {
                    pushHistory();
                    titleDirty.current = true;
                  }
                  setTitle(node.id, e.target.value);
                }}
                onBlur={() => {
                  titleDirty.current = false;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                  if (e.key === 'Escape') {
                    setTitle(node.id, titleOriginal.current);
                    e.currentTarget.blur();
                  }
                }}
              />
            </section>

            <section className="field">
              <label className="field-label" htmlFor="node-note">
                <StickyNote size={12} /> Nota
                <span className="field-count">{node.note?.length ?? 0}</span>
              </label>
              <textarea
                id="node-note"
                className="field-textarea"
                rows={4}
                placeholder="Scrivi un pensiero, un dettaglio, un riferimento…"
                value={node.note ?? ''}
                onChange={(e) => {
                  if (!noteDirty.current) {
                    pushHistory();
                    noteDirty.current = true;
                  }
                  setNote(node.id, e.target.value);
                }}
                onBlur={() => {
                  noteDirty.current = false;
                }}
              />
            </section>

            <section className="field">
              <span className="field-label">Colore del ramo</span>
              <div className="swatches">
                <button
                  type="button"
                  className={`swatch swatch-auto ${!node?.color ? 'is-active' : ''}`}
                  title="Eredita il colore del ramo"
                  onClick={() => setColor(node.id, null)}
                >
                  A
                </button>
                {theme.palette.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`swatch ${node?.color === color ? 'is-active' : ''}`}
                    style={{ background: color }}
                    aria-label={`Colore ${color}`}
                    onClick={() => setColor(node.id, color)}
                  />
                ))}
              </div>
            </section>

            <section className="field">
              <span className="field-label">Marker</span>
              <div className="markers">
                {MARKERS.map((marker) => (
                  <button
                    key={marker}
                    type="button"
                    className={`marker ${node.markers.includes(marker) ? 'is-active' : ''}`}
                    onClick={() => toggleMarker(node.id, marker)}
                  >
                    {marker}
                  </button>
                ))}
              </div>
            </section>

            <section className="field">
              <span className="field-label">Tag</span>
              <div className="tags">
                {(node.tags || []).map((tag) => {
                  const color = tagColor(doc, theme, tag);
                  return (
                    <span
                      key={tag}
                      className={`tag ${tagFilter.includes(tag) ? 'is-filtered' : ''}`}
                      style={{ background: color, color: '#fff' }}
                    >
                      {tag}
                      <button
                        type="button"
                        className="tag-remove"
                        title="Rimuovi tag dall'elemento"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTag(node.id, tag);
                        }}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
                {availableTags.length > 0 ? (
                  <select
                    className="tag-select"
                    value=""
                    aria-label="Aggiungi un tag dall'anagrafica"
                    onChange={(e) => {
                      const tag = e.target.value;
                      if (tag) toggleTag(node.id, tag);
                    }}
                  >
                    <option value="">+ Aggiungi tag…</option>
                    {availableTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="tag-picker-empty">
                    {anagrafica.length === 0
                      ? 'Nessun tag in anagrafica: creali dal pannello Tag.'
                      : 'Tutti i tag sono già assegnati.'}
                  </span>
                )}
              </div>
            </section>

            <section className="field field-row">
              <div className="field-stat">
                <span className="stat-value">{node?.children.length ?? 0}</span>
                <span className="stat-label">figli diretti</span>
              </div>
              <div className="field-stat">
                <span className="stat-value">{node?.markers.length ?? 0}</span>
                <span className="stat-label">marker</span>
              </div>
              <div className="field-stat">
                <span className="stat-value" style={{ color: colors.get(node?.id) }}>
                  ●
                </span>
                <span className="stat-label">ramo</span>
              </div>
            </section>

            {node?.children.length > 0 && (
              <button
                type="button"
                className="btn-ghost wide"
                onClick={() => {
                  // Opening the branch also spreads the children and re-frames
                  // them, so it works from any current zoom level.
                  if (node.collapsed) toggleExpandChildren(node.id);
                  else toggleCollapse(node.id);
                }}
              >
                {node.collapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                {node.collapsed ? 'Espandi il ramo' : 'Comprimi il ramo'}
              </button>
            )}
          </div>

          <div className="inspector-actions">
            <button type="button" className="btn-primary wide" onClick={() => addChild(node.id)}>
              <Plus size={16} /> Aggiungi figlio
            </button>
            <div className="action-row">
              <button
                type="button"
                className="btn-ghost"
                title="Duplica ramo (Ctrl+D)"
                onClick={() => duplicateNode(node.id)}
                disabled={node.id === doc.rootId}
              >
                <Copy size={15} /> Duplica
              </button>
              <button
                type="button"
                className="btn-ghost"
                title="Centra la camera sul nodo (F)"
                onClick={() => focusNode(node.id)}
              >
                <Crosshair size={15} /> Focus
              </button>
              <button
                type="button"
                className={`btn-ghost ${expanded ? 'is-active' : ''}`}
                title={
                  expanded
                    ? 'Riporta i figli alla distanza normale'
                    : 'Apri i figli e disponili senza sovrapposizione'
                }
                onClick={() => toggleExpandChildren(node.id)}
                disabled={node.children.length === 0}
              >
                <UnfoldHorizontal size={15} /> {expanded ? 'Riduci' : 'Espandi'}
              </button>
              <button
                type="button"
                className={`btn-ghost ${hidden ? 'is-active' : ''}`}
                title={
                  hidden
                    ? 'Mostra il ramo e tutti i suoi figli'
                    : 'Nascondi il ramo e tutti i suoi figli'
                }
                onClick={() => toggleHidden(node.id)}
                disabled={node.id === doc.rootId}
              >
                {hidden ? <Eye size={15} /> : <EyeOff size={15} />}
                {hidden ? 'Mostra' : 'Nascondi'}
              </button>
              <button
                type="button"
                className="btn-ghost is-danger action-span"
                title="Elimina ramo (Canc)"
                onClick={() => deleteNode(node.id)}
                disabled={node.id === doc.rootId}
              >
                <Trash2 size={15} /> Elimina
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
