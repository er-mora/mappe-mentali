export type LayoutMode = 'cone' | 'orbit' | 'tree' | 'cube' | 'flat';

export type ThemeId = 'nebula' | 'aurora' | 'ember' | 'daylight';

export interface MindNode {
  id: string;
  parentId: string | null;
  children: string[];
  title: string;
  note?: string;
  collapsed?: boolean;
  /** When true the node and its whole subtree are hidden from the map. */
  hidden?: boolean;
  /** Explicit branch colour override. When missing the node inherits its main branch colour. */
  color?: string;
  markers: string[];
  /** Associative tags. Nodes sharing a tag are linked by a tag edge. */
  tags: string[];
}

export interface MindDoc {
  version: 1;
  id: string;
  title: string;
  rootId: string;
  nodes: Record<string, MindNode>;
  layout: LayoutMode;
  themeId: ThemeId;
  /** Per-tag colour overrides used for tag edges and filter chips. */
  tagColors: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}

export type FocusRequest = { id: string; token: number; keepZoom?: boolean } | null;

export interface UiState {
  outlineOpen: boolean;
  /** Width of the Structure panel in pixels (resizable). */
  outlineWidth: number;
  inspectorOpen: boolean;
  helpOpen: boolean;
  searchOpen: boolean;
  search: string;
  autoRotate: boolean;
  presentation: boolean;
  /** Tags currently selected in the multi-selection filter. */
  tagFilter: string[];
  /** Filtered node whose parents and children are temporarily revealed. */
  filterFocusId: string | null;
  /** Global spacing multiplier between branches (0.75 – 2.2). */
  spread: number;
  /** Nodes whose children are locally spread out from the Inspector. */
  expandedIds: string[];
}
