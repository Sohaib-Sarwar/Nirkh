import { useCallback, useEffect, useRef, useState } from 'react'
import Sheet from './Sheet'
import { Segmented } from './ui'
import { IconCheck, IconSpinner } from '../lib/icons'
import { STAGES, runRefresh, snapshotFetchTimes } from '../lib/refresh'
import { int } from '../lib/format'

const DOMAINS = [
  { id: 'both', label: 'Both' },
  { id: 'psx', label: 'Stocks (PSX)' },
  { id: 'mufap', label: 'Funds (MUFAP)' },
]

/**
 * Ask for an update now and watch it land.
 *
 * The progress shown is the real workflow run, read from GitHub's public API,
 * not a timer: a run takes anywhere from forty seconds to three minutes, and a
 * bar that guesses would be wrong in both directions.
 */
export default function RefreshPanel({ open, onClose, counts, onDone }) {
  const [domain, setDomain] = useState('both')
  const [state, setState] = useState({ phase: 'idle' })
  const abortRef = useRef(null)

  // One abort controller owns every poll, timer and fetch this panel starts.
  // Closing must leave nothing behind.
  useEffect(() => () => abortRef.current?.abort(), [])

  const start = useCallback(async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setState({ phase: 'running', stage: 'dispatch', percent: 4 })

    try {
      const before = await snapshotFetchTimes()
      const result = await runRefresh({
        domain,
        signal: controller.signal,
        before,
        onProgress: ({ stage, label, detail, percent }) =>
          setState((current) =>
            current.phase === 'running' ? { ...current, stage, label, detail, percent } : current
          ),
      })
      setState({ phase: 'done', runUrl: result.runUrl })
      onDone?.()
    } catch (error) {
      if (error.name === 'AbortError') return
      setState({ phase: 'error', message: error.message })
    }
  }, [domain, onDone])

  const close = useCallback(() => {
    abortRef.current?.abort()
    setState({ phase: 'idle' })
    onClose()
  }, [onClose])

  if (!open) return null

  const running = state.phase === 'running'
  const stageIndex = STAGES.findIndex((stage) => stage.id === state.stage)
  const what = { psx: `${int(counts.psx)} stocks`, mufap: `${int(counts.mufap)} funds` }
  what.both = `${what.psx} and ${what.mufap}`

  return (
    <Sheet onClose={close} label="Check for new prices" className="sheet--small">
      <header className="sheet-head">
        <div>
          <h2>Check for new prices</h2>
          <p>
            PSX posts one closing price a day and MUFAP one fund price a day. If nothing new is out, this changes nothing.
          </p>
        </div>
      </header>

      {!running && state.phase !== 'done' && (
        <Segmented options={DOMAINS} value={domain} onChange={setDomain} label="What to check" />
      )}

      {running && (
        <div role="status">
          <div className="progress">
            <span style={{ width: `${state.percent || 8}%` }} />
          </div>
          <p className="progress-now">Checking {what[domain]}. This can take up to three minutes.</p>
          <ol className="progress-steps">
            {STAGES.map((stage, index) => (
              <li key={stage.id} data-state={index < stageIndex ? 'done' : index === stageIndex ? 'now' : 'next'}>
                {index < stageIndex && <IconCheck aria-hidden="true" />}
                {index === stageIndex && <IconSpinner className="spin" aria-hidden="true" />}
                {stage.label}
              </li>
            ))}
          </ol>
        </div>
      )}

      {state.phase === 'done' && <p role="status">Prices are up to date.</p>}
      {state.phase === 'error' && <p role="alert">{state.message}</p>}

      <div className="actions">
        {state.phase === 'done' ? (
          <button type="button" className="btn btn--solid" onClick={close}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--solid" onClick={start} disabled={running}>
              {running ? 'Checking' : state.phase === 'error' ? 'Try again' : 'Check now'}
            </button>
            <button type="button" className="btn" onClick={close}>
              {running ? 'Stop watching' : 'Cancel'}
            </button>
          </>
        )}
      </div>
    </Sheet>
  )
}
