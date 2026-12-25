import { useMemo } from 'react'
import Freshness from '../components/Freshness'
import QuoteList from '../components/QuoteList'
import { Breadth, DayRange, Failed, Loading, Move, PageHead, Section } from '../components/ui'
import { useData } from '../lib/hooks'
import { compact, compactOrDash, direction, int, num, titleCase } from '../lib/format'
import { indexInfo } from '../lib/names'
import { openItem } from '../lib/router'

const NAMES = ['summary', 'indices', 'stocks', 'sectors']

export default function Overview({ nonce, onNavigate }) {
  const state = useData(NAMES, nonce)

  const view = useMemo(() => {
    if (state.status !== 'ready') return null
    const [summary, indices, stocks, sectors] = state.bodies

    // Ranked only among instruments carrying this session's own quote. The
    // screener reports a change for every listing, but for one that did not
    // trade that change is left over from whenever it last did, which once put
    // two-paisa rights letters at the top of a board labelled as today's.
    const moved = (stocks.data || []).filter((row) => row.has_quote && row.change_pct)
    const ranked = [...moved].sort((a, b) => b.change_pct - a.change_pct)
    return {
      summary: summary || {},
      fresh: stocks.freshness,
      kse: (indices.data || []).find((row) => row.index_name === 'KSE100'),
      others: (indices.data || []).filter((row) => ['ALLSHR', 'KSE30', 'KMI30'].includes(row.index_name)),
      rose: ranked.filter((row) => row.change_pct > 0).slice(0, 6),
      fell: ranked.filter((row) => row.change_pct < 0).reverse().slice(0, 6),
      sectors: (sectors.data || []).slice(0, 12),
    }
  }, [state])

  if (state.status === 'loading') return <Loading rows={9} />
  if (state.status === 'error') return <Failed error={state.error} />

  const { summary, fresh, kse, others, rose, fell, sectors } = view
  const widest = Math.max(...sectors.map((sector) => sector.market_cap || 0), 1)

  return (
    <>
      <PageHead title="Market" source="psx">
        <Freshness freshness={fresh} />
      </PageHead>

      <div className="lead">
        {kse && (
          <div className="lead-main">
            <h2>KSE 100</h2>
            <p className="lead-figure">
              <span className="num">{num(kse.current)}</span>
              <Move value={kse.change_pct} />
            </p>
            <DayRange low={kse.low} high={kse.high} value={kse.current} tone={direction(kse.change)} />
          </div>
        )}
        <div className="lead-side">
          <p className="breadth-line">
            <span><b className="num">{int(summary.gainers)}</b> rose</span>
            <span><b className="num">{int(summary.unchanged)}</b> unchanged</span>
            <span><b className="num">{int(summary.losers)}</b> fell</span>
          </p>
          <Breadth up={summary.gainers} flat={summary.unchanged} down={summary.losers} />
          <p className="lead-text">
            {compact(summary.total_volume)} shares worth Rs {compact(summary.total_traded_value)} changed hands.
          </p>
          <ul className="lead-indices">
            {others.map((row) => (
              <li key={row.index_name}>
                <button type="button" onClick={() => openItem('index', indexInfo(row.index_name).code)}>
                  {indexInfo(row.index_name).name}
                  <span className="num">{num(row.current)}</span>
                  <Move value={row.change_pct} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="two">
        <Section title="Rose most" sub="Among the 120 largest companies"
          end={<button type="button" className="link" onClick={() => onNavigate('stocks', { view: 'gainers' })}>See all</button>}>
          <QuoteList rows={rose} />
        </Section>
        <Section title="Fell most" sub="Among the 120 largest companies"
          end={<button type="button" className="link" onClick={() => onNavigate('stocks', { view: 'losers' })}>See all</button>}>
          <QuoteList rows={fell} />
        </Section>
      </div>

      <Section title="Sectors" sub="The twelve largest by market value">
        <ul className="sectors">
          {sectors.map((sector) => (
            <li key={sector.sector}>
              <button type="button" onClick={() => onNavigate('stocks', { sector: sector.sector })}>
                <span className="sector-name">{titleCase(sector.sector)}</span>
                <span className="sector-bar">
                  <span style={{ width: `${((sector.market_cap || 0) / widest) * 100}%` }} />
                </span>
                <span className="num">Rs {compactOrDash(sector.market_cap)}</span>
                <span className="num sector-split hide-sm">
                  <span className="move--up">{int(sector.gainers)} up</span>{' '}
                  <span className="move--down">{int(sector.losers)} down</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
