import { AmcLogo, StockLogo } from './Logo'
import QuoteList from './QuoteList'
import Sheet from './Sheet'
import { DayRange, Loading, Move } from './ui'
import { API_BASE } from '../lib/client'
import { DASH, compactOrDash, day, dayShort, direction, num, numOrDash, pct, titleCase } from '../lib/format'
import { usePath } from '../lib/hooks'
import { amcShort, indexInfo } from '../lib/names'
import { closeItem } from '../lib/router'

/** Whatever the address says is open: one stock, one fund or one index. */
export default function Details({ params }) {
  if (params.stock) return <Stock key={params.stock} symbol={params.stock} />
  if (params.fund) return <Fund key={params.fund} slug={params.fund} />
  if (params.index) return <Index key={params.index} raw={params.index} />
  return null
}

const Facts = ({ rows }) => (
  <dl className="facts">
    {rows.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd className="num">{value ?? DASH}</dd>
      </div>
    ))}
  </dl>
)

function Frame({ label, path, state, missing, children }) {
  return (
    <Sheet onClose={closeItem} label={label}>
      {state.status === 'loading' && <Loading rows={5} />}
      {state.status === 'error' && (
        <div className="sheet-missing">
          <h2>{label}</h2>
          <p>{state.error?.status === 404 ? missing : state.error?.message}</p>
        </div>
      )}
      {state.status === 'ready' && (
        <>
          {children(state.body)}
          <a className="sheet-json" href={`${API_BASE}/${path}`} target="_blank" rel="noreferrer">
            Open as JSON
          </a>
        </>
      )}
    </Sheet>
  )
}

function Stock({ symbol }) {
  const path = `psx/stocks/${encodeURIComponent(symbol.toLowerCase())}.json`
  const state = usePath(path)
  return (
    <Frame label={symbol} path={path} state={state} missing="PSX does not list this symbol.">
      {({ data: row, freshness }) => (
        <>
          <header className="sheet-head">
            <StockLogo symbol={row.symbol} size={56} />
            <div>
              <h2>{row.symbol}</h2>
              <p>{row.name}</p>
            </div>
          </header>
          <p className="sheet-price">
            <span className="num">{num(row.current)}</span>
            <Move value={row.change_pct} />
          </p>
          <p className="sheet-note">Rupees a share at the close, {dayShort(freshness?.data_as_of)}</p>
          {row.has_quote && (
            <DayRange low={row.low} high={row.high} value={row.current} tone={direction(row.change_pct)} />
          )}
          <Facts
            rows={[
              ['Market value', row.market_cap ? `Rs ${compactOrDash(row.market_cap)}` : DASH],
              ['One year', pct(row.change_1y_pct)],
              ['Price to earnings', row.pe_ratio > 0 ? num(row.pe_ratio) : DASH],
              ['Dividend yield', row.dividend_yield ? `${num(row.dividend_yield)}%` : DASH],
              ...(row.has_quote
                ? [
                    ['Opened at', num(row.open)],
                    ['Previous close', num(row.ldcp)],
                    ['Shares traded', compactOrDash(row.volume)],
                  ]
                : []),
              ['30-day average volume', compactOrDash(row.volume_30d_avg)],
              ['Free float', compactOrDash(row.free_float)],
              ['Sector', titleCase(row.sector)],
            ]}
          />
          {row.indices?.length > 0 && (
            <p className="sheet-foot">In {row.indices.map((name) => indexInfo(name).name).join(', ')}</p>
          )}
        </>
      )}
    </Frame>
  )
}

const PERIODS = [
  ['d1', '1 day'], ['d15', '15 days'], ['d30', '30 days'], ['d90', '90 days'], ['d180', '180 days'],
  ['d270', '270 days'], ['d365', '1 year'], ['y2', '2 years'], ['y3', '3 years'], ['mtd', 'Month to date'], ['ytd', 'Year to date'],
]

function Fund({ slug }) {
  const path = `mufap/fund/${encodeURIComponent(slug)}.json`
  const state = usePath(path)
  return (
    <Frame label="Fund" path={path} state={state} missing="MUFAP does not publish this fund any more.">
      {({ data: fund }) => {
        const load = (value) => (value == null ? DASH : `${num(value)}%`)
        return (
          <>
            <header className="sheet-head">
              <AmcLogo amc={fund.amc} size={56} />
              <div>
                <h2>{fund.fund_name}</h2>
                <p>{amcShort(fund.amc)}</p>
              </div>
            </header>
            <p className="sheet-price">
              <span className="num">{num(fund.nav, 4)}</span>
              <Move value={fund.returns?.ytd} />
            </p>
            <p className="sheet-note">
              Rupees a unit on {dayShort(fund.validity_date)}, with the {fund.return_basis} return this fiscal year
            </p>
            <h3 className="sheet-sub">Returns</h3>
            <Facts rows={PERIODS.map(([key, label]) => [label, <Move key={key} value={fund.returns?.[key]} />])} />
            <h3 className="sheet-sub">Terms</h3>
            <Facts
              rows={[
                ['Buy at', numOrDash(fund.offer_price, 4)],
                ['Sell at', numOrDash(fund.repurchase_price, 4)],
                ['Front-end load', load(fund.front_end_load)],
                ['Back-end load', load(fund.back_end_load)],
                ['Rating', fund.rating || 'Not rated'],
                ['Trustee', fund.trustee || DASH],
                ['Launched', day(fund.inception_date)],
                ['Category', fund.category || DASH],
              ]}
            />
          </>
        )
      }}
    </Frame>
  )
}

function Index({ raw }) {
  const info = indexInfo(raw)
  const path = `psx/indices/${info.code.toLowerCase()}.json`
  const state = usePath(path)
  return (
    <Frame label={info.name} path={path} state={state} missing="PSX does not publish the members of this index.">
      {({ data, total }) => (
        <>
          <header className="sheet-head">
            <div>
              <h2>{info.name}</h2>
              <p>
                {info.about}. {(data?.length ?? total ?? 0).toLocaleString()} members, largest first.
              </p>
            </div>
          </header>
          <QuoteList rows={[...(data || [])].sort((a, b) => (b.market_cap || 0) - (a.market_cap || 0)).slice(0, 100)} />
        </>
      )}
    </Frame>
  )
}
