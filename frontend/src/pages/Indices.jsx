import { useMemo } from 'react'
import Freshness from '../components/Freshness'
import { DayRange, Failed, Loading, Move, PageHead } from '../components/ui'
import { useData } from '../lib/hooks'
import { dayShort, direction, num } from '../lib/format'
import { indexInfo } from '../lib/names'
import { openItem } from '../lib/router'

const NAMES = ['indices']

export default function Indices({ nonce }) {
  const state = useData(NAMES, nonce)
  const body = state.status === 'ready' ? state.bodies[0] : null
  const rows = useMemo(
    () => (body?.data || []).map((row) => ({ ...row, info: indexInfo(row.index_name) })),
    [body]
  )

  if (state.status === 'loading') return <Loading rows={9} />
  if (state.status === 'error') return <Failed error={state.error} />

  return (
    <>
      <PageHead title="Indices" source="psx">
        <Freshness freshness={body.freshness} />
      </PageHead>
      <p className="page-line">Choose an index to see the companies in it.</p>

      <ul className="indices">
        {rows.map((row) => (
          <li key={row.index_name}>
            <button type="button" onClick={() => openItem('index', row.info.code)}>
              <span className="who">
                <b>{row.info.name}</b>
                <small>
                  {row.info.about}
                  {row.info.asOf ? `, last set ${dayShort(row.info.asOf)}` : ''}
                </small>
              </span>
              <DayRange low={row.low} high={row.high} value={row.current} tone={direction(row.change)} />
              <span className="num indices-level">{num(row.current ?? row.value)}</span>
              <Move value={row.change_pct} />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
