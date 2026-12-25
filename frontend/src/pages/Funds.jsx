import { useEffect, useMemo, useState } from 'react'
import DataTable from '../components/DataTable'
import Freshness from '../components/Freshness'
import { AmcLogo } from '../components/Logo'
import Select from '../components/Select'
import { Failed, Loading, Move, PageHead, Search, Segmented } from '../components/ui'
import { useData, useDebounced, usePage, useSort } from '../lib/hooks'
import { DASH, dayShort, int, num, numOrDash } from '../lib/format'
import { amcShort, withCounts } from '../lib/names'
import { openItem } from '../lib/router'

const NAMES = ['funds']
// The feed publishes eleven periods; these are the ones people compare on. The
// rest are in each fund's sheet.
const PERIODS = [
  { id: 'd30', label: '30 days' },
  { id: 'mtd', label: 'Month' },
  { id: 'ytd', label: 'Fiscal year' },
  { id: 'd365', label: '1 year' },
  { id: 'y3', label: '3 years' },
]
// MUFAP quotes money-market and fixed-return plans as a yearly rate and the
// rest as what the fund actually made. Ranking the two together compares
// nothing, so each list holds one kind.
const BASES = [
  { id: 'absolute', label: 'Total return' },
  { id: 'annualized', label: 'Yearly rate' },
]

export default function Funds({ nonce, params = {} }) {
  const state = useData(NAMES, nonce)
  const [period, setPeriod] = useState('ytd')
  const [basis, setBasis] = useState('absolute')
  const [category, setCategory] = useState('')
  const [amc, setAmc] = useState(params.amc || '')
  const [query, setQuery] = useState('')
  const term = useDebounced(query)
  const { sort, toggle, apply, set } = useSort('return', false)

  useEffect(() => {
    if (params.amc) setAmc(params.amc)
  }, [params.amc])

  const body = state.status === 'ready' ? state.bodies[0] : null
  const all = body?.data || []

  const changePeriod = (next) => {
    setPeriod(next)
    set({ key: 'return', ascending: false })
  }

  const amcs = useMemo(() => {
    const counts = new Map()
    all.forEach((fund) => fund.amc && counts.set(fund.amc, (counts.get(fund.amc) || 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [all])

  const matching = useMemo(() => {
    const words = term.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return all.filter((fund) => {
      if (category && fund.category !== category) return false
      if (amc && fund.amc !== amc) return false
      const text = `${fund.fund_name} ${fund.amc}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
  }, [all, category, amc, term])

  const inBasis = (id) => matching.filter((fund) => (fund.return_basis === 'annualized') === (id === 'annualized'))
  const filtered = useMemo(
    () => apply(inBasis(basis), { return: (fund) => fund.returns?.[period] ?? null }),
    [matching, basis, apply, period]
  )
  const page = usePage(filtered, 50)

  const categories = useMemo(() => {
    const inList = all.filter(
      (fund) => (!amc || fund.amc === amc) && (fund.return_basis === 'annualized') === (basis === 'annualized')
    )
    return withCounts(inList, 'category', 'All categories', category)
  }, [all, amc, basis, category])

  const columns = useMemo(
    () => [
      {
        key: 'fund_name',
        header: 'Fund',
        main: true,
        render: (fund) => (
          <>
            <AmcLogo amc={fund.amc} size={40} />
            <span className="who">
              <b>{fund.fund_name}</b>
              <small>{fund.category || amcShort(fund.amc)}</small>
            </span>
          </>
        ),
      },
      { key: 'rating', header: 'Rating', hide: 'lg', render: (fund) => <span className="num">{fund.rating || DASH}</span> },
      { key: 'nav', header: 'Unit price', align: 'right', render: (fund) => <span className="num">{num(fund.nav)}</span> },
      { key: 'return', header: 'Return', align: 'right', render: (fund) => <Move value={fund.returns?.[period]} /> },
      { key: 'offer_price', header: 'Buy at', align: 'right', hide: 'lg', render: (fund) => <span className="num">{numOrDash(fund.offer_price)}</span> },
      { key: 'front_end_load', header: 'Front load', align: 'right', hide: 'sm', render: (fund) => <span className="num">{fund.front_end_load != null ? `${num(fund.front_end_load)}%` : DASH}</span> },
      { key: 'validity_date', header: 'Price date', align: 'right', hide: 'sm', render: (fund) => <span className="num muted">{dayShort(fund.validity_date)}</span> },
    ],
    [period]
  )

  if (state.status === 'loading') return <Loading rows={9} />
  if (state.status === 'error') return <Failed error={state.error} />

  return (
    <>
      <PageHead title="Mutual funds" source="mufap">
        <Freshness freshness={body.freshness} kind="fund" />
      </PageHead>

      <div className="strip" role="group" aria-label="Fund company">
        <button type="button" aria-pressed={!amc} onClick={() => setAmc('')}>
          <span className="strip-all num">{amcs.length}</span>
          All
        </button>
        {amcs.map(([name]) => (
          <button key={name} type="button" aria-pressed={amc === name} onClick={() => setAmc(amc === name ? '' : name)}>
            <AmcLogo amc={name} size={52} />
            {amcShort(name)}
          </button>
        ))}
      </div>

      <div className="tools">
        <Segmented
          options={BASES.map((item) => ({ ...item, label: `${item.label} ${int(inBasis(item.id).length)}` }))}
          value={basis}
          onChange={setBasis}
          label="How returns are quoted"
        />
        <Segmented options={PERIODS} value={period} onChange={changePeriod} label="Return period" />
        <Search value={query} onChange={setQuery} placeholder="Fund name" label="Search funds" />
        <Select value={category} onChange={setCategory} options={categories} label="Category" placeholder="Find a category" />
      </div>

      <DataTable
        columns={columns}
        rows={page.slice}
        rowKey={(fund, index) => `${fund.slug}-${index}`}
        rowLabel={(fund) => fund.fund_name}
        onRow={(fund) => openItem('fund', fund.slug)}
        sort={sort}
        onSort={toggle}
        page={page}
        empty={{
          title: 'No funds match',
          hint: 'This company or category may quote its returns the other way. Try the other list, or clear the filters.',
          action: (
            <button type="button" className="btn" onClick={() => { setQuery(''); setCategory(''); setAmc('') }}>
              Clear filters
            </button>
          ),
        }}
      />
    </>
  )
}
