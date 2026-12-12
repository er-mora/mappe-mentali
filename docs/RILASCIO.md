# Guida al rilascio e alla pubblicazione su GitHub

Questa guida porta Orbita da repository locale a progetto pubblicato su GitHub: app online con **GitHub Pages**, versioni con **GitHub Releases**, changelog e rollback.

Repository di riferimento: **https://github.com/er-mora/mappe-mentali**

---

## Indice

1. [Come funziona il rilascio](#1-come-funziona-il-rilascio)
2. [Prerequisiti](#2-prerequisiti)
3. [Preparare il repository](#3-preparare-il-repository)
4. [Verifiche locali](#4-verifiche-locali)
5. [Versionamento e changelog](#5-versionamento-e-changelog)
6. [Pubblicare l'app su GitHub Pages](#6-pubblicare-lapp-su-github-pages)
7. [Creare una GitHub Release](#7-creare-una-github-release)
8. [Checklist di rilascio](#8-checklist-di-rilascio)
9. [Dopo il rilascio](#9-dopo-il-rilascio)
10. [Rollback e hotfix](#10-rollback-e-hotfix)
11. [Manutenzione](#11-manutenzione)
12. [Licenza e crediti](#12-licenza-e-crediti)
13. [Immagine Docker e GitHub Container Registry](#13-immagine-docker-e-github-container-registry)
14. [Comandi rapidi](#14-comandi-rapidi)

---

## 1. Come funziona il rilascio

Il progetto usa due canali complementari:

| Canale | A cosa serve | Risultato |
| --- | --- | --- |
| **GitHub Pages** | Pubblicare l'app web | URL sempre aggiornato a ogni push su `master` |
| **GitHub Releases** | Marcare una versione stabile | Tag, note di rilascio, eventuale ZIP della build |

Il flusso consigliato per ogni versione:

1. Verifica locale (`lint`, `build`, `preview`).
2. Aggiorna versione e changelog.
3. Commit e push su `master` → deploy automatico su Pages.
4. Crea il tag `vX.Y.Z` e la Release con le note.
5. Fai uno smoke test sull'URL pubblico.
6. Se qualcosa non va, rollback (vedi [sezione 10](#10-rollback-e-hotfix)).

GitHub Pages per un repository **pubblico** è gratuito. Per un repository privato Pages richiede un piano GitHub a pagamento.

---

## 2. Prerequisiti

- Account GitHub con accesso al repository.
- **Git** installato e configurato (`git config --global user.name`, `user.email`).
- **Node.js 22 LTS** o superiore e npm.
- Opzionale: **GitHub CLI** (`gh`) autenticato con `gh auth login`, comodo per release e tag.
- Repository già collegato:

```bash
git remote -v
# origin  https://github.com/er-mora/mappe-mentali.git (fetch)
# origin  https://github.com/er-mora/mappe-mentali.git (push)
```

Se il repository non esiste ancora:

```bash
gh repo create er-mora/mappe-mentali --public --source=. --remote=origin --push
```

---

## 3. Preparare il repository

### 3.1 Controllare lo stato

```bash
git status
git diff --stat
```

Prima di un rilascio, commit o metti da parte tutto ciò che non deve finire nel repository. Controlla in particolare:

- file di lavoro e screenshot interni (`.shots/`, `dist/`, `node_modules/`);
- file `.env` o credenziali;
- modifiche sperimentali non concluse.

`.gitignore` esclude già `node_modules`, `dist`, log, file locali e `.shots/`. La cartella `.shots/` contiene screenshot e script di sviluppo: è materiale di lavoro, non documentazione. Non pubblicare screenshot catturati da mappe reali. Se ti accorgi che è ancora tracciata, puoi smettere di versionarla senza cancellarla dal disco:

```bash
git rm -r --cached .shots
```

Il comando rimuove i file solo dall'indice Git, non dal disco. Per rimuoverli anche dalla cronologia di un repository già pubblicato serve `git filter-repo` (operazione da fare con cautela, dopo aver letto la documentazione).

### 3.2 Mappa di esempio e dati personali

La mappa mostrata al primo avvio è definita in `src/lib/sample.ts` ed è intenzionalmente generica: si intitola **«Benvenuto in Orbita»**, descrive le funzioni dell'app e non contiene dati di lavoro o informazioni personali. La stessa mappa è esportata in [`docs/assets/orbita-esempio.json`](assets/orbita-esempio.json) per essere importata o usata come riferimento.

Prima di pubblicare verifica che:

- `src/lib/sample.ts` non contenga titoli, note, nomi o tag reali;
- lo screenshot in `docs/assets/orbita-panoramica.png` mostri solo la mappa di esempio;
- nessun file JSON esportato da una mappa reale sia finito nel repository;
- le note nelle immagini e nei documenti non rivelino informazioni riservate.

Per rigenerare lo screenshot dalla mappa di esempio, avvia `npm run dev`, apri l'app in una finestra anonima (così non usa il `localStorage` esistente) e cattura la vista.

### 3.3 Verificare la licenza

Orbita è distribuito con la **GNU GPL v3.0 o successiva** (`GPL-3.0-or-later`). I file sono già configurati:

- `LICENSE` contiene il testo ufficiale GPLv3.
- `README.md` descrive la licenza e gli obblighi principali.
- `package.json` contiene `"license": "GPL-3.0-or-later"`.

Se cambi licenza, aggiorna tutti e tre i punti. Vedi anche [Licenza e crediti](#12-licenza-e-crediti).

### 3.4 Controllare i metadati

- `name` e `version` in `package.json`.
- Titolo e descrizione in `index.html`.
- `README.md`: descrizione, screenshot, comandi, link a manuale e guida.
- `docs/MANUALE.md` e questa guida: link e immagini funzionanti.

### 3.5 Verificare i link della documentazione

I link relativi devono rispettare maiuscole e percorsi:

```text
README.md
docs/MANUALE.md
docs/RILASCIO.md
docs/assets/orbita-panoramica.png
docs/assets/orbita-esempio.json
CHANGELOG.md
```

Su GitHub i percorsi sono case-sensitive. Apri il repository pubblicato e clicca i link per verificare.

---

## 4. Verifiche locali

Esegui sempre da una installazione pulita, come farà la CI:

```bash
npm ci
npm run lint
npm run build
npm run preview
```

Cosa aspettarsi:

- `npm ci` installa esattamente le versioni del `package-lock.json`.
- `npm run lint` può mostrare alcuni **warning** React in `MindScene.tsx`; non bloccano la build. Gli errori, invece, vanno corretti.
- `npm run build` esegue `tsc -b` e Vite. La build attuale produce un avviso sul chunk principale oltre 500 kB: è normale per un'app Three.js.
- `npm run preview` serve la build su `http://localhost:4173`.

### Smoke test locale minimo

1. La mappa di esempio «Benvenuto in Orbita» si carica e le card sono visibili.
2. Crea un figlio con `Tab`, rinominalo, aggiungi una nota.
3. Cambia layout con `1`–`5` e tema dal menu.
4. Crea un tag, assegnalo a due nodi e prova il filtro.
5. Apri **Animazione**, crea una sequenza di 2 elementi e avviala.
6. Esporta il JSON, importalo e verifica che la mappa torni uguale.
7. Ricarica la pagina: la mappa deve essere ancora lì.

Se uno di questi passaggi fallisce, non pubblicare.

---

## 5. Versionamento e changelog

### 5.1 Schema di versione

Orbita usa il **Semantic Versioning** (`MAJOR.MINOR.PATCH`):

| Tipo | Quando | Esempio |
| --- | --- | --- |
| `PATCH` | Correzioni compatibili | `0.1.1` |
| `MINOR` | Nuove funzioni compatibili | `0.2.0` |
| `MAJOR` | Cambiamenti incompatibili | `1.0.0` |

Durante lo sviluppo (`0.x`) l'API e il formato JSON possono cambiare, ma è buona norma mantenere la compatibilità dei file esportati.

La versione attuale in `package.json` è `0.0.0`. Per la **prima release pubblica** la scelta consigliata è `0.1.0`.

### 5.2 Aggiornare la versione

```bash
npm version 0.1.0 --no-git-tag-version
```

Questo aggiorna `package.json` e `package-lock.json` senza creare subito un tag. Per le prerelease:

```bash
npm version 0.1.0-beta.1 --no-git-tag-version
```

### 5.3 Aggiornare il changelog

`CHANGELOG.md` segue il formato [Keep a Changelog](https://keepachangelog.com/it/1.1.0/). Sposta le voci da **Non rilasciato** alla nuova sezione:

```markdown
## [0.1.0] - 2026-12-12

### Aggiunto
- Cinque layout: Cono, Orbita, Albero, Cubo, 2D.
- Editing completo con note, marker, colori e tag.
- Filtro multi-tag e collegamenti tra nodi.
- Animazione e modalità presentazione.
- Import/export JSON e salvataggio automatico.

### Corretto
- ...
```

Poi aggiorna i link in fondo al changelog con il nuovo tag.

### 5.4 Commit

```bash
git add README.md CHANGELOG.md package.json package-lock.json docs
git commit -m "chore: release 0.1.0"
```

Se preferisci commit separati, committa prima documentazione e changelog, poi il bump di versione e infine il tag.

---

## 6. Pubblicare l'app su GitHub Pages

### 6.1 Abilitare GitHub Pages

1. Apri il repository su GitHub.
2. Vai in **Settings → Pages**.
3. In **Build and deployment → Source** scegli **GitHub Actions**.

Non scegliere «Deploy from a branch» se usi il workflow della sezione 6.3.

### 6.2 Configurare il base path

Questa è la parte che rompe più spesso i deploy. Su un **project site** l'app non sta alla radice del dominio, ma sotto il nome del repository:

```text
https://er-mora.github.io/mappe-mentali/
```

Di conseguenza gli asset devono essere richiesti da `/mappe-mentali/assets/...`, non da `/assets/...`. Senza questa configurazione la pagina si apre bianca e la console mostra errori 404 sui file JS e CSS.

Modifica `vite.config.ts` per leggere il base path da una variabile d'ambiente:

```ts
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // '/' in locale, '/mappe-mentali/' su GitHub Pages.
  base: process.env.VITE_BASE ?? '/',
})
```

Per verificare la build con il percorso di Pages su Windows PowerShell:

```powershell
$env:VITE_BASE = '/mappe-mentali/'
npm run build
npm run preview
```

Apri `http://localhost:4173/mappe-mentali/` e controlla che l'app funzioni. In `dist/index.html` i riferimenti devono iniziare con `/mappe-mentali/`:

```html
<script type="module" crossorigin src="/mappe-mentali/assets/index-....js"></script>
```

Se usi un **dominio personalizzato** o un **user site** (`https://er-mora.github.io/`), il base path è `/` e non devi impostare `VITE_BASE`.

### 6.3 Aggiungere il workflow

Crea `.github/workflows/deploy.yml`:

```yaml
name: Deploy su GitHub Pages

on:
  push:
    branches: [master]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - run: npm ci
      - run: npm run lint
      - run: npm run build
        env:
          VITE_BASE: /mappe-mentali/

      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Note:

- Se il repository ha un nome diverso, aggiorna `VITE_BASE`.
- Il repository usa `master`: il workflow e i comandi di questa guida sono già allineati. Se rinomini il branch predefinito, aggiorna `branches`, i comandi di push e la sezione hotfix.
- Se usi un dominio personalizzato, imposta `VITE_BASE: /`.
- `cancel-in-progress: true` evita deploy sovrapposti.
- Se `npm run lint` dovesse fallire per un errore, il deploy si ferma: è voluto.
- Verifica le major più recenti delle action sul GitHub Marketplace; quelle sopra sono le versioni stabili attuali.

### 6.4 Primo deploy e verifica

```bash
git add vite.config.ts .github/workflows/deploy.yml
git commit -m "ci: deploy su GitHub Pages"
git push origin master
```

Poi:

1. Apri la scheda **Actions** del repository.
2. Controlla che il workflow **Deploy su GitHub Pages** sia verde.
3. Apri l'URL mostrato nell'ambiente `github-pages`: `https://er-mora.github.io/mappe-mentali/`.
4. Apri la console del browser: non devono esserci errori 404.
5. Fai uno smoke test (sezione 9) in una finestra di navigazione anonima.

Se la pagina è bianca:

- controlla in `dist/index.html` il prefisso degli asset;
- controlla che **Settings → Pages → Source** sia **GitHub Actions**;
- rileggi il log del job `build` e del job `deploy`;
- svuota la cache o fai un hard refresh.

### 6.5 Dominio personalizzato (opzionale)

1. In **Settings → Pages → Custom domain** inserisci il dominio (es. `orbita.example.com`).
2. Configura i DNS: un record `CNAME` verso `er-mora.github.io` per un sottodominio, oppure i record `A` di GitHub Pages per l'apex.
3. Attendi la verifica e il certificato TLS.
4. Imposta `VITE_BASE: /` nel workflow e rideploya.
5. Aggiorna i link nel README e nel manuale.

Attenzione: cambiando dominio o percorso cambia l'**origin** del `localStorage`. Chi aveva una mappa sul vecchio URL non la ritrova automaticamente: deve esportarla prima e importarla dopo.

### 6.6 Alternativa: branch `gh-pages`

Se preferisci il deploy classico da branch:

```bash
npm install -D gh-pages
```

Aggiungi a `package.json`:

```json
{
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
  }
}
```

Poi, da PowerShell:

```powershell
$env:VITE_BASE = '/mappe-mentali/'
npm run deploy
```

E imposta **Settings → Pages → Source: Deploy from a branch → gh-pages / (root)**.

Questo approccio crea un branch con la build committata. È più semplice ma meno trasparente del workflow: per un progetto nuovo è consigliata l'azione GitHub.

---

## 7. Creare una GitHub Release

La Release serve a marcare una versione stabile e a raccogliere note e artefatti. Non è obbligatoria per il deploy su Pages, ma è il riferimento pubblico della versione.

### 7.1 Creare e pushare il tag

```bash
git tag -a v0.1.0 -m "Orbita 0.1.0"
git push origin master
git push origin v0.1.0
```

Il prefisso `v` è una convenzione, non un obbligo. Usalo in modo coerente.

### 7.2 Opzione A — Interfaccia GitHub

1. Vai in **Releases → Draft a new release**.
2. Seleziona il tag `v0.1.0` (o crealo dalla maschera).
3. Titolo: `Orbita 0.1.0`.
4. Descrizione: usa il template qui sotto.
5. Per una beta, spunta **Set as a pre-release**.
6. Allega eventuali artefatti (sezione 7.3) e pubblica.

### 7.3 Opzione B — GitHub CLI

```bash
gh release create v0.1.0 --title "Orbita 0.1.0" --generate-notes
```

`--generate-notes` crea le note dai commit e dalle pull request. Puoi poi modificarle dalla web UI.

Se hai già un file di note:

```bash
gh release create v0.1.0 --title "Orbita 0.1.0" --notes-file docs/release-notes/v0.1.0.md
```

Per una prerelease:

```bash
gh release create v0.1.0-beta.1 --title "Orbita 0.1.0 beta 1" --prerelease --generate-notes
```

### 7.4 Template per le note di rilascio

```markdown
## Orbita 0.1.0

**App online:** https://er-mora.github.io/mappe-mentali/

### Novità
- Cinque layout: Cono, Orbita, Albero, Cubo e 2D.
- Note, marker, colori di ramo e tag con filtri.
- Animazione e modalità presentazione.
- Import/export JSON e salvataggio automatico nel browser.

### Correzioni
- ...

### Note tecniche
- Richiede un browser con WebGL 2.
- I dati restano nel browser; esporta una copia JSON per il backup.
- Formato documento: versione 1.

### Problemi noti
- ...
```

### 7.5 Allegare la build (opzionale)

Se vuoi distribuire una copia statica scaricabile:

```powershell
$env:VITE_BASE = './'
npm run build
Compress-Archive -Path dist\* -DestinationPath orbita-0.1.0-dist.zip -Force
gh release upload v0.1.0 orbita-0.1.0-dist.zip
```

Il base relativo `./` rende lo ZIP adatto a qualsiasi sottocartella. Non aprire `index.html` con doppio clic (`file://`): le app Vite con moduli ES vanno servite da un web server.

Se vuoi lo ZIP identico al sito Pages, builda con `VITE_BASE='/mappe-mentali/'`.

Poiché Orbita è distribuito con GPLv3, se alleghi lo ZIP assicurati che il sorgente corrispondente sia disponibile: il repository pubblico con il tag della release è sufficiente. In alternativa allega anche un archivio del codice.

---

## 8. Checklist di rilascio

Copia questa checklist in una issue o in una pull request di release.

### Contenuto

- [ ] `git status` pulito o modifiche intenzionali committate.
- [ ] Nessun segreto, `.env`, token o file personale nel repository.
- [ ] `README.md` aggiornato con screenshot e link funzionanti.
- [ ] `docs/MANUALE.md` aggiornato con le funzioni nuove.
- [ ] `docs/RILASCIO.md` aggiornato se cambia il processo.
- [ ] Screenshot e JSON di esempio senza dati personali o di lavoro.
- [ ] Licenza `GPL-3.0-or-later` allineata in `LICENSE`, `README.md` e `package.json`.
- [ ] `CHANGELOG.md` aggiornato.
- [ ] `package.json` con versione e licenza corrette.

### Qualità

- [ ] `npm ci` senza errori.
- [ ] `npm run lint` senza errori (warning noti accettati).
- [ ] `npm run build` senza errori.
- [ ] Smoke test locale completo.
- [ ] Test su Chrome o Edge e su almeno un secondo browser.
- [ ] Test con finestra anonima (nessun dato salvato).
- [ ] WebGL attivo e scena 3D visibile.

### Pubblicazione

- [ ] Base path corretto per l'URL di destinazione.
- [ ] Workflow GitHub Pages verde.
- [ ] Sito raggiungibile e senza errori in console.
- [ ] Tag `vX.Y.Z` creato e pushato.
- [ ] Release pubblicata con note chiare.
- [ ] Eventuale ZIP allegato e testato.
- [ ] Backup della build o del codice della versione conservato.

---

## 9. Dopo il rilascio

Smoke test sull'URL pubblico, in **finestra anonima**:

1. La pagina carica senza errori 404.
2. La mappa di esempio «Benvenuto in Orbita» appare e la scena 3D funziona.
3. Crea un nodo, rinominalo, aggiungi nota e marker.
4. Cambia layout e tema.
5. Crea un tag e prova il filtro.
6. Avvia una breve animazione.
7. Esporta il JSON.
8. Ricarica: la mappa deve persistere.
9. Importa il JSON appena esportato.
10. Apri l'app in un secondo browser: deve partire dalla mappa di esempio (i dati non sono condivisi, è atteso).

Controlla anche:

- **Actions**: ultimo deploy verde.
- **Releases**: note corrette e tag visibile.
- **Issues**: eventuali segnalazioni di regressioni.
- **Console**: nessun errore ricorrente.

---

## 10. Rollback e hotfix

### 10.1 Rollback del sito

Opzione più pulita: **revert** del commit che ha introdotto il problema.

```bash
git log --oneline -5
git revert <sha>
git push origin master
```

Il push su `master` riattiva il workflow e riporta Pages alla versione precedente.

In alternativa, dalla scheda **Actions** puoi rieseguire un workflow precedente andato a buon fine (se il commit è ancora disponibile). Evita di forzare push su `master`: riscrivi la storia solo se sai esattamente cosa stai facendo.

### 10.2 Correggere una release

- Non spostare un tag già pubblicato se altre persone potrebbero averlo usato.
- Correggi con una nuova versione `PATCH` (es. `0.1.1`).
- Se devi sostituire un asset: elimina l'allegato e ricaricalo con lo stesso nome.

```bash
# ricostruisci l'allegato con lo stesso nome, poi sostituiscilo
gh release delete-asset v0.1.0 orbita-0.1.0-dist.zip
gh release upload v0.1.0 orbita-0.1.0-dist.zip
```

Per una correzione di codice pubblica una nuova versione `PATCH` con il suo allegato, invece di modificare una release già diffusa.

### 10.3 Hotfix

```bash
git switch -c fix/descrizione
# correggi, testa
npm version patch --no-git-tag-version
git add -A
git commit -m "fix: descrizione"
git switch master
git merge --no-ff fix/descrizione
git push origin master
git tag -a v0.1.1 -m "Orbita 0.1.1"
git push origin v0.1.1
gh release create v0.1.1 --title "Orbita 0.1.1" --generate-notes
```

---

## 11. Manutenzione

### Dipendenze

```bash
npm outdated
npm audit
```

Aggiorna con cautela, una major alla volta, verificando sempre build e smoke test. Non lanciare `npm audit fix --force` senza aver letto cosa cambia.

### Dependabot (opzionale)

Crea `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: monthly
```

### Node e toolchain

- Fissa la versione di Node con `.nvmrc` (`22`) o con `engines` in `package.json`.
- Aggiorna Node e Vite insieme, non a pezzi.
- Ricorda che Vite 8 richiede Node 20.19+ / 22.12+.

### Qualità continua

- Correggi i warning React residui in `MindScene.tsx` quando tocchi quel file.
- Valuta il code splitting per ridurre il chunk principale (Three.js pesa).
- Aggiungi test automatici se il progetto cresce: almeno per layout, export/import e filtri.
- Ricontrolla le licenze delle dipendenze a ogni aggiornamento importante.

---

## 12. Licenza e crediti

### Licenza del progetto

Orbita è software libero distribuito secondo la **GNU General Public License v3.0 o successiva** (SPDX: `GPL-3.0-or-later`). Il testo completo è in [`LICENSE`](../LICENSE).

Cosa comporta:

- Chi redistribuisce il software, modificato o meno, deve rendere disponibile il **codice sorgente corrispondente**.
- Le versioni modificate distribuite devono restare sotto GPLv3 (o una versione successiva).
- Vanno conservati gli avvisi di copyright e di licenza.
- Il software è fornito **senza garanzie**, come descritto nella licenza.
- La licenza copre il **software**, non le mappe e i contenuti creati dagli utenti.

Per il sito su GitHub Pages il repository pubblico soddisfa la disponibilità del sorgente. Se alleghi uno ZIP della build a una Release, assicurati che il tag corrispondente e il sorgente siano pubblici, oppure allega anche un archivio del codice.

Se in futuro vuoi passare a `GPL-3.0-only`, cambia l'identificatore in `README.md` e `package.json` e mantieni invariato il testo di `LICENSE`.

### Crediti di terze parti

Orbita usa, tra gli altri:

- React, React DOM — MIT
- Three.js — MIT
- @react-three/fiber, @react-three/drei — MIT
- Zustand — MIT
- Lucide — ISC
- Vite, TypeScript, Oxlint — MIT
- Font Inter e Space Grotesk — SIL Open Font License 1.1

Verifica le licenze aggiornate nei rispettivi repository prima di una distribuzione commerciale. Se distribuisci uno ZIP, includi le note di licenza richieste.

### Privacy

L'app non invia dati a server: la mappa è nel `localStorage`. Non inserire dati personali o sensibili in un repository pubblico (screenshot, JSON di esempio, note reali). Anche i file JSON esportati possono contenere informazioni private: trattali come documenti.

---

## 13. Immagine Docker e GitHub Container Registry

Il repository include un'immagine Docker che compila l'app e la serve con Nginx.

| File | Ruolo |
| --- | --- |
| `Dockerfile` | Build multi-stage: Node 22 compila, Nginx serve `dist/` |
| `nginx.conf` | Fallback SPA, cache degli asset, gzip e header di sicurezza |
| `.dockerignore` | Esclude `node_modules`, `dist`, `.git`, documentazione e file locali |
| `.github/workflows/docker.yml` | Build e push automatico su GHCR |

L'immagine espone la porta **80** e serve l'app alla radice (`base: /`, il valore predefinito di Vite). Se la metti dietro un reverse proxy su un sottopercorso, devi rebuildare con `VITE_BASE` coerente.

### 13.1 Build e prova locale

```bash
docker build -t orbita .
docker run --rm -p 8080:80 orbita
```

Apri `http://localhost:8080`. Per fermare il container: `Ctrl+C`.

### 13.2 Pubblicazione automatica

Il workflow `.github/workflows/docker.yml` parte a ogni push su `master`, a ogni tag `v*` e manualmente da **Actions → Docker image → Run workflow**.

Pubblica su GitHub Container Registry con queste tag:

| Evento | Tag |
| --- | --- |
| Push su `master` | `master`, `sha-<commit>`, `latest` |
| Tag `v0.1.0` | `v0.1.0`, `0.1.0`, `0.1`, `sha-<commit>` |
| `workflow_dispatch` | `master`, `sha-<commit>`, `latest` |

L'immagine è multi-architettura (`linux/amd64` e `linux/arm64`). Il workflow usa `GITHUB_TOKEN` con permesso `packages: write`: non servono secret aggiuntivi.

### 13.3 Usare l'immagine pubblicata

```bash
docker run --rm -p 8080:80 ghcr.io/er-mora/mappe-mentali:latest
```

Se il pacchetto è privato, prima autenticati:

```bash
echo $GITHUB_TOKEN | docker login ghcr.io -u er-mora --password-stdin
```

### 13.4 Rendere pubblico il pacchetto

I pacchetti GHCR possono nascere privati. Dopo il primo push:

1. Apri il profilo GitHub → **Packages** → `mappe-mentali`.
2. **Package settings → Danger Zone → Change visibility**.
3. Scegli **Public** e conferma.

Un pacchetto pubblico può essere scaricato senza autenticazione. Se preferisci tenerlo privato, va bene: chi lo usa deve fare `docker login`.

> **Attenzione alla licenza.** Orbita è distribuito con GPLv3. Non rendere pubblico il pacchetto se il repository del sorgente è ancora privato: chi scarica l'immagine deve poter accedere al codice corrispondente. Rendi pubblico prima il repository (o fornisci il sorgente in altro modo), poi il pacchetto.

### 13.5 Push manuale (opzionale)

Serve un token con `write:packages`. Su PowerShell:

```powershell
$env:CR_PAT = "ghp_..."
echo $env:CR_PAT | docker login ghcr.io -u er-mora --password-stdin
docker build -t ghcr.io/er-mora/mappe-mentali:0.1.0 .
docker push ghcr.io/er-mora/mappe-mentali:0.1.0
```

In alternativa, lascia fare al workflow: è la via consigliata perché non richiede token locali.

### 13.6 Licenza e distribuzione

L'immagine contiene una build di Orbita, quindi vale la GPLv3: chi la redistribuisce deve rendere disponibile il codice sorgente corrispondente. Il repository pubblico con il tag della release soddisfa questo requisito; l'etichetta `org.opencontainers.image.source` punta già al repository.

---

## 14. Comandi rapidi

| Operazione | Comando |
| --- | --- |
| Installazione pulita | `npm ci` |
| Sviluppo | `npm run dev` |
| Lint | `npm run lint` |
| Build | `npm run build` |
| Anteprima build | `npm run preview` |
| Build per Pages (PowerShell) | `$env:VITE_BASE = '/mappe-mentali/'; npm run build` |
| Anteprima Pages | `npm run preview` → `http://localhost:4173/mappe-mentali/` |
| Nuova versione | `npm version 0.1.0 --no-git-tag-version` |
| Tag | `git tag -a v0.1.0 -m "Orbita 0.1.0"` |
| Push con tag | `git push origin master --follow-tags` |
| Release CLI | `gh release create v0.1.0 --title "Orbita 0.1.0" --generate-notes` |
| ZIP build | `Compress-Archive -Path dist\* -DestinationPath orbita-0.1.0-dist.zip -Force` |
| Allegare ZIP | `gh release upload v0.1.0 orbita-0.1.0-dist.zip` |
| Build immagine Docker | `docker build -t orbita .` |
| Eseguire l'immagine | `docker run --rm -p 8080:80 orbita` |
| Immagine pubblicata | `docker run --rm -p 8080:80 ghcr.io/er-mora/mappe-mentali:latest` |
| Stato deploy | Scheda **Actions** → workflow **Deploy su GitHub Pages** |
| Stato immagine | Scheda **Actions** → workflow **Docker image** |

---

*Guida aggiornata a dicembre 2026. Per l'uso dell'app vedi il [manuale utente](MANUALE.md).*
