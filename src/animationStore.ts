import { create } from 'zustand';

export const MIN_ANIMATION_SPEED = 1;
export const MAX_ANIMATION_SPEED = 8;
export const ANIMATION_SPEED_STEP = 0.5;
export const DEFAULT_ANIMATION_SPEED = 3;

interface AnimationStore {
  /** Whether the dedicated panel is visible. */
  open: boolean;
  /** When true, clicking a card on the map appends it to the sequence. */
  pick: boolean;
  /** Node ids in playback order. */
  items: string[];
  /** Seconds spent on each element. */
  speed: number;
  playing: boolean;
  /** True after a pause, so the UI can offer “Riprendi” even on the first step. */
  paused: boolean;
  cursor: number;

  setOpen: (open: boolean) => void;
  setPick: (pick: boolean) => void;
  addItem: (id: string) => boolean;
  removeItem: (id: string) => void;
  moveItem: (id: string, direction: -1 | 1) => void;
  clearItems: () => void;
  setSpeed: (speed: number) => void;
  play: () => void;
  pause: () => void;
  stop: () => void;
}

const clampSpeed = (speed: number) =>
  Math.min(MAX_ANIMATION_SPEED, Math.max(MIN_ANIMATION_SPEED, speed));

export const useAnimation = create<AnimationStore>((set, get) => ({
  open: false,
  pick: false,
  items: [],
  speed: DEFAULT_ANIMATION_SPEED,
  playing: false,
  paused: false,
  cursor: 0,

  setOpen: (open) => {
    set(open ? { open } : { open, pick: false });
  },

  setPick: (pick) => {
    if (get().playing && pick) return;
    set({ pick });
  },

  addItem: (id) => {
    const { items, playing } = get();
    if (playing || !id || items.includes(id)) return false;
    set({ items: [...items, id] });
    return true;
  },

  removeItem: (id) => {
    const { items, cursor, playing } = get();
    if (playing) return;
    const index = items.indexOf(id);
    if (index < 0) return;
    const next = items.filter((item) => item !== id);
    let nextCursor = cursor;
    if (index < cursor) nextCursor -= 1;
    if (nextCursor >= next.length) nextCursor = Math.max(0, next.length - 1);
    set({
      items: next,
      cursor: nextCursor,
      ...(next.length === 0 ? { paused: false } : {}),
    });
  },

  moveItem: (id, direction) => {
    const { items, playing } = get();
    if (playing) return;
    const index = items.indexOf(id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    set({ items: next });
  },

  clearItems: () => {
    if (get().playing) return;
    set({ items: [], cursor: 0, paused: false });
  },

  setSpeed: (speed) => {
    if (!Number.isFinite(speed)) return;
    set({ speed: clampSpeed(speed) });
  },

  play: () => {
    const { items, cursor, playing } = get();
    if (playing || items.length === 0) return;
    set({
      playing: true,
      paused: false,
      cursor: cursor >= items.length ? 0 : cursor,
    });
  },

  pause: () => {
    if (get().playing) set({ playing: false, paused: true });
  },

  stop: () => {
    set({ playing: false, paused: false, cursor: 0 });
  },
}));
