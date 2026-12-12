import { useEffect } from 'react';
import { useMind } from '../store';

export function useKeyboard() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const s = useMind.getState();
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target?.closest?.('input, textarea, [contenteditable="true"]'));
      const control = Boolean(target?.closest?.('button, a, select, [role="button"]'));
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key;
      const lower = key.toLowerCase();

      if (typing) {
        if (key === 'Escape') (target as HTMLElement).blur();
        return;
      }

      if (mod) {
        if (lower === 'z') {
          event.preventDefault();
          if (event.shiftKey) s.redo();
          else s.undo();
          return;
        }
        if (lower === 'y') {
          event.preventDefault();
          s.redo();
          return;
        }
        if (lower === 'd') {
          event.preventDefault();
          if (s.selectedId) s.duplicateNode(s.selectedId);
          return;
        }
        if (lower === 'f') {
          event.preventDefault();
          s.setUi({ searchOpen: true });
          return;
        }
        if (key === '0') {
          event.preventDefault();
          s.fitView();
          return;
        }
        if (lower === 's') {
          event.preventDefault();
          s.showToast('La mappa è salvata automaticamente');
          return;
        }
      }

      if (key === 'Escape') {
        if (s.ui.helpOpen) {
          s.setUi({ helpOpen: false });
          return;
        }
        if (s.ui.presentation) {
          s.setUi({ presentation: false });
          return;
        }
        if (s.ui.searchOpen) {
          s.setUi({ searchOpen: false, search: '' });
          return;
        }
        if (s.editingId) {
          s.setEditing(null);
          return;
        }
        s.select(null);
        return;
      }

      if (key === '?') {
        event.preventDefault();
        s.setUi({ helpOpen: true });
        return;
      }

      if (control) return;

      if (key === 'Tab') {
        event.preventDefault();
        if (!event.repeat) s.addChild();
        return;
      }
      if (key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) s.addSibling();
        return;
      }
      if (key === 'F2') {
        event.preventDefault();
        if (s.selectedId) s.beginEdit(s.selectedId);
        return;
      }
      if (key === 'Delete' || key === 'Backspace') {
        event.preventDefault();
        if (s.selectedId) s.deleteNode(s.selectedId);
        return;
      }
      if (key === ' ') {
        event.preventDefault();
        if (!event.repeat && s.selectedId) s.toggleCollapse(s.selectedId);
        return;
      }
      if (lower === 'p' && !event.altKey) {
        s.setUi({ presentation: !s.ui.presentation });
        return;
      }
      if (lower === 'f') {
        if (s.selectedId) s.focusNode(s.selectedId);
        return;
      }
      if (key === '1' || key === '2' || key === '3' || key === '4' || key === '5') {
        s.setLayout(
          key === '1'
            ? 'cone'
            : key === '2'
              ? 'orbit'
              : key === '3'
                ? 'tree'
                : key === '4'
                  ? 'cube'
                  : 'flat',
        );
        return;
      }

      if (key.startsWith('Arrow')) {
        event.preventDefault();
        const sel = s.selectedId ?? s.doc.rootId;
        const node = s.doc.nodes[sel];
        if (!node) return;
        if (key === 'ArrowLeft') {
          if (node.parentId) s.select(node.parentId);
          return;
        }
        if (key === 'ArrowRight') {
          if (node.children.length > 0) {
            if (node.collapsed) s.toggleCollapse(sel);
            else s.select(node.children[0]);
          }
          return;
        }
        const siblings = node.parentId
          ? (s.doc.nodes[node.parentId]?.children ?? [])
          : [s.doc.rootId];
        const index = siblings.indexOf(sel);
        if (index === -1) return;
        const delta = key === 'ArrowDown' ? 1 : -1;
        const next = Math.max(0, Math.min(siblings.length - 1, index + delta));
        if (next !== index) s.select(siblings[next]);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
