import { create } from 'zustand';
import type { FocusRequest, LayoutMode, MindDoc, MindNode, ThemeId, UiState } from './types';
import { createDoc, sampleDoc } from './lib/sample';
import { uid } from './lib/id';
import { DEFAULT_SPREAD, MAX_SPREAD, MIN_SPREAD } from './lib/spacing';
import { clampOutlineWidth, loadOutlineWidth, saveOutlineWidth } from './lib/panels';
import { isNodeHidden } from './lib/visibility';

const DOC_KEY = 'orbita.doc.v1';
const SEEN_KEY = 'orbita.seen.v1';
const SPREAD_KEY = 'orbita.spread.v2';

function loadSpread(): number {
  try {
    const raw = localStorage.getItem(SPREAD_KEY);
    if (!raw) return DEFAULT_SPREAD;
    const value = Number(raw);
    if (!Number.isFinite(value)) return DEFAULT_SPREAD;
    return Math.min(MAX_SPREAD, Math.max(MIN_SPREAD, value));
  } catch {
    return DEFAULT_SPREAD;
  }
}

function normalizeDoc(input: MindDoc): MindDoc {
  const nodes: Record<string, MindNode> = {};
  for (const [id, raw] of Object.entries(input.nodes ?? {})) {
    nodes[id] = {
      id,
      parentId: raw.parentId ?? null,
      children: Array.isArray(raw.children) ? raw.children.filter((c) => input.nodes[c]) : [],
      title: typeof raw.title === 'string' ? raw.title : 'Senza titolo',
      note: typeof raw.note === 'string' ? raw.note : undefined,
      collapsed: Boolean(raw.collapsed),
      hidden: Boolean(raw.hidden),
      color: typeof raw.color === 'string' ? raw.color : undefined,
      markers: Array.isArray(raw.markers) ? raw.markers : [],
      tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === 'string') : [],
    };
  }
  const rootId = input.nodes?.[input.rootId] ? input.rootId : Object.keys(nodes)[0] ?? 'root';
  // The central topic is the anchor of the map and can never be hidden.
  if (nodes[rootId]) nodes[rootId].hidden = false;
  return {
    version: 1,
    id: input.id ?? `map-${Date.now().toString(36)}`,
    title: input.title ?? nodes[rootId]?.title ?? 'Mappa',
    rootId,
    nodes,
    layout:
      input.layout === 'orbit' ||
      input.layout === 'tree' ||
      input.layout === 'cube' ||
      input.layout === 'flat'
        ? input.layout
        : 'cone',
    themeId: (['nebula', 'aurora', 'ember', 'daylight'] as ThemeId[]).includes(input.themeId)
      ? input.themeId
      : 'nebula',
    tagColors: typeof input.tagColors === 'object' && input.tagColors ? { ...input.tagColors } : {},
    createdAt: input.createdAt ?? Date.now(),
    updatedAt: input.updatedAt ?? Date.now(),
  };
}

function loadDoc(): MindDoc {
  try {
    const raw = localStorage.getItem(DOC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MindDoc;
      if (parsed && parsed.version === 1 && parsed.nodes?.[parsed.rootId]) {
        return normalizeDoc(parsed);
      }
    }
  } catch {
    /* ignore corrupt storage */
  }
  return sampleDoc();
}

function initialUi(): UiState {
  const width = typeof window === 'undefined' ? 1440 : window.innerWidth;
  return {
    outlineOpen: width >= 1180,
    outlineWidth: loadOutlineWidth(),
    inspectorOpen: width >= 1280,
    helpOpen: false,
    searchOpen: false,
    search: '',
    autoRotate: false,
    presentation: false,
    tagFilter: [],
    filterFocusId: null,
    spread: loadSpread(),
    expandedIds: [],
  };
}

export function hasSeenIntro(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function saveDoc(doc: MindDoc) {
  try {
    localStorage.setItem(DOC_KEY, JSON.stringify(doc));
  } catch {
    /* storage may be full or blocked */
  }
}

const cloneDoc = (doc: MindDoc): MindDoc => structuredClone(doc);

export interface Toast {
  id: number;
  message: string;
}

interface MindStore {
  doc: MindDoc;
  selectedId: string | null;
  hoverId: string | null;
  editingId: string | null;
  editBackup: string;
  past: MindDoc[];
  future: MindDoc[];
  ui: UiState;
  fitToken: number;
  focus: FocusRequest;
  dragging: { id: string; x: number; y: number } | null;
  dropTargetId: string | null;
  toast: Toast | null;

  select: (id: string | null) => void;
  setHover: (id: string | null) => void;
  beginEdit: (id: string) => void;
  setEditing: (id: string | null) => void;
  cancelEdit: () => void;
  setTitle: (id: string, title: string) => void;
  setNote: (id: string, note: string) => void;
  addChild: (parentId?: string | null) => string | null;
  addSibling: (id?: string | null) => string | null;
  duplicateNode: (id: string) => void;
  deleteNode: (id: string) => void;
  moveNode: (id: string, parentId: string) => void;
  toggleCollapse: (id: string) => void;
  setAllCollapsed: (collapsed: boolean) => void;
  toggleHidden: (id: string) => void;
  toggleMarker: (id: string, marker: string) => void;
  setColor: (id: string, color: string | null) => void;
  setLayout: (layout: LayoutMode) => void;
  setTheme: (theme: ThemeId) => void;
  setDocTitle: (title: string) => void;
  setUi: (patch: Partial<UiState>) => void;
  setOutlineWidth: (width: number) => void;
  togglePanel: (key: 'outlineOpen' | 'inspectorOpen') => void;
  toggleTag: (id: string, tag: string) => void;
  removeTag: (tag: string) => void;
  setTagColor: (tag: string, color: string | null) => void;
  toggleTagFilter: (tag: string) => void;
  filterByTag: (tag: string) => void;
  clearTagFilter: () => void;
  setSpread: (spread: number) => void;
  toggleExpandChildren: (id: string) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  fitView: () => void;
  focusNode: (id: string, options?: { keepZoom?: boolean }) => void;
  resetDoc: () => void;
  importDoc: (doc: MindDoc) => void;
  startDrag: (id: string, x: number, y: number) => void;
  updateDrag: (x: number, y: number) => void;
  endDrag: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

export const useMind = create<MindStore>((set, get) => {
  const commit = (mutate: (doc: MindDoc) => void, patch: Partial<MindStore> = {}) => {
    const s = get();
    const next = cloneDoc(s.doc);
    mutate(next);
    next.updatedAt = Date.now();
    set({
      doc: next,
      past: [...s.past.slice(-49), s.doc],
      future: [],
      ...patch,
    });
  };

  const sanitizeSelection = (doc: MindDoc, id: string | null): string | null => {
    if (id && doc.nodes[id]) return id;
    return doc.rootId;
  };

  const doc = loadDoc();

  return {
    doc,
    selectedId: doc.rootId,
    hoverId: null,
    editingId: null,
    editBackup: '',
    past: [],
    future: [],
    ui: initialUi(),
    fitToken: 0,
    focus: null,
    dragging: null,
    dropTargetId: null,
    toast: null,

    select: (id) => {
      if (!id) {
        set({ selectedId: null, editingId: null });
        return;
      }
      const s = get();
      if (!s.doc.nodes[id]) return;
      // Reveal a node hidden inside collapsed ancestors.
      const next = cloneDoc(s.doc);
      let changed = false;
      let parent = next.nodes[id].parentId;
      while (parent) {
        if (next.nodes[parent]?.collapsed) {
          next.nodes[parent].collapsed = false;
          changed = true;
        }
        parent = next.nodes[parent]?.parentId ?? null;
      }
      set({
        selectedId: id,
        ...(changed ? { doc: next } : {}),
        ...(s.ui.tagFilter.length
          ? {
              ui: {
                ...s.ui,
                filterFocusId: next.nodes[id].tags.some((tag) => s.ui.tagFilter.includes(tag))
                  ? id
                  : s.ui.filterFocusId,
              },
            }
          : {}),
        ...(s.editingId && s.editingId !== id ? { editingId: null } : {}),
      });
    },

    setHover: (id) => {
      if (get().hoverId !== id) set({ hoverId: id });
    },

    beginEdit: (id) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node) return;
      if (s.editingId === id) return;
      set({
        past: [...s.past.slice(-49), s.doc],
        future: [],
        selectedId: id,
        editingId: id,
        editBackup: node.title,
      });
    },

    setEditing: (id) => {
      set({ editingId: id, ...(id ? {} : { editBackup: '' }) });
    },

    cancelEdit: () => {
      const s = get();
      const id = s.editingId;
      if (!id) return;
      const next = cloneDoc(s.doc);
      if (next.nodes[id]) next.nodes[id].title = s.editBackup;
      set({ doc: next, editingId: null, editBackup: '' });
    },

    setTitle: (id, title) => {
      const s = get();
      if (!s.doc.nodes[id] || s.doc.nodes[id].title === title) return;
      const next = cloneDoc(s.doc);
      next.nodes[id].title = title;
      if (id === next.rootId) next.title = title;
      next.updatedAt = Date.now();
      set({ doc: next });
    },

    setNote: (id, note) => {
      const s = get();
      if (!s.doc.nodes[id]) return;
      const next = cloneDoc(s.doc);
      next.nodes[id].note = note;
      next.updatedAt = Date.now();
      set({ doc: next });
    },

    addChild: (parentId) => {
      const s = get();
      const pid = parentId ?? s.selectedId ?? s.doc.rootId;
      const parent = s.doc.nodes[pid];
      if (!parent) return null;
      const id = uid();
      const node: MindNode = {
        id,
        parentId: pid,
        children: [],
        title: 'Nuovo ramo',
        markers: [],
        tags: [],
      };
      commit(
        (d) => {
          d.nodes[id] = node;
          d.nodes[pid].children.push(id);
          d.nodes[pid].collapsed = false;
        },
        { selectedId: id, editingId: id, editBackup: node.title },
      );
      return id;
    },

    addSibling: (id) => {
      const s = get();
      const target = id ?? s.selectedId ?? s.doc.rootId;
      const node = s.doc.nodes[target];
      if (!node || !node.parentId) return get().addChild(target);
      return get().addChild(node.parentId);
    },

    duplicateNode: (id) => {
      const s = get();
      const source = s.doc.nodes[id];
      if (!source) return;
      if (id === s.doc.rootId) {
        get().showToast("L'argomento centrale non può essere duplicato");
        return;
      }
      const parentId = source.parentId;
      if (!parentId) return;
      const newRootId = uid();
      const copies: MindNode[] = [];
      const copy = (nodeId: string, parent: string | null, isRoot: boolean): string => {
        const original = s.doc.nodes[nodeId];
        const newId = isRoot ? newRootId : uid();
        const copyNode: MindNode = {
          ...original,
          id: newId,
          parentId: parent,
          children: [],
          markers: [...original.markers],
          // A duplicated branch should appear on the map even when the source
          // was hidden, otherwise the new copy would be invisible too.
          hidden: isRoot ? false : original.hidden,
        };
        copies.push(copyNode);
        for (const child of original.children) {
          copyNode.children.push(copy(child, newId, false));
        }
        return newId;
      };
      copy(id, parentId, true);
      commit(
        (d) => {
          for (const c of copies) d.nodes[c.id] = c;
          const siblings = d.nodes[parentId].children;
          const at = siblings.indexOf(id);
          siblings.splice(at + 1, 0, newRootId);
        },
        { selectedId: newRootId, editingId: null },
      );
      get().showToast('Ramo duplicato');
    },

    deleteNode: (id) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node) return;
      if (id === s.doc.rootId) {
        get().showToast("L'argomento centrale non può essere eliminato");
        return;
      }
      const parentId = node.parentId;
      const toRemove: string[] = [];
      const walk = (nid: string) => {
        toRemove.push(nid);
        for (const c of s.doc.nodes[nid]?.children ?? []) walk(c);
      };
      walk(id);
      const removed = new Set(toRemove);
      commit(
        (d) => {
          for (const rid of toRemove) delete d.nodes[rid];
          if (parentId && d.nodes[parentId]) {
            d.nodes[parentId].children = d.nodes[parentId].children.filter((c) => c !== id);
          }
        },
        {
          selectedId: parentId ?? s.doc.rootId,
          editingId: null,
          hoverId: null,
          ui: {
            ...s.ui,
            expandedIds: s.ui.expandedIds.filter((expandedId) => !removed.has(expandedId)),
          },
        },
      );
    },

    moveNode: (id, parentId) => {
      const s = get();
      if (id === parentId) return;
      const node = s.doc.nodes[id];
      const target = s.doc.nodes[parentId];
      if (!node || !target || id === s.doc.rootId) return;
      let check: string | null = parentId;
      while (check) {
        if (check === id) {
          get().showToast('Non puoi spostare un ramo dentro se stesso');
          return;
        }
        check = s.doc.nodes[check]?.parentId ?? null;
      }
      if (node.parentId === parentId) return;
      commit(
        (d) => {
          if (node.parentId && d.nodes[node.parentId]) {
            d.nodes[node.parentId].children = d.nodes[node.parentId].children.filter((c) => c !== id);
          }
          d.nodes[parentId].children.push(id);
          d.nodes[id].parentId = parentId;
          d.nodes[parentId].collapsed = false;
        },
        { selectedId: id },
      );
      get().showToast(`Spostato in “${target.title}”`);
    },

    toggleCollapse: (id) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node || node.children.length === 0) return;
      const collapsed = !node.collapsed;
      let insideSelection = false;
      let cursor = s.selectedId;
      while (cursor) {
        if (cursor === id) {
          insideSelection = true;
          break;
        }
        cursor = s.doc.nodes[cursor]?.parentId ?? null;
      }
      // Closing a branch also drops the expansions nested inside it: when it
      // is opened again the map should not jump back to an old ring layout.
      const closed = new Set<string>();
      if (collapsed) {
        const walk = (nid: string) => {
          closed.add(nid);
          for (const child of s.doc.nodes[nid]?.children ?? []) walk(child);
        };
        walk(id);
      }
      commit(
        (d) => {
          d.nodes[id].collapsed = collapsed;
        },
        {
          selectedId: collapsed && insideSelection ? id : s.selectedId,
          ...(collapsed
            ? {
                ui: {
                  ...s.ui,
                  expandedIds: s.ui.expandedIds.filter(
                    (expandedId) => !closed.has(expandedId),
                  ),
                },
              }
            : {}),
        },
      );
    },

    setAllCollapsed: (collapsed) => {
      const s = get();
      commit(
        (d) => {
          for (const node of Object.values(d.nodes)) {
            if (node.children.length > 0) node.collapsed = collapsed;
          }
        },
        {
          selectedId: collapsed ? s.doc.rootId : s.selectedId,
          ...(collapsed ? { ui: { ...s.ui, expandedIds: [] } } : {}),
        },
      );
    },

    toggleHidden: (id) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node) return;
      if (id === s.doc.rootId) {
        get().showToast("L'argomento centrale non può essere nascosto");
        return;
      }
      const hidden = isNodeHidden(s.doc, id);

      commit((d) => {
        if (!hidden) {
          d.nodes[id].hidden = true;
          return;
        }
        // Showing the branch also reveals the ancestors that were hiding it
        // and every descendant, so the whole subtree comes back together.
        let cursor: string | null = id;
        while (cursor) {
          const ancestor: MindNode | undefined = d.nodes[cursor];
          if (!ancestor) break;
          ancestor.hidden = false;
          cursor = ancestor.parentId;
        }
        const reveal = (nid: string): void => {
          const branch: MindNode | undefined = d.nodes[nid];
          if (!branch) return;
          branch.hidden = false;
          for (const child of branch.children) reveal(child);
        };
        reveal(id);
      });
    },

    toggleMarker: (id, marker) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node) return;
      const has = node.markers.includes(marker);
      commit((d) => {
        d.nodes[id].markers = has
          ? d.nodes[id].markers.filter((m) => m !== marker)
          : [...d.nodes[id].markers, marker];
      });
    },

    setColor: (id, color) => {
      commit((d) => {
        if (!d.nodes[id]) return;
        if (color) d.nodes[id].color = color;
        else delete d.nodes[id].color;
      });
    },

    toggleTag: (id: string, tag: string) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node || !tag) return;
      const has = node.tags.includes(tag);
      commit((d) => {
        if (!d.nodes[id]) return;
        if (has) d.nodes[id].tags = d.nodes[id].tags.filter((t) => t !== tag);
        else d.nodes[id].tags = [...d.nodes[id].tags, tag];
      });
    },

    removeTag: (tag: string) => {
      if (!tag) return;
      const s = get();
      const inNodes = Object.values(s.doc.nodes).some((node) => node.tags.includes(tag));
      const inColors = Object.prototype.hasOwnProperty.call(s.doc.tagColors, tag);
      if (!inNodes && !inColors) {
        if (s.ui.tagFilter.includes(tag)) {
          set({
            ui: {
              ...s.ui,
              tagFilter: s.ui.tagFilter.filter((t) => t !== tag),
              filterFocusId: null,
            },
          });
        }
        return;
      }
      commit(
        (d) => {
          for (const node of Object.values(d.nodes)) {
            if (node.tags.includes(tag)) node.tags = node.tags.filter((t) => t !== tag);
          }
          delete d.tagColors[tag];
        },
        {
          ui: s.ui.tagFilter.includes(tag)
            ? {
                ...s.ui,
                tagFilter: s.ui.tagFilter.filter((t) => t !== tag),
                filterFocusId: null,
              }
            : s.ui,
        },
      );
    },

    setTagColor: (tag: string, color: string | null) => {
      if (!tag) return;
      commit((d) => {
        if (color) d.tagColors[tag] = color;
        else delete d.tagColors[tag];
      });
    },

    toggleTagFilter: (tag: string) => {
      const s = get();
      const current = s.ui.tagFilter;
      const next = current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag];
      set({ ui: { ...s.ui, tagFilter: next, filterFocusId: null } });
    },

    filterByTag: (tag: string) => {
      const s = get();
      if (!tag) return;
      // A tag click on the map always replaces the current filter set.
      const onlyThis = s.ui.tagFilter.length === 1 && s.ui.tagFilter[0] === tag;
      set({
        ui: {
          ...s.ui,
          tagFilter: onlyThis ? [] : [tag],
          filterFocusId: null,
        },
      });
    },

    clearTagFilter: () => {
      const s = get();
      if (s.ui.tagFilter.length || s.ui.filterFocusId) {
        set({ ui: { ...s.ui, tagFilter: [], filterFocusId: null } });
      }
    },

    setSpread: (spread) => {
      const s = get();
      const value = Math.min(MAX_SPREAD, Math.max(MIN_SPREAD, spread));
      if (Math.abs(value - s.ui.spread) < 0.001) return;
      try {
        localStorage.setItem(SPREAD_KEY, String(value));
      } catch {
        /* ignore storage errors */
      }
      set({
        ui: { ...s.ui, spread: value },
        fitToken: s.fitToken + 1,
      });
    },

    setOutlineWidth: (width) => {
      const s = get();
      const value = clampOutlineWidth(width);
      if (Math.abs(value - s.ui.outlineWidth) < 0.5) return;
      saveOutlineWidth(value);
      set({ ui: { ...s.ui, outlineWidth: value } });
    },

    toggleExpandChildren: (id) => {
      const s = get();
      const node = s.doc.nodes[id];
      if (!node || node.children.length === 0) return;
      if (node.collapsed) get().toggleCollapse(id);
      const state = get();
      const has = state.ui.expandedIds.includes(id);
      set({
        ui: {
          ...state.ui,
          expandedIds: has
            ? state.ui.expandedIds.filter((expandedId) => expandedId !== id)
            : [...state.ui.expandedIds, id],
        },
      });
      // Expanding re-frames the branch so children are readable no matter
      // which zoom level the map had before. Reducing keeps the current zoom.
      get().focusNode(id, { keepZoom: has });
    },

    setLayout: (layout) => {
      const s = get();
      if (s.doc.layout === layout) return;
      commit((d) => {
        d.layout = layout;
      });
      set({ fitToken: s.fitToken + 1 });
    },

    setTheme: (theme) => {
      const s = get();
      if (s.doc.themeId === theme) return;
      commit((d) => {
        d.themeId = theme;
      });
    },

    setDocTitle: (title) => {
      const s = get();
      if (s.doc.title === title) return;
      const next = cloneDoc(s.doc);
      next.title = title;
      next.updatedAt = Date.now();
      set({ doc: next });
    },

    setUi: (patch) => {
      const s = get();
      const refit =
        'outlineOpen' in patch || 'inspectorOpen' in patch || 'presentation' in patch;
      set({
        ui: { ...s.ui, ...patch },
        ...(refit ? { fitToken: s.fitToken + 1 } : {}),
      });
    },

    togglePanel: (key) => {
      const s = get();
      set({
        ui: { ...s.ui, [key]: !s.ui[key] },
        fitToken: s.fitToken + 1,
      });
    },

    pushHistory: () => {
      const s = get();
      set({ past: [...s.past.slice(-49), s.doc], future: [] });
    },

    undo: () => {
      const s = get();
      if (s.past.length === 0) return;
      const previous = s.past[s.past.length - 1];
      set({
        doc: previous,
        past: s.past.slice(0, -1),
        future: [s.doc, ...s.future].slice(0, 50),
        selectedId: sanitizeSelection(previous, s.selectedId),
        editingId: null,
      });
    },

    redo: () => {
      const s = get();
      if (s.future.length === 0) return;
      const next = s.future[0];
      set({
        doc: next,
        past: [...s.past, s.doc].slice(-50),
        future: s.future.slice(1),
        selectedId: sanitizeSelection(next, s.selectedId),
        editingId: null,
      });
    },

    fitView: () => {
      set({ fitToken: get().fitToken + 1 });
    },

    focusNode: (id, options) => {
      if (!get().doc.nodes[id]) return;
      set({
        selectedId: id,
        focus: { id, token: Date.now(), keepZoom: options?.keepZoom },
      });
    },

    resetDoc: () => {
      const next = createDoc('Nuova mappa');
      set({
        doc: next,
        selectedId: next.rootId,
        editingId: null,
        hoverId: null,
        past: [],
        future: [],
        fitToken: get().fitToken + 1,
        focus: null,
      });
      get().showToast('Nuova mappa creata');
    },

    importDoc: (input) => {
      const next = normalizeDoc(input);
      set({
        doc: next,
        selectedId: next.rootId,
        editingId: null,
        hoverId: null,
        past: [],
        future: [],
        fitToken: get().fitToken + 1,
      });
      get().showToast('Mappa importata');
    },

    startDrag: (id, x, y) => {
      set({ dragging: { id, x, y }, dropTargetId: null });
    },

    updateDrag: (x, y) => {
      const s = get();
      if (!s.dragging) return;
      const dragged = s.dragging.id;
      const forbidden = new Set<string>([dragged]);
      let walk = (nid: string) => {
        for (const c of s.doc.nodes[nid]?.children ?? []) {
          forbidden.add(c);
          walk(c);
        }
      };
      walk(dragged);
      const elements = document.elementsFromPoint(x, y);
      let target: string | null = null;
      for (const el of elements) {
        const card = (el as HTMLElement).closest?.('[data-node-id]') as HTMLElement | null;
        if (card?.dataset.nodeId) {
          target = card.dataset.nodeId;
          break;
        }
      }
      if (target && forbidden.has(target)) target = null;
      set({
        dragging: { id: dragged, x, y },
        dropTargetId: target,
      });
    },

    endDrag: () => {
      const s = get();
      const drag = s.dragging;
      const target = s.dropTargetId;
      set({ dragging: null, dropTargetId: null });
      if (drag && target) get().moveNode(drag.id, target);
    },

    showToast: (message) => {
      set({ toast: { id: Date.now(), message } });
    },

    clearToast: () => {
      set({ toast: null });
    },
  };
});

export function useTheme() {
  const themeId = useMind((s) => s.doc.themeId);
  return themeId;
}
