import type { MindDoc, MindNode } from '../types';

export function createDoc(rootTitle = 'Nuova mappa'): MindDoc {
  const root: MindNode = {
    id: 'root',
    parentId: null,
    children: [],
    title: rootTitle,
    markers: [],
    tags: [],
  };
  return {
    version: 1,
    id: `map-${Date.now().toString(36)}`,
    title: rootTitle,
    rootId: 'root',
    nodes: { root },
    layout: 'cone',
    themeId: 'nebula',
    tagColors: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * The map shown on first launch. It is intentionally generic: it teaches the
 * basic gestures and showcases notes, markers and tags without containing any
 * personal data. Existing documents are never replaced by this sample.
 */
export function sampleDoc(): MindDoc {
  const nodes: Record<string, MindNode> = {};
  const now = Date.now();

  const add = (
    id: string,
    parentId: string | null,
    title: string,
    extra: Partial<MindNode> = {},
  ) => {
    const node: MindNode = {
      id,
      parentId,
      children: [],
      title,
      markers: [...(extra.markers ?? [])],
      tags: [...(extra.tags ?? [])],
      ...(extra.note ? { note: extra.note } : {}),
      ...(extra.collapsed ? { collapsed: true } : {}),
      ...(extra.hidden ? { hidden: true } : {}),
      ...(extra.color ? { color: extra.color } : {}),
    };
    nodes[id] = node;
    if (parentId && nodes[parentId]) nodes[parentId].children.push(id);
  };

  add('root', null, 'Benvenuto in Orbita', {
    note:
      'Questa è una mappa di esempio: esplorala, modificala o parti da zero. I dati restano in questo browser.',
    tags: ['esempio'],
  });

  // Primi passi
  add('inizia', 'root', 'Inizia da qui', { markers: ['💡'] });
  add('crea', 'inizia', 'Crea un ramo', {
    note: 'Premi Tab per aggiungere un figlio, Enter per un fratello.',
  });
  add('rinomina', 'inizia', 'Rinomina una card', {
    note: 'Fai doppio clic sulla card oppure premi F2.',
  });
  add('sposta', 'inizia', 'Sposta le idee', {
    note: 'Trascina una card su un’altra per riorganizzare il ramo.',
  });
  add('annulla', 'inizia', 'Annulla una modifica', {
    note: 'Ctrl+Z torna indietro; Ctrl+Shift+Z ripete.',
  });

  // Layout
  add('layout', 'root', 'Esplora i layout', { markers: ['🎯'] });
  add('cono', 'layout', 'Cono', {
    note: 'I livelli scendono nello spazio come una piramide circolare.',
  });
  add('orbita', 'layout', 'Orbita', {
    note: 'Una mappa radiale con una leggera deriva verticale.',
  });
  add('albero', 'layout', 'Albero', {
    note: 'La struttura classica, sfalsata in profondità.',
  });
  add('cubo', 'layout', 'Cubo', {
    note: 'Le aree principali occupano le sei facce di un cubo.',
  });
  add('piano', 'layout', '2D', {
    note: 'La lettura lineare, con rami a destra e a sinistra.',
  });

  // Organizzazione
  add('organizza', 'root', 'Organizza', { markers: ['📌'] });
  add('note', 'organizza', 'Note e marker', {
    note: 'Aggiungi dettagli e stato dal pannello Dettagli.',
    markers: ['✅'],
    tags: ['guida'],
  });
  add('tag', 'organizza', 'Tag e filtri', {
    note: 'I tag collegano nodi lontani e filtrano la mappa.',
    tags: ['esempio'],
  });
  add('comprimi', 'organizza', 'Comprimi e nascondi', {
    note: 'Riduci il rumore visivo quando la mappa cresce.',
  });

  // Presentazione
  add('presenta', 'root', 'Presenta', { markers: ['🚀'] });
  add('animazione', 'presenta', 'Animazione', {
    note: 'Crea una sequenza di elementi da mostrare uno alla volta.',
  });
  add('presentazione', 'presenta', 'Presentazione', {
    note: 'Premi P per nascondere l’interfaccia e raccontare la mappa.',
  });

  // Dati e privacy
  add('dati', 'root', 'I tuoi dati', { markers: ['💾'] });
  add('salvataggio', 'dati', 'Salvataggio locale', {
    note: 'La mappa viene salvata automaticamente nel browser.',
    markers: ['✅'],
    tags: ['importante'],
  });
  add('backup', 'dati', 'Esporta un backup', {
    note: 'File → Esporta JSON per conservare una copia.',
    tags: ['importante'],
  });
  add('privacy', 'dati', 'Nessun account', {
    note: 'Orbita non invia i tuoi dati a un server.',
  });

  return {
    version: 1,
    id: `map-${now.toString(36)}`,
    title: 'Benvenuto in Orbita',
    rootId: 'root',
    nodes,
    layout: 'cone',
    themeId: 'nebula',
    tagColors: {
      esempio: '#38bdf8',
      guida: '#34d399',
      importante: '#fbbf24',
    },
    createdAt: now,
    updatedAt: now,
  };
}
