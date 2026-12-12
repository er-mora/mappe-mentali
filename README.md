# Orbita

**Mappe mentali tridimensionali.**

Orbita è un'app web per creare ed esplorare mappe mentali nello spazio. Unisce la logica delle mappe classiche — rami, note, marker, tag — alla profondità del 3D, con cinque layout e una modalità presentazione pensata per raccontare le idee.

![Orbita — vista Cono con pannelli Struttura e Dettagli](docs/assets/orbita-panoramica.png)

## Funzionalità

- **Cinque layout**: Cono, Orbita, Albero, Cubo e 2D, cambiabili in un clic.
- **Editing rapido**: `Tab` per un figlio, `Enter` per un fratello, `F2` per rinominare, doppio clic sulla card.
- **Card fluttuanti** con note, marker, colori di ramo e tag cliccabili.
- **Tag e filtri**: anagrafica con colori personalizzati, filtro multi-tag e collegamenti tra nodi che condividono un tag.
- **Struttura ad albero** ridimensionabile, con viste Elementi e Tag, ricerca e visibilità dei rami.
- **Animazione**: crea una sequenza di elementi e riprodurla a velocità regolabile.
- **Presentazione**: nasconde l'interfaccia e lascia spazio alla mappa.
- **Guida integrata**: quattro sezioni (Basi, Organizzare, Presentare, Dati) e link al manuale completo.
- **Temi**: Nebula, Aurora, Ember e Daylight.
- **Salvataggio automatico** nel browser e **import/export JSON**.
- **Nessun backend**: i dati restano sul dispositivo.

## Avvio rapido

Requisiti: **Node.js 22 LTS** (o superiore) e npm.

```bash
npm install
npm run dev
```

Apri l'indirizzo mostrato da Vite (di solito `http://localhost:5173`). Al primo avvio viene caricata una mappa di esempio generica, **«Benvenuto in Orbita»**, senza dati personali. La stessa mappa è disponibile come [JSON importabile](docs/assets/orbita-esempio.json).

Per verificare la build di produzione:

```bash
npm run build
npm run preview
```

## Comandi

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Avvia il server di sviluppo con hot reload |
| `npm run build` | Controlla i tipi e crea la build in `dist/` |
| `npm run preview` | Serve localmente la build di produzione |
| `npm run lint` | Esegue Oxlint |

## Docker

L'immagine compila l'app e la serve con Nginx sulla porta 80.

```bash
docker build -t orbita .
docker run --rm -p 8080:80 orbita
```

Apri `http://localhost:8080`.

L'immagine è pubblicata su GitHub Container Registry:

```bash
docker run --rm -p 8080:80 ghcr.io/er-mora/mappe-mentali:latest
```

Se il pacchetto è privato, esegui prima `docker login ghcr.io` con un token che abbia il permesso `read:packages`. L'immagine è multi-architettura (`linux/amd64` e `linux/arm64`) e viene ricostruita automaticamente dal workflow `.github/workflows/docker.yml`. La guida al rilascio descrive tag, visibilità e pubblicazione.

## Scorciatoie essenziali

| Azione | Comando |
| --- | --- |
| Nuovo ramo figlio | `Tab` |
| Nuovo fratello | `Enter` |
| Rinomina | `F2` o doppio clic |
| Comprimi / espandi | `Spazio` |
| Elimina ramo | `Canc` |
| Annulla / ripeti | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Cerca | `Ctrl+F` |
| Adatta alla vista | `Ctrl+0` |
| Presentazione | `P` |
| Guida in-app | `?` |

L'elenco completo è nel [manuale utente](docs/MANUALE.md#15-scorciatoie-da-tastiera).

## Struttura del progetto

```text
src/
  components/   Interfaccia, scena 3D, card, pannelli
  hooks/        Scorciatoie da tastiera
  lib/          Layout, temi, tag, export, filtri
  App.tsx       Composizione dell'app
  store.ts      Stato della mappa (Zustand)
  animationStore.ts
docs/
  MANUALE.md    Manuale utente
  RILASCIO.md   Guida al rilascio e alla pubblicazione
```

## Documentazione

- [**Manuale utente**](docs/MANUALE.md) — interfaccia, comandi, flussi di lavoro, dati e risoluzione problemi.
- [**Guida al rilascio**](docs/RILASCIO.md) — verifica, versionamento, GitHub Pages, release e rollback.
- [**Changelog**](CHANGELOG.md)

## Tecnologie

React 19 · TypeScript · Vite · Three.js · React Three Fiber · Drei · Zustand · Lucide · Oxlint.

Font: Inter e Space Grotesk (SIL Open Font License).

## Dati e privacy

Orbita funziona interamente nel browser. La mappa viene salvata in `localStorage` (chiave `orbita.doc.v1`) con salvataggio automatico; non ci sono account, server o telemetria. Per conservare una copia o spostare la mappa su un altro browser usa **File → Esporta JSON**.

> I dati sono legati all'indirizzo del sito: se l'app cambia dominio o percorso, il `localStorage` precedente non è più visibile. Esporta la mappa prima di un cambio di URL.

## Stato del progetto

Prototipo avanzato in sviluppo attivo. La versione corrente è quella indicata in `package.json`; la guida al rilascio spiega come preparare la prima release pubblica.

## Licenza

Orbita è software libero distribuito secondo la **GNU General Public License v3.0 o successiva** (`GPL-3.0-or-later`). Il testo completo è nel file [LICENSE](LICENSE).

Copyright © 2026 er-mora e i contributori di Orbita.

Puoi usare, studiare, modificare e ridistribuire il progetto alle condizioni della GPLv3. Se distribuisci una versione modificata o una build, devi rendere disponibile il codice sorgente corrispondente con la stessa licenza. Il software è fornito senza garanzie.

La licenza copre il software, non i contenuti delle mappe creati dagli utenti.
