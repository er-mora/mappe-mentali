import type { MindDoc } from '../types';

export interface FilterView {
  /** True when at least one tag filter is active. */
  active: boolean;
  /** Nodes that carry one of the selected tags. */
  matched: Set<string>;
  /** Parents and direct children of the focused filtered node. */
  related: Set<string>;
  /** Everything that should stay visible while filtering. */
  visible: Set<string>;
  /** The focused filtered node, or null. */
  focusId: string | null;
}

/**
 * Resolves what the tag filter shows on the map.
 *
 * While filtering, only matching nodes are visible. Selecting one of them
 * temporarily lights up its parent chain and its direct children so the
 * branch can be read in context; switching to another filtered node drops
 * the previous context again.
 */
export function filterView(
  doc: MindDoc,
  tagFilter: string[],
  focusId: string | null,
): FilterView {
  const active = tagFilter.length > 0;
  const matched = new Set<string>();

  if (!active) {
    for (const id of Object.keys(doc.nodes)) matched.add(id);
    return { active, matched, related: new Set(), visible: matched, focusId: null };
  }

  for (const [id, node] of Object.entries(doc.nodes)) {
    if (node.tags.some((tag) => tagFilter.includes(tag))) matched.add(id);
  }

  const related = new Set<string>();
  const focus = focusId ? doc.nodes[focusId] : null;
  if (focus && matched.has(focus.id)) {
    let parent = focus.parentId;
    while (parent) {
      related.add(parent);
      parent = doc.nodes[parent]?.parentId ?? null;
    }
    for (const child of focus.children) {
      if (doc.nodes[child]) related.add(child);
    }
  }

  const visible = new Set(matched);
  for (const id of related) visible.add(id);

  return {
    active,
    matched,
    related,
    visible,
    focusId: focus && matched.has(focus.id) ? focus.id : null,
  };
}
