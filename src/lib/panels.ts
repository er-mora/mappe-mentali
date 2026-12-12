/** Width range for the resizable Structure panel. */
export const MIN_OUTLINE_WIDTH = 240;
export const MAX_OUTLINE_WIDTH = 640;
export const DEFAULT_OUTLINE_WIDTH = 288;

const OUTLINE_WIDTH_KEY = 'orbita.outline.width.v1';
const OUTLINE_VIEW_KEY = 'orbita.outline.view.v1';

export type OutlineView = 'elements' | 'tags';

/** Largest width the panel can take on the current viewport. */
export function maxOutlineWidth(): number {
  if (typeof window === 'undefined') return MAX_OUTLINE_WIDTH;
  return Math.max(MIN_OUTLINE_WIDTH, Math.min(MAX_OUTLINE_WIDTH, window.innerWidth - 48));
}

export function clampOutlineWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_OUTLINE_WIDTH;
  return Math.round(Math.min(maxOutlineWidth(), Math.max(MIN_OUTLINE_WIDTH, width)));
}

export function loadOutlineWidth(): number {
  try {
    const raw = localStorage.getItem(OUTLINE_WIDTH_KEY);
    if (!raw) return DEFAULT_OUTLINE_WIDTH;
    return clampOutlineWidth(Number(raw));
  } catch {
    return DEFAULT_OUTLINE_WIDTH;
  }
}

export function saveOutlineWidth(width: number): void {
  try {
    localStorage.setItem(OUTLINE_WIDTH_KEY, String(clampOutlineWidth(width)));
  } catch {
    /* ignore storage errors */
  }
}

export function loadOutlineView(): OutlineView {
  try {
    return localStorage.getItem(OUTLINE_VIEW_KEY) === 'tags' ? 'tags' : 'elements';
  } catch {
    return 'elements';
  }
}

export function saveOutlineView(view: OutlineView): void {
  try {
    localStorage.setItem(OUTLINE_VIEW_KEY, view);
  } catch {
    /* ignore storage errors */
  }
}
