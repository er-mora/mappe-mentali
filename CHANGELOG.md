# Changelog

Tutte le modifiche importanti di Orbita sono documentate in questo file.

Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e il progetto usa il [Semantic Versioning](https://semver.org/lang/it/).

## [Non rilasciato]

### Aggiunto

- Cinque layout della mappa: Cono, Orbita, Albero, Cubo e 2D.
- Editing completo dei nodi: titolo, nota, colore del ramo, marker e tag.
- Aggiunta rapida di figli e fratelli, rinomina inline, duplicazione ed eliminazione dei rami.
- Trascinamento dei rami per riorganizzare la gerarchia.
- Pannello Struttura ridimensionabile con viste Elementi e Tag, ricerca e visibilità dei rami.
- Pannello Dettagli con breadcrumb, statistiche e azioni sul ramo.
- Tag trasversali con anagrafica, colori personalizzati, filtri multi-tag e collegamenti tra nodi.
- Ricerca nella mappa e nella struttura.
- Animazione con sequenza ordinata, velocità regolabile e modalità di selezione sulla mappa.
- Modalità presentazione.
- Temi Nebula, Aurora, Ember e Daylight.
- Salvataggio automatico nel browser e import/export JSON.
- Mappa di esempio «Benvenuto in Orbita», generica e senza dati personali, disponibile anche come JSON importabile.
- Immagine Docker multi-architettura pubblicata su GitHub Container Registry.
- Workflow GitHub Actions per build e push dell'immagine.
- Guida di funzionamento integrata nell'app, con sezioni Basi, Organizzare, Presentare e Dati.
- Manuale utente e guida al rilascio.
- Licenza GNU GPL v3.0 o successiva e file `LICENSE`.

### Note

- La sequenza di animazione non viene salvata tra una sessione e l'altra.
- I dati restano nel `localStorage` del browser; per il backup usare l'esportazione JSON.
