import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import {
  Box,
  Clapperboard,
  Cone,
  CornerDownRight,
  Download,
  FileJson,
  GitFork,
  HelpCircle,
  Map as MapIcon,
  Maximize2,
  Orbit,
  Palette,
  PanelLeft,
  PanelRight,
  Plus,
  Presentation,
  Redo2,
  RotateCw,
  Search,
  Tag,
  Trash2,
  Undo2,
  UnfoldHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { useMind } from '../store';
import { useAnimation } from '../animationStore';
import type { LayoutMode } from '../types';
import { AnimationPanel } from './AnimationPanel';
import { getTheme, THEME_LIST } from '../lib/themes';
import { MAX_SPREAD, MIN_SPREAD, SPREAD_STEP } from '../lib/spacing';
import { allTags, fallbackTagColor, tagColor, tagUsage } from '../lib/tags';
import { hiddenNodeIds } from '../lib/visibility';
import { docToJson, parseDocJson, saveJsonFile, slugify } from '../lib/export';
import { IconButton, Menu, ToolButton } from './ui';
import type { MenuOption } from './ui';

const LAYOUTS: Array<{ id: LayoutMode; label: string; hint: string; icon: ReactNode }> = [
  { id: 'tree', label: 'Albero', hint: 'Struttura classica, sfalsata in profondità', icon: <GitFork size={16} /> },
  { id: 'cone', label: 'Cono', hint: 'Livelli che scendono nello spazio', icon: <Cone size={16} /> },
  { id: 'orbit', label: 'Orbita', hint: 'Mappa radiale con deriva verticale', icon: <Orbit size={16} /> },
  { id: 'cube', label: 'Cubo', hint: 'Rami sulle sei facce di un cubo', icon: <Box size={16} /> },
  { id: 'flat', label: '2D', hint: 'Mappa bidimensionale classica, con rami a destra e a sinistra', icon: <MapIcon size={16} /> },
];

function SearchBox() {
  const ui = useMind((s) => s.ui);
  const doc = useMind((s) => s.doc);
  const setUi = useMind((s) => s.setUi);

  const count = useMemo(() => {
    const query = ui.search.trim().toLowerCase();
    if (!query) return 0;
    const hidden = hiddenNodeIds(doc);
    return Object.values(doc.nodes).filter(
      (node) =>
        !hidden.has(node.id) &&
        (node.title.toLowerCase().includes(query) ||
          (node.note ?? '').toLowerCase().includes(query)),
    ).length;
  }, [ui.search, doc]);

  if (!ui.searchOpen) {
    return (
      <IconButton
        icon={<Search size={17} />}
        tip="Cerca nella mappa (Ctrl+F)"
        onClick={() => setUi({ searchOpen: true })}
      />
    );
  }

  return (
    <div className="search glass">
      <Search size={15} className="search-icon" />
      <input
        autoFocus
        value={ui.search}
        placeholder="Cerca nella mappa…"
        onChange={(event) => setUi({ search: event.target.value })}
      />
      {ui.search.trim() && <span className="search-count">{count}</span>}
      <button
        type="button"
        className="search-close"
        aria-label="Chiudi ricerca"
        onClick={() => setUi({ searchOpen: false, search: '' })}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function SpreadControl() {
  const spread = useMind((s) => s.ui.spread);
  const setSpread = useMind((s) => s.setSpread);

  return (
    <label
      className="spread-control"
      title={`Spaziatura: ${Math.round(spread * 100)}% · 100% compatta, trascina a destra per espandere · doppio clic per ripristinare`}
    >
      <UnfoldHorizontal size={16} />
      <input
        type="range"
        min={MIN_SPREAD}
        max={MAX_SPREAD}
        step={SPREAD_STEP}
        value={spread}
        aria-label="Spaziatura della mappa"
        onChange={(event) => setSpread(Number(event.target.value))}
        onDoubleClick={() => setSpread(1)}
      />
      <span className="spread-value">{Math.round(spread * 100)}%</span>
    </label>
  );
}

function TagPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const doc = useMind((s) => s.doc);
  const ui = useMind((s) => s.ui);
  const removeTag = useMind((s) => s.removeTag);
  const setTagColor = useMind((s) => s.setTagColor);
  const toggleTagFilter = useMind((s) => s.toggleTagFilter);
  const clearTagFilter = useMind((s) => s.clearTagFilter);

  const [draft, setDraft] = useState('');
  const [tagQuery, setTagQuery] = useState('');
  const theme = getTheme(doc.themeId);

  const tags = useMemo(() => allTags(doc), [doc]);
  const tagSearch = tagQuery.trim().toLowerCase();
  const visibleTags = useMemo(
    () => tags.filter((tag) => tag.toLowerCase().includes(tagSearch)),
    [tags, tagSearch],
  );

  const addTag = () => {
    const name = draft.trim().replace(/\s+/g, '-').toLowerCase();
    if (!name) return;
    // Register the tag in the anagrafica only; assignment happens from the element.
    if (!doc.tagColors[name]) setTagColor(name, fallbackTagColor(name, theme));
    setDraft('');
  };

  if (!open) return null;

  return (
    <aside className="tag-panel glass-strong" role="dialog" aria-label="Gestione tag">
      <header className="tag-panel-head">
        <span className="tag-panel-title">
          <Tag size={15} /> Tag
        </span>
        <button type="button" className="tag-panel-close" aria-label="Chiudi pannello tag" onClick={onClose}>
          <X size={15} />
        </button>
      </header>

      <div className="tag-panel-add">
        <input
          value={draft}
          placeholder="Nuovo tag…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addTag();
            }
          }}
        />
        <button type="button" onClick={addTag} disabled={!draft.trim()} aria-label="Crea tag">
          <Plus size={15} />
        </button>
      </div>
      <p className="tag-panel-hint">
        Il tag viene creato nell'anagrafica. Assegnalo poi dall'elemento selezionato.
      </p>

      <div className="mini-search tag-panel-search">
        <Search size={14} className="mini-search-icon" />
        <input
          value={tagQuery}
          placeholder="Cerca un tag…"
          aria-label="Cerca un tag"
          onChange={(event) => setTagQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              setTagQuery('');
            }
          }}
        />
        {tagSearch && <span className="mini-search-count">{visibleTags.length}</span>}
        {tagQuery && (
          <button
            type="button"
            className="mini-search-clear"
            aria-label="Cancella ricerca tag"
            onClick={() => setTagQuery('')}
          >
            <X size={12} />
          </button>
        )}
      </div>

      <div className="tag-panel-filter-head">
        <span>Anagrafica e filtro</span>
        {ui.tagFilter.length > 0 && (
          <button type="button" onClick={clearTagFilter}>
            Azzera ({ui.tagFilter.length})
          </button>
        )}
      </div>

      <ul className="tag-panel-list">
        {visibleTags.length === 0 && (
          <li className="tag-panel-empty">
            {tags.length === 0
              ? 'Nessun tag. Creane uno qui sopra.'
              : `Nessun tag per “${tagQuery.trim()}”`}
          </li>
        )}
        {visibleTags.map((tag) => {
          const color = tagColor(doc, theme, tag);
          const active = ui.tagFilter.includes(tag);
          const usage = tagUsage(doc, tag);
          return (
            <li
              key={tag}
              className={`tag-panel-item ${active ? 'is-active' : ''} ${usage === 0 ? 'is-unused' : ''}`}
            >
              <label
                className="tag-panel-check"
                title={usage === 0 ? 'Nessun nodo usa questo tag' : `Filtra i ${usage} nodi con questo tag`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  disabled={usage === 0}
                  onChange={() => toggleTagFilter(tag)}
                />
                <span className="tag-panel-dot" style={{ background: color }} />
                <span className="tag-panel-name">{tag}</span>
                <span className="tag-panel-count" title={`${usage} nodi`}>
                  {usage}
                </span>
              </label>
              <input
                type="color"
                className="tag-panel-color"
                value={color}
                title="Colore del tag"
                onChange={(event) => setTagColor(tag, event.target.value)}
              />
              <button
                type="button"
                className="tag-panel-del"
                title="Elimina il tag da tutti i nodi"
                onClick={() => removeTag(tag)}
              >
                <Trash2 size={13} />
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

export function TopBar() {
  const doc = useMind((s) => s.doc);
  const ui = useMind((s) => s.ui);
  const selectedId = useMind((s) => s.selectedId);
  const past = useMind((s) => s.past);
  const future = useMind((s) => s.future);
  const undo = useMind((s) => s.undo);
  const redo = useMind((s) => s.redo);
  const addChild = useMind((s) => s.addChild);
  const addSibling = useMind((s) => s.addSibling);
  const deleteNode = useMind((s) => s.deleteNode);
  const setLayout = useMind((s) => s.setLayout);
  const setTheme = useMind((s) => s.setTheme);
  const setUi = useMind((s) => s.setUi);
  const fitView = useMind((s) => s.fitView);
  const importDoc = useMind((s) => s.importDoc);
  const showToast = useMind((s) => s.showToast);

  const [tagOpen, setTagOpen] = useState(false);
  const animationOpen = useAnimation((s) => s.open);
  const animationPlaying = useAnimation((s) => s.playing);
  const setAnimationOpen = useAnimation((s) => s.setOpen);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!tagOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('.tag-panel') || target.closest('.tag-toggle')) return;
      setTagOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTagOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [tagOpen]);

  const themeOptions: MenuOption[] = THEME_LIST.map((item) => ({
    id: item.id,
    label: item.name,
    hint: item.description,
    swatch: `linear-gradient(135deg, ${item.palette[0]}, ${item.palette[2]} 55%, ${item.palette[4]})`,
    active: doc.themeId === item.id,
    onSelect: () => setTheme(item.id),
  }));

  const fileOptions: MenuOption[] = [
    {
      id: 'export-json',
      label: 'Esporta JSON',
      hint: 'Scegli cartella e nome del file .json',
      icon: <Download size={15} />,
      onSelect: async () => {
        const saved = await saveJsonFile(`${slugify(doc.title)}.json`, docToJson(doc));
        if (saved) showToast('Mappa esportata in JSON');
      },
    },
    {
      id: 'import-json',
      label: 'Importa JSON',
      hint: 'Sostituisci la mappa con un file .json',
      icon: <Upload size={15} />,
      onSelect: () => fileInputRef.current?.click(),
    },
  ];

  const onFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      importDoc(parseDocJson(text));
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'file non valido';
      showToast(`Importazione fallita: ${reason}`);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand glass">
          <span className="brand-mark">
            <Orbit size={19} strokeWidth={2.1} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Orbita</span>
            <span className="brand-sub">mappe mentali 3D</span>
          </span>
        </div>
        <IconButton
          icon={<PanelLeft size={17} />}
          tip="Struttura"
          active={ui.outlineOpen}
          onClick={() => setUi({ outlineOpen: !ui.outlineOpen })}
          className="glass"
        />
      </div>

      <div className="toolbar glass">
        <ToolButton
          icon={<Undo2 size={17} />}
          tip="Annulla (Ctrl+Z)"
          disabled={past.length === 0}
          onClick={undo}
        />
        <ToolButton
          icon={<Redo2 size={17} />}
          tip="Ripeti (Ctrl+Shift+Z)"
          disabled={future.length === 0}
          onClick={redo}
        />
        <span className="tool-sep" />

        {LAYOUTS.map((layout) => (
          <ToolButton
            key={layout.id}
            icon={layout.icon}
            label={layout.label}
            tip={layout.hint}
            active={doc.layout === layout.id}
            onClick={() => setLayout(layout.id)}
          />
        ))}
        <span className="tool-sep" />
        <SpreadControl />
        <span className="tool-sep" />

        <ToolButton
          icon={<Plus size={17} />}
          label="Figlio"
          tip="Aggiungi figlio (Tab)"
          onClick={() => addChild()}
        />
        <ToolButton
          icon={<CornerDownRight size={17} />}
          label="Fratello"
          tip="Aggiungi fratello (Enter)"
          onClick={() => addSibling()}
        />
        <ToolButton
          icon={<Trash2 size={16} />}
          tip="Elimina ramo (Canc)"
          danger
          disabled={!selectedId || selectedId === doc.rootId}
          onClick={() => selectedId && deleteNode(selectedId)}
        />
        <span className="tool-sep" />

        <ToolButton
          icon={<Tag size={16} />}
          label="Tag"
          tip="Gestisci i tag"
          active={tagOpen}
          className="tag-toggle"
          onClick={() => {
            setAnimationOpen(false);
            setTagOpen((value) => !value);
          }}
        />
        <ToolButton
          icon={<Clapperboard size={16} />}
          label="Animazione"
          tip="Animazione: crea una sequenza di elementi"
          active={animationOpen}
          className={`animation-toggle ${animationPlaying ? 'is-playing' : ''}`}
          onClick={() => {
            setTagOpen(false);
            setAnimationOpen(!animationOpen);
          }}
        />
        <span className="tool-sep" />

        <Menu label="Tema" icon={<Palette size={16} />} tip="Cambia tema" options={themeOptions} />
        <ToolButton
          icon={<RotateCw size={16} />}
          tip="Auto-orbita"
          active={ui.autoRotate}
          onClick={() => setUi({ autoRotate: !ui.autoRotate })}
        />
        <ToolButton icon={<Maximize2 size={16} />} tip="Adatta alla vista (Ctrl+0)" onClick={fitView} />
      </div>

      <div className="topbar-right">
        <Menu
          iconOnly
          label="File"
          icon={<FileJson size={17} />}
          tip="Importa / esporta JSON"
          align="right"
          options={fileOptions}
        />
        <SearchBox />
        <IconButton
          icon={<PanelRight size={17} />}
          tip="Dettagli"
          active={ui.inspectorOpen}
          onClick={() => setUi({ inspectorOpen: !ui.inspectorOpen })}
        />
        <IconButton
          icon={<Presentation size={17} />}
          tip="Presentazione (P)"
          onClick={() => setUi({ presentation: true })}
        />
        <IconButton
          icon={<HelpCircle size={17} />}
          tip="Scorciatoie (?)"
          onClick={() => setUi({ helpOpen: true })}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="file-input-hidden"
        onChange={onFileChange}
      />

      <TagPanel open={tagOpen} onClose={() => setTagOpen(false)} />
      <AnimationPanel />
    </header>
  );
}
