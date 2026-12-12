import { useEffect } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clapperboard,
  Gauge,
  ListOrdered,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useMind } from '../store';
import {
  ANIMATION_SPEED_STEP,
  MAX_ANIMATION_SPEED,
  MIN_ANIMATION_SPEED,
  useAnimation,
} from '../animationStore';

export function AnimationPanel() {
  const doc = useMind((s) => s.doc);
  const selectedId = useMind((s) => s.selectedId);
  const select = useMind((s) => s.select);
  const focusNode = useMind((s) => s.focusNode);
  const showToast = useMind((s) => s.showToast);

  const open = useAnimation((s) => s.open);
  const pick = useAnimation((s) => s.pick);
  const items = useAnimation((s) => s.items);
  const speed = useAnimation((s) => s.speed);
  const playing = useAnimation((s) => s.playing);
  const paused = useAnimation((s) => s.paused);
  const cursor = useAnimation((s) => s.cursor);

  const setOpen = useAnimation((s) => s.setOpen);
  const setPick = useAnimation((s) => s.setPick);
  const addItem = useAnimation((s) => s.addItem);
  const removeItem = useAnimation((s) => s.removeItem);
  const moveItem = useAnimation((s) => s.moveItem);
  const clearItems = useAnimation((s) => s.clearItems);
  const setSpeed = useAnimation((s) => s.setSpeed);
  const play = useAnimation((s) => s.play);
  const pause = useAnimation((s) => s.pause);
  const stop = useAnimation((s) => s.stop);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('.animation-panel') || target.closest('.animation-toggle')) return;
      // While picking, clicks on the map must add elements, not close the panel.
      if (useAnimation.getState().pick) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setPick(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen, setPick]);

  if (!open) return null;

  const total = items.length;
  const position = total > 0 ? Math.min(cursor + 1, total) : 0;
  const totalLabel = total === 1 ? '1 elemento' : `${total} elementi`;
  const canEdit = !playing;
  const selectedInList = Boolean(selectedId && items.includes(selectedId));

  const addSelected = () => {
    if (!selectedId || !doc.nodes[selectedId] || !addItem(selectedId)) return;
    showToast('Elemento aggiunto alla sequenza');
  };

  const togglePick = () => {
    const next = !pick;
    setPick(next);
    if (next) showToast('Clicca sugli elementi della mappa per aggiungerli');
  };

  return (
    <aside
      className="animation-panel glass-strong"
      role="dialog"
      aria-label="Animazione"
    >
      <header className="animation-panel-head">
        <span className="animation-panel-title">
          <Clapperboard size={15} /> Animazione
        </span>
        <div className="animation-panel-head-actions">
          <button
            type="button"
            className="animation-icon-btn"
            title="Svuota la sequenza"
            aria-label="Svuota la sequenza"
            disabled={!canEdit || total === 0}
            onClick={clearItems}
          >
            <Trash2 size={13} />
          </button>
          <button
            type="button"
            className="animation-panel-close"
            aria-label="Chiudi pannello animazione"
            onClick={() => {
              setPick(false);
              setOpen(false);
            }}
          >
            <X size={15} />
          </button>
        </div>
      </header>

      <p className="animation-hint">
        Scegli gli elementi in ordine. Ogni passo li seleziona e li inquadra, mostrando
        anche le note.
      </p>

      <div className="animation-add-row">
        <button
          type="button"
          className={`animation-pick ${pick ? 'is-active' : ''}`}
          aria-pressed={pick}
          disabled={playing}
          onClick={togglePick}
        >
          <MousePointerClick size={15} />
          <span>{pick ? 'Selezione attiva' : 'Seleziona sulla mappa'}</span>
          <span className="animation-pick-led" aria-hidden />
        </button>
        <button
          type="button"
          className="animation-add-selected"
          title="Aggiungi l'elemento selezionato"
          aria-label="Aggiungi l'elemento selezionato"
          disabled={!canEdit || !selectedId || !doc.nodes[selectedId] || selectedInList}
          onClick={addSelected}
        >
          <Plus size={14} />
        </button>
      </div>

      {pick && (
        <p className="animation-pick-hint">
          Clicca gli elementi sulla mappa: verranno aggiunti nell'ordine scelto.
        </p>
      )}

      <div className="animation-list-head">
        <span>
          <ListOrdered size={12} /> Sequenza
        </span>
        <span>{total === 0 ? 'vuota' : totalLabel}</span>
      </div>

      <ul className="animation-list">
        {items.map((id, index) => {
          const node = doc.nodes[id];
          const current = (playing || cursor > 0) && index === cursor;
          return (
            <li key={id} className={`animation-item ${current ? 'is-current' : ''}`}>
              <span className="animation-item-index">{index + 1}</span>
              <button
                type="button"
                className="animation-item-title"
                title={node ? 'Mostra questo elemento' : 'Elemento non più disponibile'}
                disabled={!node || playing}
                onClick={() => {
                  select(id);
                  focusNode(id);
                }}
              >
                {node?.title || 'Elemento eliminato'}
              </button>
              <span className="animation-item-actions">
                <button
                  type="button"
                  title="Sposta su"
                  aria-label="Sposta su"
                  disabled={!canEdit || index === 0}
                  onClick={() => moveItem(id, -1)}
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  title="Sposta giù"
                  aria-label="Sposta giù"
                  disabled={!canEdit || index === total - 1}
                  onClick={() => moveItem(id, 1)}
                >
                  <ArrowDown size={12} />
                </button>
                <button
                  type="button"
                  title="Rimuovi dalla sequenza"
                  aria-label="Rimuovi dalla sequenza"
                  disabled={!canEdit}
                  onClick={() => removeItem(id)}
                >
                  <X size={12} />
                </button>
              </span>
            </li>
          );
        })}
        {total === 0 && (
          <li className="animation-empty">
            Nessun elemento. Attiva “Seleziona sulla mappa”, clicca le card oppure usa
            “+”.
          </li>
        )}
      </ul>

      <div className="animation-speed">
        <div className="animation-speed-head">
          <span>
            <Gauge size={13} /> Velocità
          </span>
          <span className="animation-speed-value">
            {speed.toFixed(1).replace('.', ',')} s
          </span>
        </div>
        <input
          type="range"
          min={MIN_ANIMATION_SPEED}
          max={MAX_ANIMATION_SPEED}
          step={ANIMATION_SPEED_STEP}
          value={speed}
          aria-label="Secondi dedicati a ogni elemento"
          onChange={(event) => setSpeed(Number(event.target.value))}
        />
        <div className="animation-speed-scale">
          <span>Veloce</span>
          <span>Lenta</span>
        </div>
      </div>

      <div className="animation-actions">
        <button
          type="button"
          className="animation-play"
          disabled={total === 0}
          onClick={() => {
            if (playing) {
              pause();
            } else {
              setPick(false);
              play();
            }
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? 'Pausa' : paused ? 'Riprendi' : 'Avvia'}
        </button>
        <button
          type="button"
          className="animation-stop"
          title="Ferma e torna all'inizio"
          aria-label="Ferma e torna all'inizio"
          disabled={!playing && !paused}
          onClick={stop}
        >
          <Square size={13} />
        </button>
      </div>

      <div className="animation-status">
        {playing
          ? `In riproduzione · ${position}/${total}`
          : paused
            ? `In pausa · ${position}/${total}`
            : total > 0
              ? `${totalLabel} ${total === 1 ? 'pronto' : 'pronti'}`
              : 'Aggiungi almeno un elemento'}
      </div>
    </aside>
  );
}
