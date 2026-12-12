# qa-home-assignment

Test della pagina **"Search colleagues"** di Talentware: scenari Gherkin per la user story e un
mini-progetto **Playwright + TypeScript** che ne automatizza una parte.

> As an employee, I want to search for a colleague by name or job title and narrow the list with
> filters, so that I can quickly find the right person and open their public profile.

## Installazione

Requisiti: Node.js LTS (≥ 20).

```bash
npm ci
npx playwright install chromium
cp .env.example .env   # poi inserisci le credenziali
```

## Configurazione

| Variabile | Default | Descrizione |
|---|---|---|
| `ENV` | `test` | Ambiente: `test` (`https://app.test.talentware.ai`) o `staging` (segnaposto) |
| `BASE_URL` | – | Sovrascrive l'URL dell'ambiente (es. un deploy di preview) |
| `TW_USERNAME` / `TW_PASSWORD` | – | Utente Employee di test |

Gli ambienti sono definiti in `config/environments.ts`. Le credenziali **non sono mai nel
repository**: in locale stanno in `.env` (ignorato da git), in CI nei secret GitHub
`TW_USERNAME` e `TW_PASSWORD` (*Settings → Secrets and variables → Actions*).

## Esecuzione

```bash
npm test                    # tutti gli scenari automatizzati
npm run test:smoke          # solo @smoke
npm run test:regression     # solo @regression
ENV=staging npm test        # altro ambiente
npm run report              # apre l'ultimo report HTML
```

`npm test` esegue prima `bddgen`, che genera i test Playwright dai file `.feature` nella cartella
`.features-gen/` (non versionata). Il login avviene una sola volta per run (`tests/auth.setup.ts`)
e la sessione viene riusata da tutti gli scenari.

Controlli statici: `npm run typecheck` e `npm run lint`.

## CI

`.github/workflows/e2e.yml` gira **a ogni push** (su ogni branch) e sulle pull request: type check,
lint, test su Chromium. Report HTML e trace dei fallimenti sono caricati come artifact. Da
*Actions → E2E tests → Run workflow* si può lanciare a mano scegliendo ambiente e tag.

Si usa solo Chromium: la story non ha comportamenti specifici del browser, e su un ambiente
condiviso tre browser triplicherebbero tempi e rischio di flaky senza aggiungere copertura utile.

## Struttura

```
config/            ambienti, credenziali da env, percorsi
features/          scenari Gherkin (automatizzati e manuali)
src/components/    elementi riusati in più pagine (Sidebar, ColleagueCard)
src/pages/         page object (Login, SearchColleagues, ColleagueProfile)
src/steps/         step definitions dei soli scenari automatizzati
src/support/       fixture, contesto dello scenario, utility di testo
tests/             setup del login
```

**Page Object.** Gli elementi che compaiono in più pagine sono **componenti** e non pagine:
`Sidebar` viene composta in `BasePage`, da cui ereditano tutte le pagine autenticate. In questo modo
la navigazione si definisce una volta sola. `ColleagueCard` incapsula una card dei risultati
(nome, ruolo, etichetta "You", apertura del profilo). I page object espongono azioni e letture di
dominio (`search`, `filterByJobTitle`, `resultsCount`, `listedColleagues`). Le asserzioni stanno
negli step, così i page object restano riusabili per scenari diversi.

## Scenari

Tutti gli scenari sono nei file `.feature`. Quelli con tag `@manual` sono documentati ma non
generati come test (filtro `not @manual` in `playwright.config.ts`).

| Tag | Significato |
|---|---|
| `@smoke` | Percorso principale della story, da far girare sempre e per primo |
| `@regression` | Comportamenti da verificare a ogni rilascio |
| `@manual` | Verifica manuale (motivo indicato nello scenario o qui sotto) |
| `@search`, `@filters`, `@profile` | Area funzionale (a livello di feature) |

### Cosa è automatizzato e perché

| Scenario | Tag | Perché |
|---|---|---|
| Ricerca per parte del nome o del ruolo, ignorando maiuscole e minuscole, con il pulsante "Search" o con Invio (Outline, 2 esempi) | `@smoke` | È il cuore della story. Le asserzioni non dipendono dai dati: ogni card deve contenere il testo cercato e il contatore deve essere coerente con le card |
| Ricerca senza corrispondenze: "No results" | `@regression` | Caso negativo, deterministico grazie a una stringa casuale |
| Filtro "Job title" combinato con la ricerca testuale | `@regression` | Verifica che filtri e testo si combinino. Le asserzioni sono relative al conteggio prima del filtro |
| Apertura del profilo pubblico da una card | `@smoke` | È il valore finale della story ("open their public profile") |

**Dati.** L'ambiente è condiviso e cambia nel tempo, quindi nessun test usa nomi o totali fissi.
Gli scenari scelgono a runtime un collega tra quelli elencati (escluso l'utente corrente) e ne
ricavano il testo da cercare e il ruolo da filtrare.

### Cosa resta manuale e perché

- **Reset filters** e **etichetta "You"**: sono i prossimi candidati all'automazione. Li ho lasciati
  fuori per stare nei 3-4 scenari richiesti. Per "You" serve inoltre ricavare il nome visualizzato
  dell'utente di test dall'app.
- **Ordinamento A-Z / Z-A**: la regola non è specificata (nome o cognome? accenti? maiuscole?).
  Automatizzarlo su una regola indovinata produrrebbe falsi allarmi. Va prima chiarito con il PO.
- **Paginazione (12 per pagina, mantenimento dei filtri tra le pagine)**: dipende dal volume di dati
  presenti, che in un ambiente condiviso non controllo.
- **Casi limite di input** (spazi, ricerca vuota, accenti, caratteri speciali): valore basso rispetto
  al costo di mantenerli. Alcuni contengono domande aperte per il PO.
- **Contenuto del profilo** (campi mancanti, assenza di dati privati): richiede dati specifici e la
  definizione di cosa è "privato".

**Fuori scope** (da consegna): "Send message", modifica del profilo, altre pagine, prestazioni con
grandi volumi.

## Assunzioni

- La ricerca è "contiene" (non solo "inizia con") ed è applicata a nome e ruolo.
- Una ricerca vuota mostra tutti i colleghi; spazi iniziali e finali vengono ignorati.
- Il contatore mostra il totale dei risultati, non solo quelli della pagina corrente.
- "Reset filters" azzera i filtri ma non il testo di ricerca.
- Il filtro "Job title" propone i ruoli esistenti, con lo stesso testo mostrato sulle card.
- Il profilo pubblico è in sola lettura per un Employee.

## Selettori

Ordine di preferenza: **ruolo e nome accessibile** (`getByRole`, `getByLabel`), poi **testo di
dominio stabile** ("No results", "You"), poi **`data-testid`**. Il CSS è l'ultima risorsa e resta
incapsulato nei page object. Dove l'interfaccia potrebbe cambiare forma, il locator combina più
strategie con `.or()`: per esempio il filtro funziona sia con una `<select>` nativa sia con una
combobox custom.

- **Facile**: campo "Name or role", pulsanti "Search" e "Reset filters", voce della sidebar, testo
  "No results". Hanno etichette visibili e stabili.
- **Difficile**: il **contatore** (è un numero accanto al titolo, senza etichetta propria) e la
  **struttura interna della card** (nome e ruolo). Sono i punti più fragili. La proposta al team
  frontend è aggiungere `data-testid` su contatore, card, nome e ruolo.

## Uso dell'AI

<!-- TODO: da completare a mano a fine progetto: deve raccontare la tua esperienza. -->

- **Strumento**: Claude Code.
- **Come l'ho guidato**: …
- **Cosa ho cambiato a mano**: …
- **Cosa ho scartato**: …

## Limiti del progetto

<!-- TODO: rivedere a fine progetto. -->

1. **Dati non controllati.** L'ambiente è condiviso, quindi paginazione, ordinamento e casi
   specifici (colleghi senza manager, nomi con accenti) non sono automatizzabili in modo stabile.
   *Serve*: un tenant di test con dati seedati e ripristinabili. *Chi coinvolgere*: backend/DevOps.
2. **Selettori senza `data-testid`.** Contatore e card dipendono dalla struttura del DOM.
   *Serve*: una convenzione sui test id concordata e verificata in code review. *Chi coinvolgere*:
   il team frontend.
3. **Solo Chromium, nessun controllo visuale o di accessibilità.** *Serve*: un progetto con axe e
   screenshot di riferimento, e budget di tempo in CI. *Chi coinvolgere*: design e frontend.
