import { StockLogo } from './Logo'
import { Move } from './ui'
import { num } from '../lib/format'
import { openItem } from '../lib/router'

/** Logo, name, price, move: the short list used for movers and index members. */
export default function QuoteList({ rows }) {
  return (
    <ul className="quotes">
      {rows.map((row) => (
        <li key={row.symbol}>
          <button type="button" onClick={() => openItem('stock', row.symbol)}>
            <StockLogo symbol={row.symbol} size={40} />
            <span className="who">
              <b>{row.symbol}</b>
              <small>{row.name}</small>
            </span>
            <span className="num quotes-price">{num(row.current)}</span>
            <Move value={row.change_pct} />
          </button>
        </li>
      ))}
    </ul>
  )
}
