import type { MindDoc } from '../types';

/**
 * Ids of every node that is not visible on the map because itself or one of
 * its ancestors has been hidden. The root is always visible.
 */
export function hiddenNodeIds(doc: MindDoc): Set<string> {
  const hidden = new Set<string>();

  const walk = (id: string, inherited: boolean) => {
    const node = doc.nodes[id];
    if (!node) return;
    const isHidden = inherited || Boolean(node.hidden);
    if (isHidden) hidden.add(id);
    for (const child of node.children) walk(child, isHidden);
  };

  walk(doc.rootId, false);
  return hidden;
}

/** True when the node is hidden directly or through one of its ancestors. */
export function isNodeHidden(doc: MindDoc, id: string | null | undefined): boolean {
  let cursor = id ?? null;
  while (cursor) {
    const node = doc.nodes[cursor];
    if (!node) return false;
    if (node.hidden) return true;
    cursor = node.parentId;
  }
  return false;
}
