import { useEffect, useMemo } from 'react';
import { useMind, saveDoc } from './store';
import { getTheme, themeCssVars } from './lib/themes';
import { computeLayout } from './lib/layout';
import { useKeyboard } from './hooks/useKeyboard';
import { MindScene } from './components/MindScene';
import { NodeOverlay } from './components/NodeOverlay';
import { FlatScene } from './components/FlatScene';
import { AnimationRunner } from './components/AnimationRunner';
import { TopBar } from './components/TopBar';
import { OutlinePanel } from './components/OutlinePanel';
import { Inspector } from './components/Inspector';
import {
  BottomBar,
  DragGhost,
  HelpModal,
  PresentationExit,
  Toast,
} from './components/Overlays';

export default function App() {
  const doc = useMind((s) => s.doc);
  const ui = useMind((s) => s.ui);
  const theme = getTheme(doc.themeId);
  const layout = useMemo(
    () => computeLayout(doc, theme, { spread: ui.spread, expanded: ui.expandedIds }),
    [doc, theme, ui.spread, ui.expandedIds],
  );
  useKeyboard();

  useEffect(() => {
    const timer = setTimeout(() => saveDoc(doc), 350);
    return () => clearTimeout(timer);
  }, [doc]);

  useEffect(() => {
    document.title = `${doc.title || 'Mappa'} · Orbita`;
  }, [doc.title]);

  useEffect(() => {
    const save = () => saveDoc(useMind.getState().doc);
    window.addEventListener('beforeunload', save);
    return () => window.removeEventListener('beforeunload', save);
  }, []);

  return (
    <div
      className="app"
      style={themeCssVars(theme)}
      data-theme={theme.id}
      data-presentation={ui.presentation ? 'true' : undefined}
    >
      <div className="canvas-wrap" onContextMenu={(e) => e.preventDefault()}>
        {doc.layout === 'flat' ? (
          <FlatScene layout={layout} />
        ) : (
          <>
            <MindScene layout={layout} theme={theme} />
            <NodeOverlay layout={layout} />
          </>
        )}
      </div>
      <div className="vignette" aria-hidden />

      <AnimationRunner />
      {!ui.presentation && <TopBar />}
      {!ui.presentation && ui.outlineOpen && <OutlinePanel />}
      {!ui.presentation && ui.inspectorOpen && <Inspector />}
      {!ui.presentation && <BottomBar />}
      {ui.presentation && <PresentationExit />}

      <HelpModal />
      <Toast />
      <DragGhost />
    </div>
  );
}
