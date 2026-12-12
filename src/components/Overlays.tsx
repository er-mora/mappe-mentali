import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Command,
  Database,
  ExternalLink,
  Keyboard,
  LayoutGrid,
  MousePointer2,
  Move3d,
  Play,
  Plus,
  Search,
  Sparkles,
  Tags,
  X,
} from 'lucide-react';
import { useMind } from '../store';
import { Kbd } from './ui';

const GUIDE_TABS = [
  { id: 'basi', label: 'Basi', icon: BookOpen },
  { id: 'organizzare', label: 'Organizzare', icon: Tags },
  { id: 'presentare', label: 'Presentare', icon: Play },
  { id: 'dati', label: 'Dati', icon: Database },
] as const;

type GuideTab = (typeof GUIDE_TABS)[number]['id'];

export function HelpModal() {
  const open = useMind((s) => s.ui.helpOpen);
  const setUi = useMind((s) => s.setUi);
  const [tab, setTab] = useState<GuideTab>('basi');

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUi({ helpOpen: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setUi]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onPointerDown={() => setUi({ helpOpen: false })}>
      <div
        className="modal glass-strong"
        role="dialog"
        aria-modal="true"
        aria-label="Guida di Orbita"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <span className="modal-eyebrow">
              <Sparkles size={13} /> Guida
            </span>
            <h2>Come funziona Orbita</h2>
            <p>Muovi lo spazio, costruisci i rami, racconta le idee.</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={() => setUi({ helpOpen: false })}
            aria-label="Chiudi"
          >
            <X size={17} />
          </button>
        </header>

        <div className="guide-tabs" role="tablist" aria-label="Sezioni della guida">
          {GUIDE_TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                aria-controls={`guide-${item.id}`}
                className={`guide-tab ${tab === item.id ? 'is-active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'basi' && (
          <div className="guide-panel" id="guide-basi" role="tabpanel">
            <div className="help-grid">
              <section className="help-card">
                <h3>
                  <Move3d size={15} /> Naviga
                </h3>
                <ul>
                  <li>
                    <span>Orbita la camera</span>
                    <span className="keys">
                      <Kbd>trascina</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Zoom</span>
                    <span className="keys">
                      <Kbd>scroll</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Sposta la vista</span>
                    <span className="keys">
                      <Kbd>tasto destro</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Centra il nodo</span>
                    <span className="keys">
                      <Kbd>F</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Adatta tutto</span>
                    <span className="keys">
                      <Kbd>Ctrl</Kbd> <Kbd>0</Kbd>
                    </span>
                  </li>
                </ul>
              </section>

              <section className="help-card">
                <h3>
                  <Plus size={15} /> Costruisci
                </h3>
                <ul>
                  <li>
                    <span>Nuovo ramo figlio</span>
                    <span className="keys">
                      <Kbd>Tab</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Nuovo fratello</span>
                    <span className="keys">
                      <Kbd>Enter</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Rinomina</span>
                    <span className="keys">
                      <Kbd>F2</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Comprimi / espandi</span>
                    <span className="keys">
                      <Kbd>Spazio</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Elimina ramo</span>
                    <span className="keys">
                      <Kbd>Canc</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Sposta un ramo</span>
                    <span className="keys">
                      <Kbd>trascina</Kbd>
                    </span>
                  </li>
                </ul>
              </section>

              <section className="help-card">
                <h3>
                  <Keyboard size={15} /> Vista e storia
                </h3>
                <ul>
                  <li>
                    <span>Cono · Orbita · Albero · Cubo · 2D</span>
                    <span className="keys">
                      <Kbd>1</Kbd> <Kbd>2</Kbd> <Kbd>3</Kbd> <Kbd>4</Kbd> <Kbd>5</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Annulla / ripeti</span>
                    <span className="keys">
                      <Kbd>Ctrl</Kbd> <Kbd>Z</Kbd> / <Kbd>Ctrl</Kbd> <Kbd>⇧</Kbd> <Kbd>Z</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Duplica ramo</span>
                    <span className="keys">
                      <Kbd>Ctrl</Kbd> <Kbd>D</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Cerca</span>
                    <span className="keys">
                      <Kbd>Ctrl</Kbd> <Kbd>F</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Presentazione</span>
                    <span className="keys">
                      <Kbd>P</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Questa guida</span>
                    <span className="keys">
                      <Kbd>?</Kbd>
                    </span>
                  </li>
                </ul>
              </section>
            </div>

            <div className="modal-tip">
              <MousePointer2 size={14} />
              <span>
                Trascina un nodo su un altro per riorganizzare il ramo. Tutto viene salvato
                automaticamente nel browser.
              </span>
            </div>
          </div>
        )}

        {tab === 'organizzare' && (
          <div className="guide-panel" id="guide-organizzare" role="tabpanel">
            <div className="help-grid">
              <section className="help-card">
                <h3>
                  <Tags size={15} /> Tag e filtri
                </h3>
                <ul className="guide-list">
                  <li>
                    <b>Crea un tag</b> dal pannello Tag. Il nome diventa minuscolo e gli spazi
                    diventano trattini.
                  </li>
                  <li>
                    <b>Assegna i tag</b> dal pannello Dettagli. I nodi che condividono un tag
                    sono collegati da linee colorate.
                  </li>
                  <li>
                    <b>Filtra</b> selezionando uno o più tag: la mappa mostra i nodi che hanno
                    almeno uno dei tag scelti.
                  </li>
                  <li>
                    Il <b>cestino</b> elimina il tag da tutti i nodi. Il colore si cambia dal
                    chip del tag.
                  </li>
                </ul>
              </section>

              <section className="help-card">
                <h3>
                  <Search size={15} /> Ricerca e Struttura
                </h3>
                <ul className="guide-list">
                  <li>
                    <b>Ctrl+F</b> cerca titoli e note sulla mappa, evidenzia i risultati ma non
                    sposta la camera.
                  </li>
                  <li>
                    La ricerca nella <b>Struttura</b> include anche i tag ed espande il percorso
                    dei risultati.
                  </li>
                  <li>
                    Nella Struttura puoi <b>ridimensionare</b> il pannello, passare da Elementi
                    a Tag e nascondere i rami con l'occhio.
                  </li>
                </ul>
              </section>

              <section className="help-card">
                <h3>
                  <LayoutGrid size={15} /> Spazio e pannelli
                </h3>
                <ul className="guide-list">
                  <li>
                    Il cursore <b>Spaziatura</b> allontana o avvicina i rami (75%–220%). Doppio
                    clic riporta a 100%.
                  </li>
                  <li>
                    <b>Dettagli</b> raccoglie breadcrumb, note, marker, colore del ramo, tag e
                    azioni come duplica, focus, espandi, nascondi ed elimina.
                  </li>
                  <li>
                    Su schermi stretti i pannelli si aprono dai pulsanti in alto.
                  </li>
                </ul>
              </section>
            </div>
          </div>
        )}

        {tab === 'presentare' && (
          <div className="guide-panel" id="guide-presentare" role="tabpanel">
            <div className="help-grid">
              <section className="help-card">
                <h3>
                  <Play size={15} /> Animazione
                </h3>
                <ol className="guide-steps">
                  <li>Seleziona un nodo e apri <b>Animazione</b>.</li>
                  <li>Aggiungi gli elementi nell'ordine in cui vuoi mostrarli.</li>
                  <li>Regola la velocità: da 1 a 8 secondi per elemento, 3 di default.</li>
                  <li>Avvia la sequenza: la mappa si sposta da un elemento al successivo.</li>
                </ol>
                <p className="guide-small">
                  La sequenza non viene salvata tra una sessione e l'altra.
                </p>
              </section>

              <section className="help-card">
                <h3>
                  <Sparkles size={15} /> Presentazione
                </h3>
                <ol className="guide-steps">
                  <li>Premi <b>P</b> o il pulsante Presentazione: l'interfaccia scompare.</li>
                  <li>Trascina per orbitare, usa lo scroll per lo zoom.</li>
                  <li>Premi <b>Esc</b> o il pulsante Esci per tornare all'editor.</li>
                </ol>
              </section>

              <section className="help-card">
                <h3>
                  <Keyboard size={15} /> Scorciatoie utili
                </h3>
                <ul>
                  <li>
                    <span>Avvia presentazione</span>
                    <span className="keys">
                      <Kbd>P</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Esci</span>
                    <span className="keys">
                      <Kbd>Esc</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Centra il nodo</span>
                    <span className="keys">
                      <Kbd>F</Kbd>
                    </span>
                  </li>
                  <li>
                    <span>Adatta la vista</span>
                    <span className="keys">
                      <Kbd>Ctrl</Kbd> <Kbd>0</Kbd>
                    </span>
                  </li>
                </ul>
              </section>
            </div>

            <div className="guide-note">
              <CheckCircle2 size={14} />
              <span>
                Prima di presentare adatta la vista con <b>Ctrl+0</b>, regola la spaziatura e
                comprimi i rami che non servono. Controlla che i filtri non nascondano nodi.
              </span>
            </div>
          </div>
        )}

        {tab === 'dati' && (
          <div className="guide-panel" id="guide-dati" role="tabpanel">
            <div className="help-grid">
              <section className="help-card">
                <h3>
                  <Database size={15} /> Salvataggio
                </h3>
                <ul className="guide-list">
                  <li>
                    Ogni modifica viene salvata automaticamente dopo circa <b>350 ms</b> nel
                    browser.
                  </li>
                  <li>Non ci sono account, server o sincronizzazione tra dispositivi.</li>
                  <li>
                    I dati sono legati all'indirizzo del sito: cambiando dominio o percorso, la
                    mappa precedente non è più visibile.
                  </li>
                </ul>
              </section>

              <section className="help-card">
                <h3>
                  <Command size={15} /> Backup e trasferimento
                </h3>
                <ul className="guide-list">
                  <li>
                    <b>File → Esporta JSON</b> scarica una copia completa della mappa.
                  </li>
                  <li>
                    <b>File → Importa JSON</b> sostituisce la mappa corrente: esporta prima se
                    vuoi conservarla.
                  </li>
                  <li>
                    Per usare la stessa mappa su un altro browser o computer, importa il file
                    JSON.
                  </li>
                </ul>
              </section>

              <section className="help-card">
                <h3>
                  <CheckCircle2 size={15} /> Limiti e privacy
                </h3>
                <ul className="guide-list">
                  <li>
                    <b>localStorage</b> ha un limite tipico di circa 5 MB: esporta backup
                    regolari.
                  </li>
                  <li>L'esportazione è solo JSON, non PDF, PNG o Markdown.</li>
                  <li>
                    I file JSON possono contenere note private: trattali come documenti. Orbita
                    non invia nulla a un server.
                  </li>
                </ul>
              </section>
            </div>
          </div>
        )}

        <footer className="modal-foot">
          <a
            className="guide-manual-link"
            href="https://github.com/er-mora/mappe-mentali/blob/master/docs/MANUALE.md"
            target="_blank"
            rel="noreferrer"
          >
            <BookOpen size={13} /> Manuale completo <ExternalLink size={11} />
          </a>
          <button type="button" className="btn-primary" onClick={() => setUi({ helpOpen: false })}>
            Chiudi
          </button>
        </footer>
      </div>
    </div>
  );
}

export function Toast() {
  const toast = useMind((s) => s.toast);
  const clearToast = useMind((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(clearToast, 2600);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;
  return (
    <div className="toast" key={toast.id} role="status">
      <CheckCircle2 size={15} />
      <span>{toast.message}</span>
    </div>
  );
}

export function BottomBar() {
  const setUi = useMind((s) => s.setUi);
  const nodeCount = useMind((s) => Object.keys(s.doc.nodes).length);
  const flat = useMind((s) => s.doc.layout === 'flat');

  return (
    <div className="bottombar">
      <div className="hints glass">
        <span className="hint">
          <MousePointer2 size={13} /> {flat ? 'Trascina per spostarti' : 'Trascina per orbitare'}
        </span>
        <span className="hint-sep" />
        <span className="hint">
          <Kbd>Tab</Kbd> ramo
        </span>
        <span className="hint">
          <Kbd>Enter</Kbd> fratello
        </span>
        <span className="hint">
          <Kbd>F2</Kbd> rinomina
        </span>
        <span className="hint hint-optional">
          <Kbd>Spazio</Kbd> comprimi
        </span>
        <span className="hint-sep" />
        <span className="hint hint-saved">
          <span className="saved-dot" /> {nodeCount} nodi
        </span>
        <button
          type="button"
          className="hint-more"
          aria-label="Apri la guida"
          onClick={() => setUi({ helpOpen: true })}
        >
          ?
        </button>
      </div>
    </div>
  );
}

export function DragGhost() {
  const dragging = useMind((s) => s.dragging);
  const dropTarget = useMind((s) => s.dropTargetId);
  const doc = useMind((s) => s.doc);

  if (!dragging) return null;
  const target = dropTarget ? doc.nodes[dropTarget] : null;

  return (
    <div
      className={`drag-ghost ${target ? 'is-valid' : ''}`}
      style={{ left: dragging.x + 16, top: dragging.y + 18 }}
    >
      <Move3d size={14} />
      {target ? (
        <span>
          Sposta in <b>{target.title}</b>
        </span>
      ) : (
        <span>Rilascia su un ramo</span>
      )}
    </div>
  );
}

export function PresentationExit() {
  const setUi = useMind((s) => s.setUi);
  return (
    <>
      <div className="present-brand">
        <span className="brand-mark small">
          <Sparkles size={15} />
        </span>
        <span>Orbita</span>
      </div>
      <div className="present-exit">
        <span>Trascina per esplorare · Scroll per zoom</span>
        <button type="button" className="glass" onClick={() => setUi({ presentation: false })}>
          Esci <Kbd>Esc</Kbd>
        </button>
      </div>
    </>
  );
}

export function SearchHint() {
  const setUi = useMind((s) => s.setUi);
  return (
    <button type="button" className="search-hint" onClick={() => setUi({ searchOpen: true })}>
      <Search size={14} /> Cerca nella mappa
    </button>
  );
}
