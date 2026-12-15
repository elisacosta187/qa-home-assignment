# qa-home-assignment

Test della pagina **"Search colleagues"** di Talentware: scenari Gherkin per la user story e un
mini-progetto **Playwright + TypeScript** che ne automatizza una parte.

> As an employee, I want to search for a colleague by name or job title and narrow the list with
> filters, so that I can quickly find the right person and open their public profile.

**In breve**

- **Automatizzato**: 14 scenari nell'interfaccia (ricerca per nome o ruolo, filtri, card e profilo) e 4 test
  sull'API di ricerca. A ogni push la CI esegue solo i 4 scenari principali (`@smoke`): 3 nell'interfaccia
  e 1 sull'API. Gli altri si lanciano a mano, tutti o solo quelli API (vedi *CI*).
- **Da segnalare**: alcuni profili mostrano a un Employee la data di nascita del collega, non prevista dalla story;
  scorrendo le pagine dell'elenco, un collega compare due volte e un altro mai; gli spazi attorno al testo
  cercato non vengono ignorati.
- **Manuale**: ordinamento, paginazione, contenuto del profilo e i casi di ricerca che dipendono da una
  regola da confermare o da dati assenti, con il motivo di ciascuno.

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
npm run test:smoke          # solo @smoke: gli scenari principali, quelli della CI a ogni push
npm run test:regression     # solo @regression: tutti gli altri
npm run test:api            # solo i test sull'API (@api)
npm run test:debug          # passo passo, con Playwright Inspector
ENV=staging npm test        # altro ambiente
npm run report              # apre l'ultimo report HTML
```

Il login avviene una sola volta per run (`src/support/globalSetup.ts`) e la sessione viene riusata da
tutti gli scenari. È un *global setup* e non un test di setup per una ragione di sicurezza: Playwright
scrive nel report i parametri di ogni azione dei test, quindi anche la password digitata nel login.

Controlli statici: `npm run typecheck` e `npm run lint`.

## CI

Un solo workflow, `.github/workflows/e2e.yml`: type check, lint e test su Chromium. Report HTML e trace dei
fallimenti sono caricati come artifact. Quali test gira dipende dai tag:

| Avvio | Test eseguiti |
|---|---|
| **Ogni push**, su ogni branch | Solo `@smoke`: i 4 scenari principali (5 test) |
| **A mano**, *Actions → E2E tests → Run workflow* | A scelta nel campo *Tests to run*: `all` (default, tutti gli scenari automatizzati), `api` (solo i test sull'API), `regression` (tutti tranne `@smoke`) o `smoke` |

Nell'avvio a mano si sceglie anche l'ambiente (`test` o `staging`). Da terminale:

```bash
gh workflow run e2e.yml -f suite=all      # oppure api, regression, smoke
```

Un avvio a mano non interrompe quello di un push sullo stesso branch: i due run hanno gruppi di
concorrenza diversi. Si interrompe solo un run precedente dello stesso branch e della stessa suite.

**Perché solo `@smoke` a ogni push.** La consegna chiede di automatizzare 3 o 4 scenari. Gli scenari
automatizzati sono di più, ma a ogni push gira solo il set che corrisponde a quella richiesta: un
run breve e poco carico sull'ambiente condiviso, mentre il resto resta disponibile a richiesta. Il set è:

1. **Trovare un collega per parte del nome o del ruolo**, maiuscole ignorate (2 esempi): il cuore della story.
2. **Il filtro "Job title" restringe una ricerca**: copre i filtri insieme al testo cercato, cioè la
   combinazione dove è più probabile un errore. Il filtro Seniority da solo gira con `@regression`.
3. **Aprire il profilo pubblico da una card**: l'esito finale della story.
4. **API: senza sessione la ricerca risponde 401**. Come test API ho scelto questo perché verifica una
   parte del backend che dall'interfaccia non si può vedere: i dati dei colleghi non devono essere
   accessibili senza login. Gli altri test API ripetono regole già coperte dall'interfaccia.

Si usa solo Chromium: la story non ha comportamenti specifici del browser, e su un ambiente
condiviso tre browser triplicherebbero tempi e rischio di flaky senza aggiungere copertura utile.

## Struttura

```
config/            ambienti, credenziali da env, percorsi
features/          scenari Gherkin (automatizzati e manuali)
src/api/           client dell'API di ricerca
src/components/    elementi riusati in più pagine (Sidebar, ColleagueCard)
src/pages/         page object (Login, SearchColleagues, ColleagueProfile)
src/support/       login iniziale, fixture (page object e client API pronti all'uso), utility di testo
tests/             test Playwright (interfaccia e API)
.claude/rules/     regole per Claude Code su Gherkin, selettori e page object
```

**Page Object.** Gli elementi che compaiono in più pagine sono **componenti** e non pagine:
`Sidebar` viene composta in `BasePage`, da cui ereditano tutte le pagine autenticate. In questo modo
la navigazione si definisce una volta sola. `ColleagueCard` incapsula una card dei risultati
(nome, etichetta "You", apertura del profilo). I page object espongono azioni e letture di
dominio (`filterBy`, `resetFilters`, `resultsCount`, `pickColleague`). Le asserzioni stanno
nei test, così i page object restano riusabili per scenari diversi.

## Stato dell'applicazione

Verifica sul DOM reale di `app.test.talentware.ai`, 15 dicembre 2026, utente Employee di test: pagina di
ricerca e profili dei primi 12 colleghi in elenco.

**Campo di ricerca riattivato il 15 dicembre.** Alla prima verifica (14 dicembre) mancavano il campo
"Name or role", il filtro "Job title" e il ruolo su card e profili. Segnalato il problema, il team ha
risposto che la configurazione che li mostra agli utenti Employee era stata disattivata per delle prove e
l'ha riattivata. Gli scenari prima `@blocked` sono ora automatizzati o, dove serve, manuali con il motivo.

| Atteso dalla story | Trovato nell'app |
|---|---|
| Campo di testo "Name or role" | Presente. Cerca premendo "Search" o Invio, non mentre si scrive; il testo resta nell'URL (`nameOrRole`) |
| Filtro "Job title" | Presente, combinabile con il testo cercato |
| Ruolo mostrato sulle card | Presente in tutte e 12, sotto il nome |
| Ruolo nel profilo pubblico | Presente in tutti e 12 ("Job title"). Uno ha anche un campo "Position", con un valore diverso |
| Manager nel profilo pubblico | Presente in 6 su 12. Negli altri il campo non compare |
| Unità organizzativa, seniority, sede | Presenti in tutti e 12 |
| *(non previsto)* Data di nascita | **Visibile in 3 su 12** a un normale Employee |

Nessun errore in console o nelle chiamate di rete. La data di nascita è una possibile questione di privacy,
da chiarire con il PO (vedi *Punti aperti*).

La pagina usa `GET /api/employees/search`, con il testo nel parametro `nameOrRole`. Due comportamenti da
segnalare, visti sia nell'interfaccia sia sull'API:

- gli spazi iniziali e finali **non** vengono ignorati: con spazi attorno a un cognome esistente compare
  "No results";
- `%` e `_` restituiscono tutti i colleghi: sembrano trattati come caratteri jolly e non come testo.

**Bug: scorrendo l'elenco un collega non compare mai.** Con l'ordinamento A-Z e 12 colleghi per pagina, lo
stesso collega è l'ultimo di pagina 3 e il primo di pagina 4, mentre un altro non compare in nessuna
delle 21 pagine: il contatore dice 242, le persone diverse sono 241. Il risultato è lo stesso
ripetendo la lettura e si vede anche sull'API, dove succede pure in Z-A con altre persone. Chiedendo
all'API tutti i colleghi in una sola pagina ci sono tutti: il problema è nella divisione in pagine.

Problemi di accessibilità trovati verificando i selettori:

- le etichette di Seniority, Geography, Manager e Functional manager puntano a un `id` inesistente:
  quei filtri non hanno un nome accessibile;
- il link che apre il profilo da una card non ha testo né `aria-label`.

## Scenari

Tutti gli scenari sono nei file `.feature`, che sono **documentazione**: non vengono eseguiti. Quelli
senza tag `@manual` o `@blocked` hanno un test con lo stesso titolo in `tests/`, dove i passi sono
`test.step` leggibili anche nel report.

Ho scelto test Playwright normali invece di un runner Gherkin (es. `playwright-bdd`): per pochi
scenari evita un passaggio di generazione e un livello di step definitions, e il debug è più diretto.
Il costo è che `.feature` e test vanno tenuti allineati a mano.

| Tag | Significato |
|---|---|
| `@smoke` | Scenari principali: girano in CI a ogni push |
| `@regression` | Tutti gli altri comportamenti da verificare a ogni rilascio: in CI a mano |
| `@manual` | Verifica manuale (motivo indicato nello scenario o qui sotto) |
| `@blocked` | Non eseguibile: richiede una funzione assente nell'ambiente di test (oggi nessuno scenario) |
| `@search`, `@filters`, `@profile` | Area funzionale (a livello di feature) |
| `@api` | Test sull'API, senza interfaccia (solo in `tests/`) |

### Cosa è automatizzato e perché

| Scenario | Tag | Perché |
|---|---|---|
| Il filtro Seniority elenca solo i colleghi con quella seniority | `@regression` | Un filtro da solo, senza testo: a ogni push i filtri sono già coperti dal filtro "Job title". Il valore si legge a runtime da un profilo. Le card non lo mostrano, quindi il test riapre i primi 3 profili trovati |
| Un filtro che non trova nessuno mostra "No results" | `@regression` | Caso negativo, deterministico: un valore casuale applicato tramite l'URL della ricerca |
| "Reset filters" riporta tutti i colleghi | `@regression` | Confronta il contatore prima del filtro e dopo il reset |
| Apertura del profilo pubblico da una card | `@smoke` | È il valore finale della story ("open their public profile"). Controlla solo i campi presenti in ogni profilo: gli altri dipendono dalla persona |
| Parte del nome o del ruolo trova il collega, maiuscole ignorate (2 esempi) | `@smoke` | È il cuore della story. Un esempio cerca con "Search" e minuscole, l'altro con Invio e maiuscole; ogni card trovata deve contenere il testo nel nome o nel ruolo |
| Una ricerca che non trova nessuno mostra "No results" | `@regression` | Caso negativo della ricerca |
| Testo in mezzo a una parola trova il collega | `@regression` | Verifica che la ricerca sia "contiene" e non "inizia con" |
| Una ricerca vuota riporta tutti i colleghi | `@regression` | Svuotare il campo non deve lasciare la lista filtrata |
| Testo che sembra codice è trattato come testo | `@regression` | Sicurezza di base: nessuno script eseguito, solo "No results" |
| Il filtro "Job title" restringe una ricerca | `@smoke` | Combinazione di testo e filtro |
| Una combinazione di filtro e testo senza risultati | `@regression` | Caso negativo della combinazione |
| "Reset filters" svuota anche il testo cercato | `@regression` | Dopo testo e filtro "Job title", il reset riporta campo vuoto, filtri a "Choose..." e tutti i colleghi (vedi *Assunzioni*) |
| Etichetta "You" sulla propria card | `@regression` | Il nome si legge da "My profile" e si cerca: la propria card, e solo quella, ha "You" |
| La card mostra iniziali, nome e ruolo | `@regression` | Nome e ruolo della card devono coincidere con quelli del profilo |
| API: parte di un cognome o di un ruolo trova il collega, maiuscole ignorate | `@regression` | Stessa regola verificata sul backend, più veloce e indipendente dall'interfaccia |
| API: un testo che non trova nessuno restituisce una lista vuota | `@regression` | Caso negativo della ricerca testuale |
| API: senza sessione risponde 401 | `@smoke` | I dati dei colleghi non devono essere pubblici. Dall'interfaccia non si può verificare |

**Dati.** L'ambiente è condiviso e cambia nel tempo, quindi nessun test usa nomi o totali fissi.
Gli scenari scelgono a runtime un collega tra quelli elencati e ne ricavano i dati da verificare. Il
collega scelto è nella prima pagina della lista completa, ordinata A-Z: cercando una parte del suo nome
resta nella prima pagina dei risultati, che sono un sottoinsieme nello stesso ordine.

**Attesa dei risultati.** La ricerca non ricarica la pagina: per un attimo restano le card della ricerca
precedente. `search` e `filterBy` aspettano la risposta dell'API e che il contatore mostri il nuovo totale.

### Cosa resta manuale e perché

- **Spazi iniziali e finali ignorati**: va confermato con il PO che sia la regola voluta. Oggi fallisce:
  gli spazi non vengono tolti e la ricerca non trova nessuno (vedi *Stato dell'applicazione*).
- **Nomi con accenti, apostrofi e trattini**: nell'ambiente condiviso oggi non ci sono colleghi con nomi
  così e un test non può crearli (vedi *Limiti del progetto*).
- **Ordinamento A-Z / Z-A**, per due motivi:
  - *regola da confermare*: la story non dice come si ordina. Nell'app l'ordine è per cognome e ignora
    maiuscole, spazi e punteggiatura ("Danchi" viene prima di "Da Vinci"). Va confermato con il PO che
    sia quello voluto, accenti compresi;
  - *bug nella visualizzazione dei colleghi*: scorrendo l'elenco ordinato un collega è ripetuto e uno
    manca (vedi *Stato dell'applicazione*). Va prima corretto.
- **Paginazione (12 per pagina, mantenimento dei filtri tra le pagine)**: si può automatizzare, ricavando
  i valori attesi dal contatore. Oggi però il controllo più importante, che nessun collega sia ripetuto o
  mancante, fallirebbe per il bug descritto in *Stato dell'applicazione*. È da aggiungere appena il bug
  è corretto.
- **Contenuto del profilo** (campi mancanti, assenza di dati privati): va prima definito cosa è
  "privato", a partire dalla data di nascita, e cosa mostrare quando un dato manca.

**Fuori scope** (da consegna): "Send message", modifica del profilo, altre pagine, prestazioni con
grandi volumi.

## Assunzioni

- La ricerca è "contiene" (non solo "inizia con") ed è applicata a nome e ruolo (verificato).
- Una ricerca vuota mostra tutti i colleghi (verificato); spazi iniziali e finali dovrebbero essere
  ignorati, ma oggi non lo sono.
- "Reset filters" svuota anche il campo di ricerca, non solo i filtri (verificato). Il campo sta nella
  stessa sezione dei filtri, sopra "Filter by:", e il pulsante agisce su tutta la sezione: dal punto di
  vista dell'utente è un unico modo per ripartire da zero. Lasciare il testo darebbe una lista ancora
  ristretta subito dopo un "reset", che sarebbe più difficile da capire.
- Il contatore mostra il totale dei risultati, non solo quelli della pagina corrente (verificato).
- I filtri si applicano solo premendo "Search"; "Reset filters" ha effetto immediato (verificato).
- Il profilo pubblico è in sola lettura per un Employee.

## Punti aperti

### Risolto: campo di ricerca per nome o ruolo

Segnalato come bloccante il 15 dicembre: il campo, il filtro "Job title" e il ruolo su card e profili non
erano visibili agli Employee. Era una configurazione disattivata per delle prove, riattivata lo stesso
giorno dal team. Gli scenari sono stati aggiornati di conseguenza.

### Per il team di sviluppo: spazi attorno al testo cercato

Cercando un cognome esistente con spazi prima e dopo compare "No results": il testo arriva all'API così
com'è. Da correggere se il PO conferma che gli spazi vanno ignorati, come è normale aspettarsi.

### Per il PO: data di nascita nel profilo pubblico

In 3 dei 12 profili controllati un Employee vede la data di nascita del collega. La story non la elenca
tra le informazioni condivise (unità organizzativa, ruolo, manager, seniority, sede). Da chiarire, anche
con HR o chi si occupa di privacy: è una scelta, magari del singolo dipendente, o un dato esposto per
errore?

### Per il team frontend: `data-testid` sugli elementi interagibili

La richiesta è aggiungere un `data-testid` stabile e univoco a **tutti gli elementi interagibili**
della pagina: filtri e relative opzioni, "Search", "Reset filters", ordinamento, paginazione, link
delle card e campo di ricerca. Serve anche sul contatore, sulla card e sulle sue
iniziali, che non sono interagibili ma vengono letti dai test. Oggi la pagina non ne espone nessuno e alcuni selettori
dipendono dalla struttura del DOM.

I test id non sostituiscono l'accessibilità: vanno corretti anche `for`/`id` delle etichette dei filtri
e va dato un nome al link della card.

## Selettori

Verificati sul DOM reale. Ordine di preferenza: **`data-testid`**, poi **ruolo e nome accessibile**
(`getByRole`), etichetta e **testo di dominio stabile** ("No results", "You"). Oggi la pagina non espone
nessun `data-testid`, quindi i test partono dal ruolo. CSS e XPath sono l'ultima risorsa e restano
incapsulati nei page object.

- **Facile**: voce della sidebar, campo di ricerca (ruolo `searchbox`, etichetta "Search": "Name or
  role" è solo il placeholder), pulsanti "Search" e "Reset filters", nome e ruolo sulla card, titolo del
  profilo, campi del profilo (sono `dt`/`dd`, quindi ruolo `term`), testo "No results".
- **Difficile**:
  - il **contatore**, un badge senza etichetta: si legge come elemento successivo al titolo
    "Colleagues";
  - le **card**: anche alcuni filtri sono `listitem`, quindi si tengono solo quelli con un titolo;
  - i **filtri** Seniority, Geography e Manager: l'etichetta non è collegata al campo, quindi si
    parte dal testo dell'etichetta e si risale al contenitore. Il popup di ogni filtro ha una casella di
    ricerca, usata per scegliere il valore: "Job title" carica solo i primi 30 ruoli;
  - le **iniziali** sulla card: nessun ruolo né etichetta, si trovano per posizione dopo il link;
  - il **proprio nome** in "My profile": il titolo è "Your profile", il nome è l'intestazione accanto
    alla foto.

Le richieste al team frontend sono in *Punti aperti*.

## Uso dell'AI

- **Strumento**: Claude Code, con Claude in Chrome per leggere il DOM reale dell'app.
- **Come l'ho guidato**: un piano a fasi, poi una richiesta per volta. Le convenzioni su Gherkin, selettori
  e page object sono in `.claude/rules/`. Davanti al campo di ricerca mancante ho deciso io di tenere
  quegli scenari `@blocked`, automatizzare ciò che esiste e segnalarlo al team. Quando il campo è stato
  riattivato, Claude ha riletto il DOM e ha aggiornato page object, test e scenari.
- **Cosa ho cambiato a mano**: scaffolding iniziale, credenziali in `.env` e nei secret, script `test:debug`.
- **Cosa ho corretto**: Claude aveva scritto che il manager non c'è nei profili dopo averne guardato uno
  solo. Alla fine ho chiesto una revisione critica di tutto il lavoro: su 12 profili il manager c'è in 6, ed
  è emersa la data di nascita. Anche il test del profilo dipendeva da campi che non tutti hanno.
- **Cosa ho scartato**: `playwright-bdd`, troppa struttura per quattro scenari, e i primi selettori, scritti
  senza vedere l'app.

## Limiti del progetto

1. **Dati non controllati.** L'ambiente è condiviso: i test ricavano i dati a runtime, ma i casi che
   richiedono una persona precisa (es. un nome con accenti, oggi assente) non sono automatizzabili in
   modo stabile.
   *Serve*: un tenant di test con dati seedati e ripristinabili. *Chi coinvolgere*: backend/DevOps.
2. **Selettori senza `data-testid`.** Contatore e card dipendono dalla struttura del DOM.
   *Serve*: una convenzione sui test id concordata e verificata in code review. *Chi coinvolgere*:
   il team frontend.
