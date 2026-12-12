import type { MindDoc } from '../types';
import type { Theme } from './themes';

/**
 * Every tag known to the document: tags registered in the anagrafica
 * (stored as colour entries) plus tags assigned to nodes by older documents.
 */
export function allTags(doc: MindDoc): string[] {
  const set = new Set<string>(Object.keys(doc.tagColors));
  for (const node of Object.values(doc.nodes)) {
    for (const tag of node.tags) set.add(tag);
  }
  return Array.from(set);
}

/** Stable fallback colour for a tag that has no explicit override. */
export function fallbackTagColor(tag: string, theme: Theme): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  }
  return theme.palette[hash % theme.palette.length];
}

/** Resolved colour for a tag: anagrafica override or stable fallback. */
export function tagColor(doc: MindDoc, theme: Theme, tag: string): string {
  return doc.tagColors[tag] ?? fallbackTagColor(tag, theme);
}

/** How many nodes currently use a tag. */
export function tagUsage(doc: MindDoc, tag: string): number {
  let count = 0;
  for (const node of Object.values(doc.nodes)) {
    if (node.tags.includes(tag)) count += 1;
  }
  return count;
}
