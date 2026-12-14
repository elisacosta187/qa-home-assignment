# qa-home-assignment

Test della pagina **"Search colleagues"** di Talentware: scenari Gherkin per la user story e un
mini-progetto **Playwright + TypeScript** che ne automatizza una parte.

> As an employee, I want to search for a colleague by name or job title and narrow the list with
> filters, so that I can quickly find the right person and open their public profile.

**In breve**

- **Automatizzato**: 4 scenari nell'interfaccia (filtri e apertura del profilo) e 4 test sull'API di ricerca.
- **Bloccato**: la ricerca per nome o ruolo, cuore della story. Nell'ambiente di test il campo non c'è,
  quindi è verificata solo sull'API.
- **Da segnalare**: alcuni profili mostrano a un Employee la data di nascita del collega, non prevista dalla story;
  scorrendo le pagine dell'elenco, un collega compare due volte e un altro mai.
- **Manuale**: ordinamento, paginazione, etichetta "You" e contenuto del profilo, con il motivo di ciascuno.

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
npm run test:debug          # passo passo, con Playwright Inspector
ENV=staging npm test        # altro ambiente
npm run report              # apre l'ultimo report HTML
```

Il login avviene una sola volta per run (`src/support/globalSetup.ts`) e la sessione viene riusata da
tutti gli scenari. È un *global setup* e non un test di setup per una ragione di sicurezza: Playwright
scrive nel report i parametri di ogni azione dei test, quindi anche la password digitata nel login.

Controlli statici: `npm run typecheck` e `npm run lint`.

## CI

`.github/workflows/e2e.yml` gira **a ogni push** (su ogni branch), una volta sola: type check,
lint, test su Chromium. Report HTML e trace dei fallimenti sono caricati come artifact. Da
*Actions → E2E tests → Run workflow* si può lanciare a mano scegliendo ambiente e tag.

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

Verifica sul DOM reale di `app.test.talentware.ai`, 14 dicembre 2026, utente Employee di test: pagina di
ricerca e profili dei primi 12 colleghi in elenco. La pagina **non corrisponde alla story** in alcuni punti centrali:

| Atteso dalla story | Trovato nell'app |
|---|---|
| Campo di testo "Name or role" | **Assente**: la pagina offre solo filtri a tendina |
| Filtro "Job title" | **Assente** tra gli 11 filtri presenti |
| Ruolo mostrato sulle card | **Assente** in tutte e 12: solo iniziali e nome (più "You" sulla propria) |
| Ruolo nel profilo pubblico | **Assente** in tutti e 12, anche se l'API ha il ruolo di ognuno. Uno solo ha un campo "Position", con un valore diverso da quel ruolo |
| Manager nel profilo pubblico | Presente in 6 su 12. Negli altri il campo non compare |
| Unità organizzativa, seniority, sede | Presenti in tutti e 12 |
| *(non previsto)* Data di nascita | **Visibile in 3 su 12** a un normale Employee |

Nessun errore in console o nelle chiamate di rete. La story chiede il campo di ricerca in modo esplicito
ed è il suo cuore: la sua assenza è un **difetto bloccante da segnalare al team di sviluppo**. La data di
nascita è invece una possibile questione di privacy, da chiarire con il PO (vedi *Punti aperti*).

**Il backend invece la supporta già.** `GET /api/employees/search`, la chiamata usata dalla pagina,
accetta un parametro `nameOrRole` e restituisce anche il ruolo (`jobTitle`), che le card non mostrano.
Il parametro è stato trovato per tentativi con Claude, senza documentazione dell'API: va confermato con
il team backend.
Due comportamenti da segnalare:

- gli spazi iniziali e finali **non** vengono ignorati: con spazi attorno a un cognome esistente non
  trova nessuno;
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
| `@smoke` | Percorso principale, da far girare sempre e per primo |
| `@regression` | Comportamenti da verificare a ogni rilascio |
| `@manual` | Verifica manuale (motivo indicato nello scenario o qui sotto) |
| `@blocked` | Non eseguibile: richiede una funzione assente nell'ambiente di test |
| `@search`, `@filters`, `@profile` | Area funzionale (a livello di feature) |
| `@api` | Test sull'API, senza interfaccia (solo in `tests/`) |

**La CI verde copre la ricerca testuale solo sull'API, non nell'interfaccia.** Tutta la feature
`search-colleagues.feature` è `@blocked`: gli scenari descrivono la story com'è scritta e torneranno
attivi quando il campo sarà disponibile.

### Cosa è automatizzato e perché

| Scenario | Tag | Perché |
|---|---|---|
| Il filtro Seniority elenca solo i colleghi con quella seniority | `@smoke` | È il modo in cui oggi si restringe la lista. Il valore si legge a runtime da un profilo. Le card non lo mostrano, quindi il test riapre i primi 3 profili trovati |
| Un filtro che non trova nessuno mostra "No results" | `@regression` | Caso negativo, deterministico: un valore casuale applicato tramite l'URL della ricerca |
| "Reset filters" riporta tutti i colleghi | `@regression` | Confronta il contatore prima del filtro e dopo il reset |
| Apertura del profilo pubblico da una card | `@smoke` | È il valore finale della story ("open their public profile"). Controlla solo i campi presenti in ogni profilo: gli altri dipendono dalla persona |
| API: parte di un cognome o di un ruolo trova il collega, maiuscole ignorate | `@smoke` | È il cuore della story: finché manca il campo si può verificare solo qui |
| API: un testo che non trova nessuno restituisce una lista vuota | `@regression` | Caso negativo della ricerca testuale |
| API: senza sessione risponde 401 | `@regression` | I dati dei colleghi non devono essere pubblici |

**Dati.** L'ambiente è condiviso e cambia nel tempo, quindi nessun test usa nomi o totali fissi.
Gli scenari scelgono a runtime un collega tra quelli elencati e ne ricavano i dati da verificare.

### Cosa resta manuale e perché

- **Etichetta "You"**: prossimo candidato all'automazione. Senza ricerca testuale la propria card va
  cercata pagina per pagina.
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

Le prime tre righe riguardano la ricerca testuale, oggi verificabile solo sull'API (vedi *Stato
dell'applicazione*).

- La ricerca è "contiene" (non solo "inizia con") ed è applicata a nome e ruolo (verificato sull'API).
- Una ricerca vuota mostra tutti i colleghi (verificato sull'API); spazi iniziali e finali dovrebbero
  essere ignorati, ma oggi l'API non lo fa.
- "Reset filters" azzera i filtri ma non il testo di ricerca.
- Il contatore mostra il totale dei risultati, non solo quelli della pagina corrente (verificato).
- I filtri si applicano solo premendo "Search"; "Reset filters" ha effetto immediato (verificato).
- Il profilo pubblico è in sola lettura per un Employee.

## Punti aperti

### Per il team di sviluppo: campo di ricerca per nome o ruolo (bloccante)

- **Atteso**: nella pagina "Search colleagues" c'è il campo "Name or role", come chiede la story.
- **Trovato**: con l'utente Employee di test il campo non c'è. Mancano anche il filtro "Job title" e il
  ruolo sulle card.
- **Indizio**: l'API supporta già la ricerca (`nameOrRole`) e restituisce il ruolo, quindi sembra mancare
  solo la parte di interfaccia. Da verificare se dipende dalla configurazione del tenant o da un rilascio
  non ancora arrivato in questo ambiente.

Il PO va coinvolto solo se il campo è stato tolto di proposito: in quel caso va aggiornata la story. Fino
alla correzione, gli scenari di ricerca testuale restano `@blocked`.

### Per il PO: data di nascita nel profilo pubblico

In 3 dei 12 profili controllati un Employee vede la data di nascita del collega. La story non la elenca
tra le informazioni condivise (unità organizzativa, ruolo, manager, seniority, sede). Da chiarire, anche
con HR o chi si occupa di privacy: è una scelta, magari del singolo dipendente, o un dato esposto per
errore?

### Per il team frontend: `data-testid` sugli elementi interagibili

La richiesta è aggiungere un `data-testid` stabile e univoco a **tutti gli elementi interagibili**
della pagina: filtri e relative opzioni, "Search", "Reset filters", ordinamento, paginazione, link
delle card e, quando ci sarà, il campo di ricerca. Serve anche sul contatore e sulla card, che non sono
interagibili ma vengono letti dai test. Oggi la pagina non ne espone nessuno e alcuni selettori
dipendono dalla struttura del DOM.

I test id non sostituiscono l'accessibilità: vanno corretti anche `for`/`id` delle etichette dei filtri
e va dato un nome al link della card.

## Selettori

Verificati sul DOM reale. Ordine di preferenza: **`data-testid`**, poi **ruolo e nome accessibile**
(`getByRole`), etichetta e **testo di dominio stabile** ("No results", "You"). Oggi la pagina non espone
nessun `data-testid`, quindi i test partono dal ruolo. CSS e XPath sono l'ultima risorsa e restano
incapsulati nei page object.

- **Facile**: voce della sidebar, pulsanti "Search" e "Reset filters", titolo del profilo, campi del
  profilo (sono `dt`/`dd`, quindi ruolo `term`), testo "No results".
- **Difficile**:
  - il **contatore**, un badge senza etichetta: si legge come elemento successivo al titolo
    "Colleagues";
  - le **card**: anche alcuni filtri sono `listitem`, quindi si tengono solo quelli con un titolo;
  - i **filtri** Seniority, Geography e Manager: l'etichetta non è collegata al campo, quindi si
    parte dal testo dell'etichetta e si risale al contenitore.

Le richieste al team frontend sono in *Punti aperti*.

## Uso dell'AI

- **Strumento**: Claude Code, con Claude in Chrome per leggere il DOM reale dell'app.
- **Come l'ho guidato**: un piano a fasi, poi una richiesta per volta. Le convenzioni su Gherkin, selettori
  e page object sono in `.claude/rules/`. Davanti al campo di ricerca mancante ho deciso io di tenere
  quegli scenari `@blocked` e automatizzare ciò che esiste.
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
3. **Solo Chromium, nessun controllo visuale o di accessibilità.** *Serve*: un progetto con axe e
   screenshot di riferimento, e budget di tempo in CI. *Chi coinvolgere*: design e frontend.
