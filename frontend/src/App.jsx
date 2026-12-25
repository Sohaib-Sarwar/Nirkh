import { useCallback, useEffect, useState } from 'react'
import {
  IconApi, IconApiOn, IconFunds, IconFundsOn, IconIndices, IconIndicesOn, IconMarket, IconMarketOn,
  IconMoon, IconSearch, IconStocks, IconStocksOn, IconSun,
} from './lib/icons'
import { REPO_URL, clearCache, knownCounts, load } from './lib/client'
import { useTheme } from './lib/hooks'
import { go, useRoute } from './lib/router'
import Details from './components/Details'
import Glass from './components/Glass'
import { Mark } from './components/Logo'
import RefreshPanel from './components/RefreshPanel'
import SearchBox from './components/SearchBox'
import Landing from './pages/Landing'
import Overview from './pages/Overview'
import Stocks from './pages/Stocks'
import Indices from './pages/Indices'
import Funds from './pages/Funds'
import ApiDocs from './pages/ApiDocs'

const PAGES = {
  home: { title: "Pakistan's market prices", component: Landing },
  overview: { label: 'Market', title: 'Market', component: Overview, icon: IconMarket, on: IconMarketOn },
  stocks: { label: 'Stocks', title: 'Stocks', component: Stocks, icon: IconStocks, on: IconStocksOn },
  funds: { label: 'Funds', title: 'Mutual funds', component: Funds, icon: IconFunds, on: IconFundsOn },
  indices: { label: 'Indices', title: 'Indices', component: Indices, icon: IconIndices, on: IconIndicesOn },
  api: { label: 'API', title: 'API', component: ApiDocs, icon: IconApi, on: IconApiOn },
}
const TABS = ['overview', 'stocks', 'funds', 'indices', 'api']

export default function App() {
  const { page: route, params } = useRoute()
  const [theme, toggleTheme] = useTheme()
  const [nonce, setNonce] = useState(0)
  const [searching, setSearching] = useState(false)
  const [refreshOpen, setRefreshOpen] = useState(false)

  const id = PAGES[route] ? route : 'home'
  const Page = PAGES[id].component

  useEffect(() => {
    // Record counts for the update sheet. Nothing on screen waits for it.
    load('catalog').catch(() => {})
  }, [nonce])

  useEffect(() => {
    document.title = id === 'home' ? "Nirkh: Pakistan's market prices" : `${PAGES[id].title} | Nirkh`
  }, [id])

  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)
      if ((event.key === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) {
        event.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const reload = useCallback(() => {
    clearCache()
    setNonce((value) => value + 1)
  }, [])

  const tab = (key) => {
    const Icon = key === id ? PAGES[key].on : PAGES[key].icon
    return (
      <a key={key} href={`#/${key}`} className="tab" aria-current={key === id ? 'page' : undefined}
        onClick={(event) => { event.preventDefault(); go(key) }}>
        <Icon aria-hidden="true" />
        <span>{PAGES[key].label}</span>
      </a>
    )
  }

  return (
    <>
      <a className="skip" href="#main" onClick={(event) => { event.preventDefault(); document.getElementById('main').focus() }}>
        Skip to content
      </a>

      <Glass as="header" className="top">
        <a className="brand" href="#/home" aria-label="Nirkh home" onClick={(event) => { event.preventDefault(); go('home') }}>
          <Mark size={30} />
          Nirkh
        </a>
        <nav className="tabs" aria-label="Main">{TABS.map(tab)}</nav>
        <div className="top-end">
          <button type="button" className="icon-btn" aria-label="Search stocks and funds" onClick={() => setSearching(true)}>
            <IconSearch aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn" onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Use the light theme' : 'Use the dark theme'}>
            {theme === 'dark' ? <IconSun aria-hidden="true" /> : <IconMoon aria-hidden="true" />}
          </button>
        </div>
      </Glass>

      <main id="main" tabIndex={-1} key={id} className={id === 'home' ? 'home' : 'page'}>
        <Page nonce={nonce} params={params} onNavigate={go} onRefresh={() => setRefreshOpen(true)} />
      </main>

      <footer className="foot">
        <div className="foot-brand">
          <Mark size={36} />
          <p>
            <span lang="ur" dir="rtl" className="urdu">نرخ</span>, nirkh: Urdu for the quoted price.
          </p>
        </div>
        <nav aria-label="Footer">
          <button type="button" onClick={() => setRefreshOpen(true)}>Check for new prices</button>
          <a href={REPO_URL} target="_blank" rel="noreferrer">Source on GitHub</a>
          <a href="https://fintraxa.vercel.app" target="_blank" rel="noreferrer">Fintraxa</a>
        </nav>
        <p className="foot-legal">
          Prices come from the Pakistan Stock Exchange and the Mutual Funds Association of Pakistan. Nirkh is independent
          and is not affiliated with or endorsed by either. Logos belong to their owners and are shown to identify them.
          Nothing here is investment advice.
        </p>
      </footer>

      <Glass as="nav" className="dock" aria-label="Main">{TABS.map(tab)}</Glass>

      <Details params={params} />
      {searching && <SearchBox onClose={() => setSearching(false)} />}
      <RefreshPanel open={refreshOpen} onClose={() => setRefreshOpen(false)} counts={knownCounts()} onDone={reload} />
    </>
  )
}
