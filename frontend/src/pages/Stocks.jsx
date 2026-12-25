import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable'
import Freshness from '../components/Freshness'
import { StockLogo } from '../components/Logo'
import { withCounts } from '../lib/names'
import Select from '../components/Select'
import { Failed, Loading, Move, PageHead, Search, Segmented } from '../components/ui'
import { useData, useDebounced, usePage, useSort } from '../lib/hooks'
import { DASH, compactOrDash, int, num, titleCase } from '../lib/format'
import { openItem } from '../lib/router'

const NAMES = ['stocks', 'summary']
const VIEWS = [
  { id: 'all', label: 'All' },
  { id: 'gainers', label: 'Rose' },
  { id: 'losers', label: 'Fell' },
  { id: 'active', label: 'Most traded' },
]
const SORTS = {
  all: { key: 'market_cap', ascending: false },
  gainers: { key: 'change_pct', ascending: false },
  losers: { key: 'change_pct', ascending: true },
  active: { key: 'volume_30d_avg', ascending: false },
}

const COLUMNS = [
  {
    key: 'symbol',
    header: 'Company',
    main: true,
    render: (row) => (
      <>
        <StockLogo symbol={row.symbol} size={40} />
        <span className="who">
          <b>
            {row.symbol}
            {row.is_etf && <i>ETF</i>}
            {row.is_debt && <i>Debt</i>}
          </b>
          <small>{row.name || DASH}</small>
        </span>
      </>
    ),
  },
  { key: 'current', header: 'Price', align: 'right', render: (row) => <span className="num">{num(row.current)}</span> },
  { key: 'change_pct', header: 'Change', align: 'right', render: (row) => <Move value={row.change_pct} /> },
  { key: 'change_1y_pct', header: 'One year', align: 'right', hide: 'sm', render: (row) => <Move value={row.change_1y_pct} /> },
  { key: 'market_cap', header: 'Market value', align: 'right', hide: 'sm', render: (row) => <span className="num">{compactOrDash(row.market_cap)}</span> },
  { key: 'pe_ratio', header: 'P/E', align: 'right', hide: 'md', render: (row) => <span className="num">{row.pe_ratio > 0 ? num(row.pe_ratio) : DASH}</span> },
  { key: 'dividend_yield', header: 'Dividend yield', align: 'right', hide: 'md', render: (row) => <span className="num">{row.dividend_yield ? `${num(row.dividend_yield)}%` : DASH}</span> },
  { key: 'volume_30d_avg', header: 'Average volume', align: 'right', hide: 'lg', render: (row) => <span className="num">{compactOrDash(row.volume_30d_avg)}</span> },
]

export default function Stocks({ nonce, params = {} }) {
  const state = useData(NAMES, nonce)
  const [view, setView] = useState(SORTS[params.view] ? params.view : 'all')
  const [sector, setSector] = useState(params.sector || '')
  const [query, setQuery] = useState('')
  const term = useDebounced(query)
  const { sort, toggle, apply, set } = useSort(SORTS[view].key, SORTS[view].ascending)

  // A new view re-points the sort: a "Rose" list ordered by size is not one.
  const changeView = (next) => {
    setView(next)
    set(SORTS[next])
  }
  useEffect(() => {
    if (params.sector) setSector(params.sector)
  }, [params.sector])

  const all = state.status === 'ready' ? state.bodies[0].data || [] : []
  const summary = (state.status === 'ready' && state.bodies[1]) || {}

  const sectors = useMemo(() => {
    const inView = all.filter(
      (row) => (view !== 'gainers' || row.change_pct > 0) && (view !== 'losers' || row.change_pct < 0)
    )
    return withCounts(inView, 'sector', 'All sectors', sector, titleCase)
  }, [all, view, sector])

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase()
    return apply(
      all.filter(
        (row) =>
          (view !== 'gainers' || row.change_pct > 0) &&
          (view !== 'losers' || row.change_pct < 0) &&
          (!sector || row.sector === sector) &&
          (!needle || row.symbol?.toLowerCase().includes(needle) || row.name?.toLowerCase().includes(needle))
      )
    )
  }, [all, view, sector, term, apply])

  const page = usePage(filtered, 50)

  if (state.status === 'loading') return <Loading rows={9} />
  if (state.status === 'error') return <Failed error={state.error} />

  return (
    <>
      <PageHead title="Stocks" source="psx">
        <Freshness freshness={state.bodies[0].freshness} />
      </PageHead>
      <p className="page-line">
        {int(summary.traded_instruments)} of {int(summary.listed_instruments)} listings traded.{' '}
        {int(summary.gainers)} rose and {int(summary.losers)} fell.
      </p>

      <div className="tools">
        <Segmented options={VIEWS} value={view} onChange={changeView} label="Which stocks" />
        <Search value={query} onChange={setQuery} placeholder="Symbol or company" label="Search stocks" />
        <Select value={sector} onChange={setSector} options={sectors} label="Sector" placeholder="Find a sector" />
      </div>

      <DataTable
        columns={COLUMNS}
        rows={page.slice}
        rowKey={(row) => row.symbol}
        rowLabel={(row) => `${row.symbol}, ${row.name}`}
        onRow={(row) => openItem('stock', row.symbol)}
        sort={sort}
        onSort={toggle}
        page={page}
        empty={{
          title: 'No stocks match',
          hint: 'Try a shorter search, or look in every sector.',
          action: (
            <button type="button" className="btn" onClick={() => { setQuery(''); setSector(''); changeView('all') }}>
              Show all stocks
            </button>
          ),
        }}
      />
    </>
  )
}
