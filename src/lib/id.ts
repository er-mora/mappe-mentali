let counter = 0;

/** Short, collision-resistant id. */
export function uid(prefix = 'n'): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 7)}${counter.toString(36)}`;
}
