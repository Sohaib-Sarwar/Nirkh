import { useMemo, useState } from 'react'
import { IconCaretDown } from '../lib/icons'
import { Code, Copy, Failed, Loading, PageHead, Section, Segmented } from '../components/ui'
import { REPO_URL, absoluteUrl } from '../lib/client'
import { useData } from '../lib/hooks'
import { int, moment } from '../lib/format'

const NAMES = ['catalog']
const LANGUAGES = [
  { id: 'curl', label: 'curl' },
  { id: 'js', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
]
const GROUPS = [
  { title: 'Stocks', test: (path) => path.startsWith('psx/stocks') || path.startsWith('psx/sectors') },
  { title: 'Indices and session', test: (path) => path.startsWith('psx/') },
  { title: 'Funds', test: (path) => path.startsWith('mufap/') },
  { title: 'Service', test: () => true },
]

/** The catalog writes `{symbol}`; a request needs a real value. */
const EXAMPLES = { '{period}': 'ytd', '{symbol}': 'ogdc', '{name}': 'kse100' }
const concrete = (path) => path.replace(/\{\w+\}/g, (key) => EXAMPLES[key] ?? key)

export default function ApiDocs({ nonce }) {
  const state = useData(NAMES, nonce)
  const [language, setLanguage] = useState('curl')
  const catalog = state.status === 'ready' ? state.bodies[0] : null
  const base = absoluteUrl('')

  const groups = useMemo(() => {
    const left = [...(catalog?.endpoints || [])]
    return GROUPS.map((group) => {
      const rows = left.filter((endpoint) => group.test(endpoint.path))
      rows.forEach((row) => left.splice(left.indexOf(row), 1))
      return { ...group, rows }
    }).filter((group) => group.rows.length)
  }, [catalog])

  if (state.status === 'loading') return <Loading rows={8} />
  if (state.status === 'error') return <Failed error={state.error} />

  const samples = {
    curl: `curl -s ${base}/psx/stocks/ogdc.json
curl -s ${base}/mufap/funds/top/ytd.json`,
    js: `const response = await fetch('${base}/psx/stocks.json')
const { data, freshness } = await response.json()

const risers = data
  .filter((row) => row.has_quote && row.change_pct > 3)
  .sort((a, b) => b.change_pct - a.change_pct)

console.log(freshness.data_as_of, risers.length)`,
    python: `import json, urllib.request

with urllib.request.urlopen("${base}/mufap/funds.json") as response:
    body = json.load(response)

funds = [f for f in body["data"] if f["category"] == "Money Market"]
funds.sort(key=lambda f: f["returns"]["ytd"] or 0, reverse=True)

for fund in funds[:5]:
    print(fund["returns"]["ytd"], fund["fund_name"])`,
  }

  return (
    <div className="doc">
      <PageHead title="API">
        <p className="asof">Version {catalog?.version || '1'}, published {moment(catalog?.published_at)} PKT.</p>
      </PageHead>
      <p className="page-line">
        Every address is a plain GET that returns JSON. There is no key, and any website may call it.
      </p>

      <div className="address">
        <code>{base}</code>
        <Copy text={base} />
      </div>

      <Section
        title="Start here"
        end={<Segmented options={LANGUAGES} value={language} onChange={setLanguage} label="Language" />}
      >
        <Code code={samples[language]} />
      </Section>

      {groups.map((group) => (
        <Section key={group.title} title={group.title}>
          <div className="endpoints">
            {group.rows.map((endpoint) => (
              <Endpoint key={endpoint.path} endpoint={endpoint} base={base} schemas={catalog?.schemas || {}} />
            ))}
          </div>
        </Section>
      ))}

      <Section
        title="How old is this price?"
        sub="Every answer carries a freshness object, so you never have to guess."
      >
        <Fields entries={catalog?.freshness_fields} />
        <p className="doc-text">
          The files are static, so <code>age_seconds</code> is measured when they are written. To know the age now, compare{' '}
          <code>fetched_at</code> with your own clock.
        </p>
      </Section>

      <Section title="When it updates">
        <Fields
          entries={Object.fromEntries(
            Object.entries(catalog?.schedules || {}).map(([name, spec]) => [name, spec.human])
          )}
        />
        <p className="doc-text">
          Runs can start a few minutes late. Polling more often will not bring newer prices: each source sets one a day.
        </p>
      </Section>

      <Section title="Terms">
        <p className="doc-text">
          The prices belong to the Pakistan Stock Exchange and the Mutual Funds Association of Pakistan. Nirkh reformats
          and republishes them without warranty. Check anything you mean to trade on against the source. The code is on{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>, with instructions for running it yourself.
        </p>
      </Section>
    </div>
  )
}

const Fields = ({ entries }) => (
  <dl className="fields">
    {Object.entries(entries || {}).map(([field, description]) => (
      <div key={field}>
        <dt><code>{field}</code></dt>
        <dd>{String(description).replace(/`/g, '')}</dd>
      </div>
    ))}
  </dl>
)

function Endpoint({ endpoint, base, schemas }) {
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState(null)
  const path = concrete(endpoint.path)
  const runnable = !path.includes('{')
  const url = `${base}/${path}`
  const fields = schemas[endpoint.schema]

  const tryIt = async () => {
    setPreview({ status: 'loading' })
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`The server answered ${response.status}.`)
      const body = await response.json()
      // The envelope in full and the first row only: the point is the shape.
      const shaped = Array.isArray(body.data) ? { ...body, data: body.data.slice(0, 1) } : body
      const text = JSON.stringify(shaped, null, 2)
      setPreview({ status: 'ready', text: text.length > 2600 ? `${text.slice(0, 2600)}\n…` : text })
    } catch (error) {
      setPreview({ status: 'error', text: error.message })
    }
  }

  return (
    <article className="endpoint">
      <button type="button" className="ep-head" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <code>/{endpoint.path}</code>
        <span>{endpoint.summary}</span>
        <IconCaretDown aria-hidden="true" />
      </button>
      {open && (
        <div className="ep-body">
          <p>{String(endpoint.description || '').replace(/`/g, '')}</p>
          <div className="actions">
            {runnable && (
              <button type="button" className="btn btn--solid" onClick={tryIt}>
                Show a sample
              </button>
            )}
            {runnable && (
              <a className="btn" href={url} target="_blank" rel="noreferrer">
                Open
              </a>
            )}
            <Copy text={url} label="Copy address" />
            {endpoint.records != null && <span className="muted">{int(endpoint.records)} records</span>}
          </div>
          {preview?.status === 'loading' && <Loading rows={3} />}
          {preview?.status === 'error' && <p role="alert">Could not fetch this address. {preview.text}</p>}
          {preview?.status === 'ready' && <Code code={preview.text} />}
          {fields && <Fields entries={fields} />}
        </div>
      )}
    </article>
  )
}
