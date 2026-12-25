<div align="center">

<img src="docs/media/mark.png" width="84" alt="Nirkh logo" />

<h1>Nirkh</h1>

<h3>Pakistan's market prices, open to all</h3>

<p>Closing prices for every PSX listing and daily prices for every mutual fund MUFAP lists, on a fast website and a free JSON API. <em>Nirkh</em> (نرخ) is Urdu for the quoted price.</p>

<p>
  <a href="#in-one-minute"><strong>Overview</strong></a> ·
  <a href="#the-website"><strong>Website</strong></a> ·
  <a href="#use-the-api"><strong>API</strong></a> ·
  <a href="#architecture"><strong>Architecture</strong></a> ·
  <a href="#engineering-decisions"><strong>Engineering</strong></a> ·
  <a href="#tech-stack"><strong>Tech stack</strong></a> ·
  <a href="#run-it-locally"><strong>Run locally</strong></a>
</p>

<p>
  <a href="https://github.com/Sohaib-Sarwar/Nirkh/actions/workflows/ci.yml"><img src="https://github.com/Sohaib-Sarwar/Nirkh/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <img src="https://img.shields.io/badge/React-19-20232a?logo=react" alt="React 19" />
  <img src="https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi&logoColor=white" alt="Python and FastAPI" />
  <img src="https://img.shields.io/badge/Live%20quotes-Cloudflare%20Workers-f38020?logo=cloudflare&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel" alt="Vercel" />
  <img src="https://img.shields.io/badge/License-MIT-0b4a35" alt="MIT license" />
</p>

<a href="https://nirkh.vercel.app"><img src="docs/media/cover.jpg" alt="Nirkh on desktop and phone: the market map, a company, mutual funds and sectors" width="900" /></a>

<p><a href="https://nirkh.vercel.app"><strong>Live website</strong></a> · <a href="https://nirkh.vercel.app/#/api"><strong>API reference</strong></a> · <a href="https://fintraxa.vercel.app"><strong>Fintraxa, built on it</strong></a> · <a href="CONTEXT.md"><strong>Engineering handbook</strong></a></p>

</div>

<table>
  <tr>
    <td align="center"><b>The whole market</b><br/><sub>760 PSX listings, 18 indices and 595 mutual funds from 25 fund companies</sub></td>
    <td align="center"><b>Checked before it ships</b><br/><sub>every row is validated; a bad batch never replaces a good one</sub></td>
    <td align="center"><b>Honest about time</b><br/><sub>every response says when it was fetched and when it goes stale</sub></td>
    <td align="center"><b>Free and open</b><br/><sub>no key, no sign-up, callable from any website or app</sub></td>
  </tr>
</table>

---

## In one minute

**The problem.** Pakistan's prices are public but hard to use. Shares are on the PSX data portal, fund prices are on
MUFAP's website, and neither offers a free, documented API for a developer to build on. Comparing a share with a
fund, or simply seeing the whole market on a phone, means moving between pages made for a desktop.

**What Nirkh does.** It collects both sources on a schedule, checks every row, and publishes one clean dataset twice:
as a website for people and as JSON for apps.

| You want | Nirkh gives you |
|---|---|
| The market at a glance | A map of the largest companies, sized by market value and coloured by the day's move |
| One share | Price, day range, one-year change, P/E, dividend yield, free float, and the indices it belongs to |
| The right fund | Funds from 25 companies side by side: unit price, returns over 11 periods, loads, rating and trustee |
| Sectors and indices | The twelve largest sectors by value, and the companies inside each of 18 indices |
| Data for your own app | The same figures as static JSON, with CORS open to every origin |
| To know if it is current | "Updated" and "Next" on every page, and exact timestamps in every response |

---

## The website

| The market map | Market overview |
|---|---|
| ![Every large PSX company as a tile, sized by value](docs/media/home.jpg) | ![KSE 100, breadth, and the shares that rose and fell most](docs/media/market.jpg) |
| **Mutual funds, dark theme** | **On a phone** |
| ![Mutual funds compared by return](docs/media/funds.jpg) | ![The market, a company, funds and sectors on a phone](docs/media/phones.jpg) |

Light and dark themes, search from any page with <kbd>Ctrl</kbd> <kbd>K</kbd>, installable on a phone, and laid out
for screens from 360 to 1920 pixels wide.

---

## Use the API

Base address: `https://nirkh.vercel.app/api`. No key and no sign-up.

```bash
curl https://nirkh.vercel.app/api/psx/stocks/ogdc.json     # one share
curl https://nirkh.vercel.app/api/psx/stocks.json          # every listing
curl https://nirkh.vercel.app/api/mufap/funds.json         # every fund
curl https://nirkh.vercel.app/api/freshness.json           # how current each dataset is
```

```js
const { data, freshness } = await fetch('https://nirkh.vercel.app/api/psx/stocks/ogdc.json').then((r) => r.json())
console.log(data.current, freshness.data_as_of)
```

| Path | What you get |
|---|---|
| `psx/stocks.json`, `psx/stocks/{symbol}.json` | All listings, or one |
| `psx/stocks/gainers.json`, `losers.json`, `active.json` | The day's movers |
| `psx/indices.json`, `psx/indices/{index}.json` | 18 indices and their companies |
| `psx/sectors.json` | Sectors by value and breadth |
| `mufap/funds.json`, `mufap/fund/{key}.json` | All funds, or one |
| `search.json`, `freshness.json`, `index.json` | Search index, dataset ages, catalogue |

Every path, field and example is in the [API reference](https://nirkh.vercel.app/#/api).

---

## Architecture

```mermaid
flowchart LR
  subgraph Sources["Public sources"]
    PSX["PSX data portal<br/>shares · indices · breadth"]
    MUFAP["MUFAP<br/>fund prices · returns · loads"]
    AMC["Fund companies<br/>own price pages"]
  end

  subgraph Pipeline["GitHub Actions"]
    SCR["Python scrapers<br/>columns matched by header text"]
    VAL{"Validation<br/>per row, then per batch"}
    BUILD["Static API builder"]
  end

  subgraph Edge["Cloudflare Worker"]
    CRON["Punctual schedule<br/>and catch-up"]
    Q["/v1/quotes<br/>latest price on request"]
    R["/v1/refresh<br/>check for new prices"]
  end

  subgraph Public["Delivery"]
    PAGES["Static JSON<br/>GitHub Pages"]
    WEB["nirkh.vercel.app<br/>website and /api"]
  end

  APP["Fintraxa and other apps"]

  PSX --> SCR
  MUFAP --> SCR
  SCR --> VAL
  VAL -- pass --> BUILD --> PAGES --> WEB
  VAL -- fail --> KEEP["last good data stays"]
  CRON --> SCR
  R --> SCR
  PSX --> Q
  AMC --> Q
  WEB --> APP
  Q --> APP
```

### How one update happens

```mermaid
sequenceDiagram
  autonumber
  participant W as Cloudflare Worker
  participant G as GitHub Actions
  participant S as PSX or MUFAP
  participant P as Static JSON
  participant V as Website and apps

  W->>G: start the run, on time
  G->>S: fetch pages
  S-->>G: HTML
  G->>G: parse by header text, validate every row
  alt batch is sound
    G->>P: publish new JSON with its timestamps
    V->>P: read
    P-->>V: prices, "updated", "next"
  else source blocked or data implausible
    G->>P: keep the last good prices, mark them late
  end
```

Shares are collected at 5 pm on working days, after the close. Funds are checked every hour from 6 pm to midnight,
because fund companies post at different times.

---

## Engineering decisions

- **No server to fall over.** The API is a set of files on a CDN. There is no database or process to be down in the
  evening, when everyone checks prices.
- **A wrong price is worse than a late one.** Columns are found by their header text, so a changed table stops the
  run instead of shifting every figure by one. A batch that looks implausible is refused and the last good one stays.
- **Say how old it is.** Each response carries `data_as_of`, `fetched_at`, `stale_at` and `next_refresh_at`. A client
  can judge freshness against its own clock instead of trusting a label.
- **A schedule that keeps time.** GitHub's own timer ran hours late or skipped runs, so a Cloudflare Worker starts
  each run, catches up on missed ones, and a watchdog raises an issue if data stops moving.
- **An open refresh button.** Anyone can ask for a new check. The worker declines when the source cannot have
  published anything new, so the button cannot be used to flood PSX or MUFAP.
- **A small website.** No chart or component library: the market map, tables, menus and sheets are written for this
  product, and every page works by keyboard.
- **Tested on real pages.** Parsers run against saved copies of the actual PSX, MUFAP and fund company pages.

---

## Tech stack

| Layer | Choices |
|---|---|
| Website | React 19, Vite 6, plain CSS, Mona Sans |
| Pipeline | Python, httpx, BeautifulSoup, lxml, curl_cffi |
| Optional server | FastAPI, Redis or in-memory store, Docker |
| Scheduling and live quotes | Cloudflare Workers, GitHub Actions |
| Hosting | GitHub Pages (data), Vercel (website and API address) |
| Tests | pytest, Vitest, Node checks for the worker |

## Repository layout

```
app/                       scraping pipeline and optional FastAPI server
  psx/, mufap/             parsers, services and routes for each source
  infra/                   validation, storage, freshness, HTTP
scripts/                   scrape.py (one refresh), build_static_api.py (JSON files)
frontend/                  the website
deploy/cloudflare-worker/  schedule, live quotes, refresh endpoint
.github/workflows/         collect, publish, test, watchdog
tests/                     saved source pages, unit and regression tests
docs/                      reference manual, architecture, deployment
```

## Run it locally

```bash
# website, reading the live API
cd frontend
npm ci
npm run dev                      # http://localhost:5173

# API server
pip install -r requirements.txt
uvicorn app.main:app --reload    # http://localhost:8000/docs

# or both in one container
docker compose up --build        # http://localhost:8000

# tests
pip install -r requirements-dev.txt
pytest
```

Configuration, self-hosting, every endpoint and troubleshooting: [docs/REFERENCE.md](docs/REFERENCE.md).
Deployment: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). How it all fits together: [CONTEXT.md](CONTEXT.md).

## Security

- No secrets in the website or the published data. The one credential, a repository-scoped GitHub token, is stored as
  a Cloudflare secret and never appears in a response.
- Every worker input is capped and validated, and source pages are cached at the edge.
- The refresh endpoint is rate-limited by what the source can have published.

## License

Code: [MIT](LICENSE). Market data belongs to PSX and MUFAP, and company names and logos to their owners; check their
terms before redistributing.

<sub>Nirkh is an independent project, not affiliated with or endorsed by PSX or MUFAP. Prices are for information only and are not investment advice.</sub>
