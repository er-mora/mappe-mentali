import type { MindDoc } from '../types';
import type { Theme } from './themes';

/** Resolved colour for every node: explicit override, inherited branch colour, or root accent. */
export function colorMap(doc: MindDoc, theme: Theme): Map<string, string> {
  const map = new Map<string, string>();
  const root = doc.nodes[doc.rootId];
  if (!root) return map;
  map.set(root.id, theme.accent);

  const assign = (id: string, inherited: string) => {
    const node = doc.nodes[id];
    if (!node) return;
    const color = node.color ?? inherited;
    map.set(id, color);
    for (const child of node.children) assign(child, color);
  };

  root.children.forEach((child, index) => {
    assign(child, theme.palette[index % theme.palette.length]);
  });

  return map;
}
