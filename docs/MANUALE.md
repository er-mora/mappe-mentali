# Manuale di Orbita

**Mappe mentali tridimensionali — guida utente completa**

Questo manuale descrive l'interfaccia, i comandi e i flussi di lavoro di Orbita, l'app web per creare mappe mentali nello spazio. Le istruzioni valgono sia per l'app pubblicata sia per la versione eseguita in locale.

---

## Indice

1. [Cos'è Orbita](#1-cosè-orbita)
2. [Requisiti e primo avvio](#2-requisiti-e-primo-avvio)
3. [L'interfaccia](#3-linterfaccia)
4. [Muoversi nello spazio](#4-muoversi-nello-spazio)
5. [Costruire la mappa](#5-costruire-la-mappa)
6. [Layout e spaziatura](#6-layout-e-spaziatura)
7. [Temi](#7-temi)
8. [Pannello Struttura](#8-pannello-struttura)
9. [Pannello Dettagli](#9-pannello-dettagli)
10. [Tag e filtri](#10-tag-e-filtri)
11. [Ricerca](#11-ricerca)
12. [Animazione](#12-animazione)
13. [Presentazione](#13-presentazione)
14. [Dati, salvataggio e backup](#14-dati-salvataggio-e-backup)
15. [Scorciatoie da tastiera](#15-scorciatoie-da-tastiera)
16. [Flussi di lavoro](#16-flussi-di-lavoro)
17. [Prestazioni e mappe grandi](#17-prestazioni-e-mappe-grandi)
18. [Risoluzione problemi](#18-risoluzione-problemi)
19. [Domande frequenti](#19-domande-frequenti)
20. [Appendice A — Formato JSON](#appendice-a--formato-json)
21. [Appendice B — Dati salvati nel browser](#appendice-b--dati-salvati-nel-browser)
22. [Glossario](#glossario)

---

## 1. Cos'è Orbita

Orbita è un editor di mappe mentali che usa la profondità come parte della struttura. Ogni idea è una **card** fluttuante; le card sono collegate da linee che rappresentano le relazioni genitore-figlio. La mappa può essere osservata da qualsiasi angolazione, con cinque disposizioni spaziali diverse.

Elementi principali:

- **Argomento centrale**: la radice della mappa, sempre presente e sempre visibile.
- **Rami**: i nodi figli, organizzati in una gerarchia senza limiti di profondità.
- **Note**: testo libero associato a un nodo.
- **Marker**: icone emoji per segnalare stato o priorità.
- **Tag**: etichette trasversali, con colore personalizzato, che collegano nodi anche lontani nella gerarchia.
- **Layout**: la disposizione spaziale della mappa.
- **Tema**: la palette cromatica dell'interfaccia e della scena.

Tutto funziona nel browser: non ci sono account, server o sincronizzazione cloud. La mappa viene salvata automaticamente sul dispositivo e può essere esportata in JSON.

---

## 2. Requisiti e primo avvio

### Browser consigliati

Orbita usa WebGL per le viste 3D. Serve un browser recente con **WebGL 2** e accelerazione hardware attiva:

- Chrome o Edge (consigliati, anche per la finestra di salvataggio dei file)
- Firefox
- Safari recente

L'interfaccia è pensata per **desktop e mouse + tastiera**. Su tablet funziona, ma pannelli, tooltip e scorciatoie sono ottimizzati per uno schermo ampio. Sotto i 1180 px il pannello Struttura non si apre automaticamente; sotto i 1280 px non si apre il pannello Dettagli. Puoi comunque aprirli dai pulsanti in alto.

### Primo avvio

1. Apri l'app nel browser.
2. Al primo avvio viene caricata una mappa di esempio intitolata **«Benvenuto in Orbita»**, pensata per esplorare le funzioni senza contenere dati personali.
3. Seleziona una card e modifica il titolo dal pannello **Dettagli** oppure con doppio clic.
4. Ogni modifica viene salvata automaticamente dopo circa 350 ms; non serve premere Salva.

### Avvio in locale (sviluppatori)

Requisiti: Node.js 22 LTS o superiore e npm.

```bash
npm install
npm run dev
```

Apri l'indirizzo mostrato da Vite, di solito `http://localhost:5173`.

Per provare la build di produzione:

```bash
npm run build
npm run preview
```

### Partire da una mappa vuota

L'interfaccia non ha un pulsante «Nuova mappa»: la mappa corrente è sempre quella salvata. Per iniziare da zero puoi:

1. Rinominare l'argomento centrale e selezionare ed eliminare i rami esistenti (`Canc`), oppure
2. Importare un file JSON minimo con il solo nodo radice. Trovi un esempio pronto nell'[Appendice A](#appendice-a--formato-json).

Se vuoi ripartire dalla mappa di esempio, scarica [`orbita-esempio.json`](assets/orbita-esempio.json) e importalo con **File → Importa JSON**.

Prima di sostituire una mappa esistente, esportala: l'importazione rimpiazza il contenuto corrente e non unisce due mappe.

---

## 3. L'interfaccia

![Vista d'insieme di Orbita](assets/orbita-panoramica.png)

L'interfaccia è composta da cinque aree principali, più i messaggi temporanei.

### Barra superiore

- **Sinistra**: logo Orbita, pulsante **Struttura**.
- **Centro**: annulla/ripeti, selettore layout, cursore **Spaziatura**, pulsanti **Figlio**, **Fratello**, **Elimina**, **Tag**, **Animazione**, menu **Tema**, **Auto-orbita**, **Adatta alla vista**.
- **Destra**: menu **File** (import/export JSON), **Cerca**, pulsante **Dettagli**, **Presentazione**, **Guida**.

I pulsanti con solo icona mostrano un tooltip al passaggio del mouse.

### Area della mappa

È lo spazio in cui vivono le card. Puoi orbitare, spostare e ingrandire la vista; selezionare, trascinare e modificare i nodi. Nella vista **2D** l'area diventa un piano classico con scorrimento laterale.

### Pannello Struttura (sinistra)

Mostra l'albero della mappa e i tag. È ridimensionabile e può essere chiuso. Vedi [Pannello Struttura](#8-pannello-struttura).

### Pannello Dettagli (destra)

Mostra e modifica il nodo selezionato: titolo, nota, colore, marker, tag e azioni sul ramo. Vedi [Pannello Dettagli](#9-pannello-dettagli).

### Barra inferiore

Mostra i suggerimenti principali, il numero di nodi e il pulsante `?` per aprire la guida integrata. In presentazione viene nascosta insieme al resto dell'interfaccia.

### Guida integrata

Il pulsante **Guida** nella barra superiore, il `?` in basso o il tasto `?` aprono la guida dentro l'app. È divisa in quattro sezioni:

- **Basi**: navigazione, creazione dei rami e scorciatoie.
- **Organizzare**: tag, filtri, ricerca, Struttura e spaziatura.
- **Presentare**: animazione e modalità presentazione.
- **Dati**: salvataggio, backup JSON, limiti e privacy.

In fondo alla guida, il link **Manuale completo** apre questo documento su GitHub.

### Messaggi e conferme

Le azioni mostrano un **toast** in basso: «Ramo duplicato», «Mappa esportata in JSON», errori di importazione, ecc. I toast scompaiono da soli dopo pochi secondi.

---

## 4. Muoversi nello spazio

### Viste 3D (Cono, Orbita, Albero, Cubo)

| Azione | Comando |
| --- | --- |
| Orbitare la camera | Trascina con il tasto sinistro sullo sfondo |
| Spostare la vista (pan) | Trascina con il tasto destro |
| Zoom | Rotella del mouse (funziona anche sopra una card) |
| Centrare il nodo selezionato | `F` oppure pulsante **Focus** nei Dettagli |
| Adattare tutta la mappa | `Ctrl+0` o pulsante **Adatta alla vista** |
| Rotazione automatica | Pulsante **Auto-orbita** |

La camera si muove con un'animazione morbida quando usi Focus o Adatta alla vista. Se inizi a trascinare, l'animazione si interrompe e riprendi il controllo.

### Vista 2D

| Azione | Comando |
| --- | --- |
| Spostare la vista | Trascina sullo sfondo |
| Zoom | Rotella del mouse |
| Centrare un nodo | `F` o **Focus** |
| Adattare tutto | `Ctrl+0` |

La vista 2D è utile per leggere mappe molto ramificate, seguire la struttura in modo lineare o lavorare su uno schermo piccolo. Card, note, tag e trascinamento dei rami funzionano come nelle viste 3D.

### Suggerimenti

- Più la mappa è grande, più conviene **comprimere** i rami che non stai guardando invece di allontanare la camera.
- L'**Auto-orbita** è pensata per presentazioni e panoramiche; disattivala mentre modifichi.
- In una vista 3D, se una card è dietro un'altra, ruota leggermente la camera: la profondità è parte della lettura della mappa.

---

## 5. Costruire la mappa

### Selezionare un nodo

- **Clic** su una card: la seleziona e apre i suoi dettagli.
- **Clic** su una riga della Struttura: seleziona e centra il nodo.
- **Frecce**: navigano tra genitore, figli e fratelli.
- `Esc`: deseleziona (chiude prima eventuali finestre aperte).

### Creare rami

| Azione | Comando |
| --- | --- |
| Aggiungere un figlio al nodo selezionato | `Tab` o pulsante **Figlio** |
| Aggiungere un fratello | `Enter` o pulsante **Fratello** |
| Aggiungere un figlio dal pannello Dettagli | **Aggiungi figlio** |
| Aggiungere un figlio dalla Struttura | `+` sulla riga del nodo |

Il nuovo nodo si chiama «Nuovo ramo», viene selezionato e aperto in modifica inline. Se il genitore era compresso, viene espanso automaticamente.

> `Tab` funziona anche mentre stai modificando una card: conferma il testo e crea subito un figlio, così resti nel flusso di scrittura.

### Rinominare

Tre modi equivalenti:

1. **Doppio clic** sulla card e scrivi.
2. Seleziona e premi `F2`.
3. Modifica il campo **Titolo** nel pannello Dettagli.

Nell'editor inline:

- `Invio` conferma.
- `Shift+Invio` va a capo.
- `Esc` annulla e ripristina il titolo precedente.
- `Tab` conferma e crea un figlio.

Nel campo Titolo dei Dettagli, `Invio` conferma e toglie il focus; `Esc` ripristina il valore iniziale.

Se il titolo è vuoto, la card mostra «Senza titolo». Il titolo dell'argomento centrale diventa anche il titolo del documento e della scheda del browser.

### Note

Seleziona un nodo e scrivi nel campo **Nota** dei Dettagli. La nota è testo semplice, va a capo liberamente e viene mostrata:

- come icona sulla card quando il nodo non è selezionato;
- come riquadro sotto la card quando il nodo è selezionato;
- nel pannello Dettagli con il conteggio dei caratteri.

Le note sono incluse nella ricerca e nell'esportazione JSON.

### Marker

I Dettagli offrono dodici marker:

`⭐` `✅` `❗` `❓` `💡` `🔥` `🎯` `📌` `⏰` `💬` `🚀` `💾`

Un clic attiva o disattiva il marker. I marker compaiono in alto sulla card e sono conteggiati nei Dettagli. Sono utili per stato, priorità, tipo di contenuto o qualsiasi convenzione personale.

### Colore del ramo

La sezione **Colore del ramo** mostra:

- **A** = eredita il colore del ramo principale;
- la palette del tema corrente (8 colori).

Il colore scelto vale per il nodo e per il tratto che lo collega al genitore. I figli che non hanno un colore esplicito ereditano il colore del ramo di appartenenza.

### Tag

I tag si aggiungono dal pannello Dettagli tramite il selettore **+ Aggiungi tag…** oppure si rimuovono con la `×` sul chip. Per creare un nuovo tag nell'anagrafica, usa il pannello **Tag** nella barra superiore. Vedi [Tag e filtri](#10-tag-e-filtri).

### Spostare un ramo

1. Tieni premuto il tasto sinistro su una card e trascinala.
2. Le card valide diventano bersagli; un fantasma indica «Sposta in *titolo*».
3. Rilascia su un'altra card per diventarne figlio.

Regole:

- Non puoi spostare un ramo dentro se stesso o in uno dei suoi discendenti.
- Il nuovo genitore viene espanso automaticamente.
- Se rilasci fuori da una card, non succede nulla.
- Lo spostamento è annullabile con `Ctrl+Z`.

### Duplicare

`Ctrl+D` oppure **Duplica** nei Dettagli copia il nodo con tutto il suo sottoalbero. La copia viene inserita subito dopo l'originale. L'argomento centrale non può essere duplicato.

### Eliminare

`Canc` o `Backspace`, oppure **Elimina** nei Dettagli. Viene eliminato l'intero ramo, figli compresi. Non c'è una richiesta di conferma: usa `Ctrl+Z` per annullare. L'argomento centrale non può essere eliminato.

### Annullare e ripetere

- `Ctrl+Z`: annulla.
- `Ctrl+Shift+Z` oppure `Ctrl+Y`: ripeti.

La cronologia conserva fino a 50 passaggi per la sessione corrente. Non viene salvata nel documento: ricaricando la pagina la cronologia riparte vuota.

### Comprimere ed espandere

- `Spazio`, pulsante **−** sulla card, o **Comprimi/Espandi** nei Dettagli.
- Una card compressa mostra il numero di discendenti nascosti; un clic sul numero la riapre.
- Nella Struttura puoi usare **Comprimi tutto** e **Espandi tutto**.
- Comprimere un ramo elimina anche le espansioni locali annidate al suo interno.

### Nascondere un ramo

Il pulsante a forma di occhio sulla card, nei Dettagli o nella Struttura nasconde il nodo e tutti i suoi discendenti dalla mappa. Il ramo resta nella Struttura (con icona occhio) e nei dati.

Per riportarlo visibile:

- selezionalo nella Struttura e premi **Mostra** nei Dettagli;
- premi l'icona occhio nella Struttura.

Mostrare un nodo nascosto rende visibili anche gli antenati che lo nascondevano e tutti i suoi discendenti. L'argomento centrale non può essere nascosto.

### Espandere i figli (spaziatura locale)

Il pulsante **Espandi** nei Dettagli dispone i figli diretti su un anello più ampio attorno al nodo, senza sovrapposizioni, e ricentra il ramo. **Riduci** riporta la disposizione normale mantenendo lo zoom. Funziona in tutti i layout; nel Cubo i figli si aprono sulla faccia del ramo.

### Ordine dei fratelli

I nuovi rami vengono aggiunti in fondo all'elenco dei figli. Al momento non ci sono comandi per riordinare i fratelli se non eliminandoli e ricreandoli (oppure modificando il JSON esportato).

---

## 6. Layout e spaziatura

Orbita offre cinque disposizioni. Cambi con i pulsanti della barra o con i tasti `1`–`5`.

| Tasto | Layout | Descrizione | Ideale per |
| --- | --- | --- | --- |
| `1` | **Cono** | I livelli scendono nello spazio come una piramide circolare | Mappe gerarchiche profonde |
| `2` | **Orbita** | Disposizione radiale con una leggera deriva verticale | Brainstorming e mappe ampie |
| `3` | **Albero** | Struttura classica a sinistra/destra, sfalsata in profondità | Pianificazione e documentazione |
| `4` | **Cubo** | I rami principali occupano le sei facce di un cubo | Poche aree tematiche molto ricche |
| `5` | **2D** | Mappa bidimensionale classica con rami sui due lati | Lettura rapida e schermi piccoli |

> L'ordine dei pulsanti nella barra è Albero, Cono, Orbita, Cubo, 2D; i tasti numerici seguono invece l'ordine Cono, Orbita, Albero, Cubo, 2D. La tabella sopra è il riferimento per le scorciatoie.

Il layout fa parte del documento: viene salvato, esportato e reimportato.

### Spaziatura

Il cursore **Spaziatura** nella barra modifica la distanza tra le card:

- intervallo **75%–220%**;
- valore predefinito **100%** (compatto);
- doppio clic sul cursore riporta a 100%;
- la modifica riadatta automaticamente la vista.

La spaziatura è globale e viene ricordata nel browser, ma non fa parte del file JSON esportato. Aumentala quando i rami si sovrappongono; riducila per vedere più mappa.

---

## 7. Temi

Il menu **Tema** cambia l'aspetto dell'interfaccia, delle card, delle linee e dello sfondo.

| Tema | Carattere |
| --- | --- |
| **Nebula** | Indaco profondo, luci fredde |
| **Aurora** | Verdi boreali e teal |
| **Ember** | Ambre calde e rosa |
| **Daylight** | Chiaro, pulito, leggibile |

Ogni tema ha una palette di otto colori per i rami e un colore di accento per l'interfaccia. Il tema è salvato nel documento e incluso nell'esportazione.

---

## 8. Pannello Struttura

Il pannello sinistro è la vista testuale della mappa. Si apre e chiude con il pulsante **Struttura**.

### Viste

- **Elementi**: l'albero gerarchico con i tag espandibili sotto ogni nodo.
- **Tag**: i tag raggruppati, ciascuno con il numero di nodi che lo usano; un clic su un gruppo filtra la mappa.

### Ricerca nella Struttura

Il campo di ricerca filtra l'albero e cerca in **titoli, note e tag**. I risultati restano espansi insieme al percorso che li raggiunge. In vista Tag cerca sia i nomi dei tag sia i titoli e le note dei nodi.

### Azioni

| Azione | Come |
| --- | --- |
| Selezionare e centrare un nodo | Clic sulla riga |
| Rinominare | Doppio clic sulla riga, poi `Invio` |
| Comprimere/espandere | Freccia accanto alla riga |
| Mostrare/nascondere i tag del nodo | Pulsante tag con il conteggio |
| Nascondere/mostrare il ramo | Icona occhio |
| Aggiungere un figlio | `+` sulla riga |
| Comprimere tutto | Pulsante in alto (vista Elementi) |
| Espandere tutto | Pulsante in alto (vista Elementi) |

### Dimensioni

- Trascina il bordo destro del pannello per ridimensionarlo.
- Con il bordo selezionato, le frecce `←`/`→` lo ridimensionano e `Home` ripristina la larghezza predefinita.
- Doppio clic sul bordo ripristina la larghezza.
- La larghezza e la vista scelta (Elementi/Tag) vengono ricordate nel browser.

In fondo al pannello trovi il conteggio dei nodi, dei livelli e dei tag.

---

## 9. Pannello Dettagli

Il pannello destro mostra il nodo selezionato. Si apre e chiude con il pulsante **Dettagli**.

### Intestazione e percorso

- **L0**, **L1**, **L2**… indica la profondità del nodo (L0 = argomento centrale).
- Il **breadcrumb** mostra fino a tre livelli del percorso; un clic su un antenato lo seleziona.

### Campi

| Campo | Funzione |
| --- | --- |
| **Titolo** | Nome del nodo; per la radice aggiorna anche il titolo del documento |
| **Nota** | Testo libero con conteggio caratteri |
| **Colore del ramo** | **A** per ereditare, oppure uno degli otto colori del tema |
| **Marker** | Dodici emoji attivabili |
| **Tag** | Chip dei tag assegnati, rimozione con `×`, aggiunta dall'anagrafica |

### Statistiche

Sotto i campi trovi:

- numero di **figli diretti**;
- numero di **marker**;
- colore del **ramo**.

### Azioni

| Pulsante | Effetto |
| --- | --- |
| **Aggiungi figlio** | Crea un nuovo ramo figlio |
| **Duplica** | Copia il ramo con i discendenti (`Ctrl+D`) |
| **Focus** | Centra la camera sul nodo (`F`) |
| **Espandi / Riduci** | Spaziatura locale dei figli diretti |
| **Nascondi / Mostra** | Nasconde o ripristina il ramo |
| **Elimina** | Elimina il ramo e i discendenti (`Canc`) |
| **Comprimi / Espandi il ramo** | Alternativa ampia ai comandi di compressione |

Se il nodo è nascosto, i Dettagli mostrano un avviso. Se non c'è selezione, il pannello propone di tornare all'argomento centrale.

---

## 10. Tag e filtri

I tag sono etichette trasversali: i nodi che condividono un tag vengono collegati da linee colorate a catena, anche se appartengono a rami diversi. È il modo più semplice per creare relazioni «orizzontali» senza spostare i nodi.

### Creare un tag

1. Apri il pannello **Tag** dalla barra superiore.
2. Scrivi un nome e premi `Invio` o `+`.
3. Il nome viene normalizzato: minuscolo, spazi trasformati in trattini (es. «Da fare» → `da-fare`).
4. Il tag viene registrato nell'**anagrafica** con un colore assegnato automaticamente.

Creare un tag non lo assegna a nessun nodo: l'assegnazione avviene dal pannello Dettagli del nodo.

### Assegnare un tag

Nel pannello Dettagli, usa **+ Aggiungi tag…** e scegli un tag dall'anagrafica. Per rimuoverlo, clicca la `×` sul chip.

### Colori e utilizzo

Nel pannello Tag ogni voce mostra:

- una casella per il filtro;
- il colore del tag (cliccabile per cambiarlo);
- il numero di nodi che lo usano;
- il pulsante cestino per eliminarlo da tutti i nodi.

I tag senza nodi sono mostrati in grigio e non filtrabili.

### Filtrare

- **Tag panel**: seleziona una o più caselle per mostrare l'unione dei nodi che hanno almeno uno dei tag scelti (logica OR).
- **Chip sulla card**: un clic imposta il filtro solo su quel tag; se era già l'unico filtro attivo, lo rimuove.
- **Vista Tag della Struttura**: un clic su un gruppo filtra quel tag.
- **Azzera** nel pannello Tag rimuove tutti i filtri.

Durante il filtro:

- la mappa mostra solo i nodi corrispondenti;
- selezionando un nodo filtrato vengono evidenziati anche i suoi antenati e i figli diretti, per leggerlo nel contesto;
- nella vista 3D le linee dei tag non selezionati vengono nascoste.

### Eliminare un tag

Il cestino nel pannello Tag rimuove il tag da **tutti** i nodi, ne cancella il colore e lo toglie dal filtro attivo. L'operazione è annullabile con `Ctrl+Z`.

---

## 11. Ricerca

### Ricerca nella mappa

`Ctrl+F` o pulsante **Cerca** apre il campo nella barra superiore. La ricerca:

- cerca in **titoli e note** dei nodi non nascosti;
- mostra il numero di corrispondenze;
- evidenzia i nodi trovati e attenua gli altri;
- non sposta la camera e non seleziona automaticamente i risultati.

> Un risultato che si trova dentro un ramo compresso viene contato, ma non è visibile sulla mappa finché non espandi quel ramo. Per trovarlo e aprirlo usa la ricerca della Struttura.

`Esc` chiude la ricerca e azzera il testo.

### Ricerca nella Struttura

Il campo del pannello Struttura è indipendente. Cerca in **titoli, note e tag**, filtra le righe, apre automaticamente il percorso dei risultati e mostra il conteggio. Resta attivo finché non lo cancelli.

### Differenze in breve

| Ricerca mappa (`Ctrl+F`) | Ricerca Struttura |
| --- | --- |
| Titoli e note | Titoli, note e tag |
| Evidenzia sulla mappa | Filtra l'albero |
| Nodi non nascosti; i rami compressi vanno espansi | Include anche i rami nascosti |
| Non naviga | Espande il percorso dei risultati |

---

## 12. Animazione

L'animazione crea una **sequenza ordinata di elementi** da mostrare uno alla volta, con selezione, centratura e nota visibile. È pensata per presentazioni e walkthrough.

### Creare una sequenza

1. Apri il pannello **Animazione** dalla barra.
2. Aggiungi elementi in due modi:
   - attiva **Seleziona sulla mappa** e clicca le card nell'ordine desiderato;
   - seleziona una card e premi **+** accanto al pulsante di selezione.
3. Ogni elemento riceve un badge numerato sulla card e compare nella lista **Sequenza**.

### Gestire la sequenza

| Comando | Effetto |
| --- | --- |
| Frecce su/giù | Sposta l'elemento nell'ordine |
| `×` | Rimuove l'elemento dalla sequenza |
| Cestino in alto | Svuota la sequenza |
| Clic sul titolo | Seleziona e centra l'elemento (a riproduzione ferma) |

La stessa card non può essere aggiunta due volte.

### Riprodurre

- **Avvia** parte dal primo elemento (o da dove era fermo).
- **Pausa** sospende; **Riprendi** continua.
- **Stop** ferma e riporta il cursore all'inizio.
- **Velocità** regola i secondi per elemento: da 1 a 8 secondi, con passi di 0,5 (predefinito 3).

Durante la riproduzione la sequenza non è modificabile. Ogni passo seleziona l'elemento, lo inquadra e mostra la nota; l'elemento corrente è evidenziato nella lista.

### Limiti

- La sequenza **non viene salvata**: ricaricando la pagina riparte vuota.
- Se un elemento viene eliminato dalla mappa, la riproduzione si ferma quando lo incontra.
- L'animazione non modifica la mappa; è solo una modalità di lettura.

Per una presentazione completa combina animazione, modalità **Presentazione** e, se vuoi, **Auto-orbita**.

---

## 13. Presentazione

`P` o pulsante **Presentazione** nasconde barra, pannelli e barra inferiore. Restano la mappa e un piccolo comando per uscire.

- `Esc` o **Esci** ripristina l'interfaccia.
- Puoi continuare a orbitare, spostare, zoomare e selezionare i nodi.
- Le note del nodo selezionato restano visibili.
- L'Auto-orbita, se attiva, continua.

Suggerimenti:

- Comprimi i rami che non servono e prepara una sequenza di animazione prima di entrare in presentazione.
- Usa lo schermo intero del browser (`F11` su Windows) per eliminare anche le barre del sistema.
- Le modifiche fatte in presentazione vengono salvate come sempre.

---

## 14. Dati, salvataggio e backup

### Salvataggio automatico

Orbita salva la mappa nel `localStorage` del browser:

- dopo circa 350 ms dall'ultima modifica;
- quando la pagina viene chiusa o ricaricata;
- `Ctrl+S` non scarica un file: mostra un promemoria che il salvataggio è automatico.

Non esistono pulsanti «Salva con nome» o «Nuova mappa»: il documento corrente è sempre quello salvato.

### Dove sono i dati

| Chiave | Contenuto |
| --- | --- |
| `orbita.doc.v1` | La mappa completa (nodi, layout, tema, tag) |
| `orbita.spread.v2` | La spaziatura scelta |
| `orbita.outline.width.v1` | Larghezza del pannello Struttura |
| `orbita.outline.view.v1` | Vista Elementi/Tag della Struttura |

I dati sono legati a **browser + profilo + indirizzo del sito**. Conseguenze:

- Un altro browser o un altro computer non vede la stessa mappa.
- La navigazione in incognito non conserva i dati alla chiusura.
- Cancellare i dati del sito elimina la mappa.
- Se l'app cambia dominio o percorso (es. da `localhost` a GitHub Pages, o da un repository a un altro), il `localStorage` precedente non è più accessibile.

### Quota e affidabilità

Il `localStorage` ha un limite tipico di circa 5 MB per sito. Mappe molto grandi, note lunghe e molti tag possono avvicinarsi al limite. Se il browser rifiuta il salvataggio, l'app non può avvisare in modo affidabile: esporta regolarmente una copia JSON delle mappe importanti.

### Esportare

**File → Esporta JSON**:

- propone un nome derivato dal titolo della mappa (es. `idee-in-orbita.json`);
- su Chrome ed Edge apre la finestra di salvataggio del sistema;
- su Firefox e Safari scarica il file nella cartella predefinita.

Il JSON contiene tutto il documento: nodi, gerarchia, note, marker, colori, tag e colori dei tag, layout e tema.

### Importare

**File → Importa JSON**:

- apre la scelta del file `.json`;
- sostituisce la mappa corrente **senza unire**;
- valida la struttura minima e mostra un errore se il file non è un documento Orbita;
- non importa la cronologia di annullamento.

Prima di importare, esporta la mappa corrente se vuoi poterla recuperare. Dopo l'importazione, `Ctrl+Z` non riporta alla mappa precedente.

### Strategia di backup consigliata

1. Esporta la mappa alla fine di ogni sessione importante.
2. Conserva i file con un nome che includa data e versione, ad esempio `progetto-2026-12-12.json`.
3. Tieni una copia su cloud o su un altro dispositivo.
4. Per spostare la mappa su un altro browser: esporta dal primo, importa nel secondo.

---

## 15. Scorciatoie da tastiera

Le scorciatoie globali non funzionano mentre scrivi in un campo di testo. In quel caso `Esc` toglie il focus dal campo.

### Navigazione

| Scorciatoia | Azione |
| --- | --- |
| Trascina con il tasto sinistro | Orbita la camera (3D) / sposta la vista (2D) |
| Trascina con il tasto destro | Sposta la vista (solo 3D) |
| Rotella | Zoom |
| `F` | Centra il nodo selezionato |
| `Ctrl+0` | Adatta tutta la mappa alla vista |
| `P` | Attiva/disattiva la presentazione |
| `?` | Apre la guida integrata |
| `Esc` | Chiude finestre, ricerca o presentazione; deseleziona |

### Modifica

| Scorciatoia | Azione |
| --- | --- |
| `Tab` | Nuovo figlio |
| `Enter` | Nuovo fratello |
| `F2` | Rinomina il nodo selezionato |
| `Ctrl+D` | Duplica il ramo |
| `Canc` / `Backspace` | Elimina il ramo |
| `Spazio` | Comprime/espande il ramo |
| `←` | Va al genitore |
| `→` | Primo figlio (o espande se compresso) |
| `↑` / `↓` | Fratello precedente/successivo |
| `Ctrl+Z` | Annulla |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Ripeti |
| `Ctrl+F` | Cerca nella mappa |
| `Ctrl+S` | Mostra il promemoria del salvataggio automatico |
| `1` `2` `3` `4` `5` | Cono, Orbita, Albero, Cubo, 2D |

### Mouse

| Azione | Effetto |
| --- | --- |
| Clic su card | Seleziona |
| Doppio clic su card | Rinomina inline |
| Trascina card su card | Sposta il ramo |
| Clic su chip tag | Filtra per quel tag |
| Clic su `−`/numero | Comprime/espande |
| Clic su occhio | Nasconde il ramo |
| Clic su riga Struttura | Seleziona e centra |
| Doppio clic su riga Struttura | Rinomina |

---

## 16. Flussi di lavoro

### Brainstorming rapido

1. Seleziona l'argomento centrale e rinominalo.
2. Premi `Tab`, scrivi la prima idea, `Invio` per confermare.
3. Continua con `Enter` per i fratelli e `Tab` per i dettagli.
4. Usa `Spazio` per chiudere i rami già esplorati.
5. Passa alla vista **Orbita** per vedere l'insieme.

### Studio e ricerca

1. Crea un ramo per ogni fonte o capitolo.
2. Aggiungi note con citazioni e riferimenti.
3. Assegna tag trasversali come `da-approfondire`, `citazione`, `domanda`.
4. Filtra per tag per creare percorsi di lettura.
5. Usa la vista **Albero** o **2D** per una lettura lineare.

### Progetto e roadmap

1. Struttura i rami per aree (Obiettivi, Attività, Rischi, Persone).
2. Usa i marker `✅`, `🎯`, `⏰` per lo stato.
3. Comprimi le aree concluse e nascondi ciò che non serve.
4. Prepara una sequenza di animazione per il punto della situazione.
5. Presenta con `P`.

### Presentazione

1. Comprimi i rami secondari.
2. Crea la sequenza in **Animazione**.
3. Imposta una velocità di 3–5 secondi per elemento.
4. Attiva **Presentazione** e avvia.
5. Esci con `Esc` per tornare a modificare.

---

## 17. Prestazioni e mappe grandi

Orbita disegna ogni card come elemento DOM e la scena 3D come WebGL. Non c'è virtualizzazione: con centinaia di nodi e molte note la fluidità può calare.

Consigli:

- Comprimi i rami chiusi: riducono le card visibili e il lavoro di layout.
- Nascondi i rami che non stai usando.
- Chiudi i pannelli Struttura/Dettagli quando non servono: più spazio e meno ridisegni.
- Preferisci la vista **2D** per mappe molto grandi o su hardware modesto.
- Evita note enormi su ogni nodo.
- Disattiva l'**Auto-orbita** mentre modifichi.
- Lavora con una scheda del browser alla volta su mappe pesanti.
- Per progetti enormi, dividi in più mappe JSON tematiche invece di crearne una gigantesca.

La build di produzione mostra un avviso di dimensione del bundle: è normale per un'app Three.js e non influisce sul funzionamento.

---

## 18. Risoluzione problemi

| Problema | Causa probabile | Soluzione |
| --- | --- | --- |
| Schermo vuoto o nero | WebGL disattivato o bloccato | Abilita l'accelerazione hardware, aggiorna il browser, prova Chrome/Edge |
| La mappa non si vede dopo la pubblicazione | Base path errato su GitHub Pages | Imposta `base` al percorso del repository (vedi [guida al rilascio](RILASCIO.md#62-configurare-il-base-path)) |
| La mappa è sparita | Dati del sito cancellati, altro profilo, navigazione in incognito, URL cambiato | Importa il backup JSON; controlla di essere sullo stesso indirizzo |
| L'importazione fallisce | File non JSON, JSON non valido, nodi mancanti | Verifica il file con un editor; usa un export di Orbita come modello |
| L'esportazione non apre la finestra | Browser senza File System Access API | Il file viene scaricato nella cartella predefinita |
| Le scorciatoie non rispondono | Il focus è in un campo di testo | Premi `Esc` o clicca sullo sfondo |
| Il filtro nasconde tutto | Nessun nodo ha i tag selezionati | Apri il pannello Tag e premi **Azzera** |
| L'animazione è vuota dopo il ricaricamento | La sequenza non viene salvata | Ricreala; la mappa invece è salvata |
| Le modifiche non vengono salvate | Quota `localStorage` esaurita o storage bloccato | Esporta subito, libera spazio, usa un browser normale |
| La mappa è lenta | Molte card visibili, hardware modesto | Comprimi/nascondi rami, usa il 2D, chiudi altre schede |
| Il titolo della scheda non cambia | Il titolo del documento è quello della radice | Rinomina l'argomento centrale |
| Non riesco a eliminare o nascondere la radice | Comportamento previsto | L'argomento centrale è l'ancora della mappa |

---

## 19. Domande frequenti

**Serve un account?**
No. Orbita non ha account, login o server.

**I dati vanno nel cloud?**
No. Restano nel `localStorage` del browser. L'unico modo per spostarli è esportare e importare JSON.

**Posso usare la stessa mappa su due computer?**
Non automaticamente. Esporta il JSON dal primo e importalo nel secondo. Le modifiche successive non si sincronizzano.

**Posso collaborare in tempo reale?**
No, al momento è un editor locale per un utente.

**Quante mappe posso avere?**
Una per browser/profilo/indirizzo. Usa file JSON separati per gestire più mappe e importali quando servono.

**Posso esportare in PDF, PNG o Markdown?**
L'interfaccia attuale esporta solo JSON. Il formato è documentato e leggibile, quindi può essere convertito con script esterni.

**Funziona offline?**
La build locale sì. L'app online non è una PWA con service worker: dopo il primo caricamento il browser può riusare la cache, ma non è garantito l'uso offline.

**Funziona su smartphone?**
L'interfaccia è progettata per desktop. Su mobile puoi aprire la mappa, ma pannelli e scorciatoie sono scomodi; l'editing intenso va fatto su computer.

**I tag creano collegamenti reali nella gerarchia?**
No, sono relazioni trasversali: collegano visivamente i nodi ma non cambiano il genitore.

**Posso recuperare un ramo eliminato?**
Sì, con `Ctrl+Z` nella stessa sessione. Dopo il ricaricamento la cronologia non è più disponibile: usa i backup JSON.

**Perché `Ctrl+S` non scarica un file?**
Perché il salvataggio è automatico. Il comando mostra solo un promemoria. Per una copia usa **File → Esporta JSON**.

---

## Appendice A — Formato JSON

L'esportazione produce un documento con questa struttura:

```json
{
  "version": 1,
  "id": "map-abc123",
  "title": "Benvenuto in Orbita",
  "rootId": "root",
  "nodes": {
    "root": {
      "id": "root",
      "parentId": null,
      "children": ["inizia"],
      "title": "Benvenuto in Orbita",
      "note": "Questa è una mappa di esempio: esplorala, modificala o parti da zero.",
      "markers": ["🎯"],
      "tags": ["esempio"]
    },
    "inizia": {
      "id": "inizia",
      "parentId": "root",
      "children": [],
      "title": "Inizia da qui",
      "markers": [],
      "tags": []
    }
  },
  "layout": "cone",
  "themeId": "nebula",
  "tagColors": {
    "esempio": "#38bdf8"
  },
  "createdAt": 1765000000000,
  "updatedAt": 1765000000000
}
```

### Campi del documento

| Campo | Tipo | Note |
| --- | --- | --- |
| `version` | `1` | Versione del formato |
| `id` | stringa | Identificatore del documento |
| `title` | stringa | Titolo mostrato nella scheda |
| `rootId` | stringa | Id dell'argomento centrale |
| `nodes` | oggetto | Mappa `id → nodo` |
| `layout` | stringa | `cone`, `orbit`, `tree`, `cube`, `flat` |
| `themeId` | stringa | `nebula`, `aurora`, `ember`, `daylight` |
| `tagColors` | oggetto | Colore per tag |
| `createdAt` / `updatedAt` | numero | Timestamp Unix in millisecondi |

### Campi di un nodo

| Campo | Obbligatorio | Note |
| --- | --- | --- |
| `id` | sì | Deve corrispondere alla chiave in `nodes` |
| `parentId` | sì | `null` per la radice |
| `children` | sì | Array di id |
| `title` | sì | Testo della card |
| `note` | no | Testo libero |
| `collapsed` | no | Ramo compresso |
| `hidden` | no | Ramo nascosto (la radice non può esserlo) |
| `color` | no | Colore esplicito del ramo |
| `markers` | sì | Array di emoji |
| `tags` | sì | Array di nomi di tag |

L'importazione è tollerante: normalizza i campi mancanti, scarta i figli che puntano a nodi inesistenti e riporta la radice visibile. Conserva comunque una copia del file originale.

Un esempio completo e importabile è [`docs/assets/orbita-esempio.json`](assets/orbita-esempio.json): contiene la stessa mappa mostrata al primo avvio, senza dati personali. Puoi usarlo come base o come riferimento per la struttura.

### Mappa vuota minima

Puoi salvare questo contenuto come `nuova-mappa.json` e importarlo per partire da zero:

```json
{
  "version": 1,
  "title": "Nuova mappa",
  "rootId": "root",
  "nodes": {
    "root": {
      "id": "root",
      "parentId": null,
      "children": [],
      "title": "Nuova mappa",
      "markers": [],
      "tags": []
    }
  },
  "layout": "cone",
  "themeId": "nebula",
  "tagColors": {}
}
```

---

## Appendice B — Dati salvati nel browser

| Chiave | Cosa contiene | Quando viene scritta |
| --- | --- | --- |
| `orbita.doc.v1` | Documento completo | Autosalvataggio, chiusura pagina |
| `orbita.spread.v2` | Spaziatura (0,75–2,2) | Modifica del cursore |
| `orbita.outline.width.v1` | Larghezza pannello Struttura | Ridimensionamento |
| `orbita.outline.view.v1` | `elements` o `tags` | Cambio vista |

Per eliminare tutto: nelle impostazioni del browser cancella i dati del sito. Prima esporta la mappa.

---

## Glossario

- **Argomento centrale / radice**: il nodo principale, unico e sempre visibile.
- **Ramo**: un nodo con i suoi discendenti.
- **Card**: la rappresentazione visiva di un nodo sulla mappa.
- **Layout**: la disposizione spaziale dei nodi.
- **Spread / spaziatura**: la distanza globale tra le card.
- **Marker**: icona emoji di stato applicata a un nodo.
- **Tag**: etichetta trasversale con colore, condivisibile tra nodi.
- **Anagrafica dei tag**: l'elenco dei tag creati, indipendente dai nodi che li usano.
- **Filtro**: modalità che mostra solo i nodi con i tag selezionati.
- **Breadcrumb**: il percorso dagli antenati al nodo selezionato.
- **Toast**: messaggio temporaneo di conferma o errore.
- **localStorage**: archivio locale del browser usato per il salvataggio.

---

*Manuale aggiornato a dicembre 2026. Per installazione, pubblicazione e release vedi la [guida al rilascio](RILASCIO.md).*
