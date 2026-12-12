import type { MindDoc } from '../types';

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'orbita-mappa'
  );
}

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

interface SaveFileHandle {
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

type SaveFilePicker = (options?: {
  suggestedName?: string;
  types?: Array<{ description?: string; accept: Record<string, string[]> }>;
}) => Promise<SaveFileHandle>;

/**
 * Ask the browser where to save the file and write it there when the
 * File System Access API is available (Chrome/Edge). Firefox and Safari
 * fall back to the normal download, which goes to the browser's folder.
 *
 * Returns false only when the user cancels the save dialog.
 */
export async function saveJsonFile(filename: string, content: string): Promise<boolean> {
  const picker = (window as Window & { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker;
  if (typeof picker === 'function') {
    try {
      const handle = await picker({
        suggestedName: filename,
        types: [{ description: 'File JSON', accept: { 'application/json': ['.json'] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return true;
    } catch (error) {
      if ((error as { name?: string }).name === 'AbortError') return false;
      // If the picker is blocked (e.g. unsupported context), use a download.
    }
  }
  downloadFile(filename, content, 'application/json');
  return true;
}

/** Serialize a document as pretty-printed JSON for export. */
export function docToJson(doc: MindDoc): string {
  return JSON.stringify(doc, null, 2);
}

/** Parse and minimally validate a JSON document imported by the user. */
export function parseDocJson(text: string): MindDoc {
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Il file non contiene un oggetto JSON');
  }
  const candidate = parsed as { nodes?: unknown; rootId?: unknown };
  if (
    !candidate.nodes ||
    typeof candidate.nodes !== 'object' ||
    Array.isArray(candidate.nodes) ||
    Object.keys(candidate.nodes).length === 0
  ) {
    throw new Error('Il file non contiene nodi validi');
  }
  if (candidate.rootId !== undefined && typeof candidate.rootId !== 'string') {
    throw new Error('rootId non valido');
  }
  for (const node of Object.values(candidate.nodes)) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      throw new Error('Il file contiene un nodo non valido');
    }
  }
  return parsed as MindDoc;
}

export function docToMarkdown(doc: MindDoc): string {
  const lines: string[] = [`# ${doc.title}`, ''];
  const walk = (id: string, depth: number) => {
    const node = doc.nodes[id];
    if (!node) return;
    const marker = node.markers.length > 0 ? ` ${node.markers.join(' ')}` : '';
    lines.push(`${'  '.repeat(depth)}- ${node.title}${marker}`);
    if (node.note) {
      lines.push(`${'  '.repeat(depth + 1)}> ${node.note.replace(/\n+/g, ' ')}`);
    }
    for (const child of node.children) walk(child, depth + 1);
  };
  walk(doc.rootId, 0);
  lines.push('', '---', 'Generato con Orbita — mappe mentali 3D');
  return lines.join('\n');
}
