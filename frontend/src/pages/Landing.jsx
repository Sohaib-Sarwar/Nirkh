import { useMemo, useState } from 'react'
import { AmcLogo, StockLogo } from '../components/Logo'
import MarketMap from '../components/MarketMap'
import { Copy, Failed, Move } from '../components/ui'
import { absoluteUrl } from '../lib/client'
import { dayShort, direction, int, num } from '../lib/format'
import { useData } from '../lib/hooks'
import { amcShort } from '../lib/names'

const base = import.meta.env.BASE_URL || '/'
const NAMES = ['stocks', 'indices', 'funds']
const TRY = ['OGDC', 'MEBL', 'LUCK', 'FFC', 'SYS', 'HUBC']
const SHOWN = ['symbol', 'name', 'current', 'change_pct', 'market_cap', 'pe_ratio', 'dividend_yield', 'high', 'low', 'volume']

/** What a first-time visitor sees. Every figure on it is read from the feed. */
export default function Landing({ nonce, onNavigate }) {
  const state = useData(NAMES, nonce)
  const [stocks, indices, funds] = state.status === 'ready' ? state.bodies : []
  const rows = stocks?.data || []
  const kse = (indices?.data || []).find((row) => row.index_name === 'KSE100')

  const amcs = useMemo(() => {
    const counts = new Map()
    for (const fund of funds?.data || []) counts.set(fund.amc, (counts.get(fund.amc) || 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [funds])

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>The price of everything on Pakistan’s market.</h1>
          <div className="hero-side">
            <p>
              Closing prices for {rows.length ? `${int(rows.length)} PSX listings` : 'every PSX listing'} and daily prices for{' '}
              {funds ? int(funds.data.length) : 'all'} mutual funds. Free to browse, and open to build on.
            </p>
            <div className="actions hide-sm">
              <button type="button" className="btn btn--solid btn--lg" onClick={() => onNavigate('overview')}>
                Explore the market
              </button>
              <button type="button" className="btn btn--lg" onClick={() => onNavigate('api')}>
                Use the API
              </button>
            </div>
          </div>
        </div>

        <div className="map-wrap">
          {state.status === 'error' ? <Failed error={state.error} /> : <MarketMap rows={rows} />}
        </div>
        {rows.length > 0 && <p className="map-note">
          {kse && (
            <span className="map-kse">
              KSE 100 closed at <b className="num">{num(kse.current)}</b> <Move value={kse.change_pct} />
              {' '}on {dayShort(indices.freshness?.data_as_of)}
            </span>
          )}
          <span>Tile size is market value. Colour is the day’s move.</span>
        </p>}
      </section>

      <section className="band">
        <div className="band-head">
          <h2>{amcs.length ? `${amcs.length} fund companies, side by side` : 'Every fund company, side by side'}</h2>
          <p>Unit price, returns over eleven periods, loads, rating and trustee for every fund MUFAP lists.</p>
        </div>
        <ul className="amcs">
          {amcs.map(([amc, count]) => (
            <li key={amc}>
              <button type="button" onClick={() => onNavigate('funds', { amc })}>
                <AmcLogo amc={amc} size={52} />
                <span className="who">
                  <b>{amcShort(amc)}</b>
                  <small>{count === 1 ? '1 fund' : `${count} funds`}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <ApiDemo rows={rows} onNavigate={onNavigate} />

      <Day />

      <section className="band sources">
        <h2>Straight from the source</h2>
        <div className="source">
          <img src={`${base}logos/psx.webp`} width="96" height="86" alt="Pakistan Stock Exchange" loading="lazy" />
          <p>Share prices, volumes and all 18 indices from the Pakistan Stock Exchange data portal.</p>
        </div>
        <div className="source">
          <img className="mufap" src={`${base}logos/mufap.webp`} width="196" height="52" alt="Mutual Funds Association of Pakistan" loading="lazy" />
          <p>Fund prices and returns as published by the Mutual Funds Association of Pakistan.</p>
        </div>
      </section>

      <section className="band fintraxa">
        <div className="band-head">
          <h2>Already at work in Fintraxa</h2>
          <p>
            Fintraxa tracks a person’s PSX shares, mutual funds and spending in one place, and values every holding with
            these prices.
          </p>
          <a className="btn btn--lg" href="https://fintraxa.vercel.app" target="_blank" rel="noreferrer">
            Visit Fintraxa
          </a>
        </div>
        <img
          className="fintraxa-shot"
          src={`${base}fintraxa-app.webp`}
          width="1440"
          height="900"
          loading="lazy"
          alt="The Fintraxa dashboard with a demo account’s net worth, holdings and allocation"
        />
      </section>
    </>
  )
}

/** Pick a company, see exactly what the API returns for it. */
function ApiDemo({ rows, onNavigate }) {
  const [symbol, setSymbol] = useState('OGDC')
  const row = rows.find((item) => item.symbol === symbol)
  const url = absoluteUrl(`psx/stocks/${symbol.toLowerCase()}.json`)

  return (
    <section className="band api-demo">
      <div className="band-head">
        <h2>One address for every company</h2>
        <p>No key and no sign-up. Pick a company to see its answer.</p>
        <div className="picks" role="group" aria-label="Company">
          {TRY.map((item) => (
            <button key={item} type="button" aria-pressed={item === symbol} onClick={() => setSymbol(item)}>
              <StockLogo symbol={item} size={44} />
              {item}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--lg" onClick={() => onNavigate('api')}>
          Read the API guide
        </button>
      </div>
      <div className="answer">
        <div className="answer-url">
          <code>{url.replace(/^https?:\/\//, '')}</code>
          <Copy text={url} />
        </div>
        <pre>
          {'{\n'}
          {row
            ? SHOWN.map((key, index) => (
                <span key={key} className="json-line">
                  {'  '}
                  <span className="json-key">"{key}"</span>:{' '}
                  <span className={key === 'change_pct' ? `move--${direction(row[key])}` : undefined}>
                    {JSON.stringify(row[key] ?? null)}
                  </span>
                  {index < SHOWN.length - 1 ? ',' : ''}
                  {'\n'}
                </span>
              ))
            : '\n'.repeat(SHOWN.length)}
          {'}'}
        </pre>
      </div>
    </section>
  )
}

const HOURS = [16, 17, 18, 19, 20, 21, 22, 23, 24]
const at = (hour) => `${((hour - 16) / 8) * 100}%`

/** When prices arrive, on a clock. The hours are the real publishing schedule. */
function Day() {
  return (
    <section className="band day">
      <div className="band-head">
        <h2>Ready by the evening</h2>
        <p>
          Every price is checked before it goes out. If a source sends something broken or incomplete, the last good
          prices stay up with their date on them.
        </p>
      </div>
      <div className="clock" role="img" aria-label="Share prices are collected at 5 pm on working days. Fund prices are collected every hour from 6 pm to midnight, every day.">
        <div className="clock-line">
          <span className="clock-dot" style={{ left: at(17) }} />
          <span className="clock-bar" style={{ left: at(18), right: 0 }} />
          {HOURS.slice(2).map((hour) => (
            <span key={hour} className="clock-tick" style={{ left: at(hour) }} />
          ))}
        </div>
        <div className="clock-labels">
          <p style={{ left: at(17) }}>
            <b>5 pm</b>
            Share prices
            <small>Working days</small>
          </p>
          <p>
            <b>6 pm to midnight</b>
            Fund prices, hourly
            <small>Every day</small>
          </p>
        </div>
      </div>
    </section>
  )
}
