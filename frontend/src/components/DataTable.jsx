import { useRef } from 'react'
import { Empty } from './ui'
import { IconCaretLeft, IconCaretRight, IconSortDown, IconSortUp } from '../lib/icons'

/**
 * One sortable, paginated table for stocks and funds.
 *
 * Columns drop out by width (`hide`), so a phone gets the name, the price and
 * the move with no sideways scrolling; everything dropped is one tap away in
 * the row's detail sheet.
 */
export default function DataTable({ columns, rows, rowKey, onRow, rowLabel, sort, onSort, page, empty }) {
  const top = useRef(null)

  if (!rows.length) {
    return <Empty title={empty?.title || 'No matching rows'} hint={empty?.hint} action={empty?.action} />
  }

  const turn = (move) => () => {
    move()
    top.current?.scrollIntoView({ block: 'start' })
  }
  const cls = (column) =>
    [column.align === 'right' && 'right', column.hide && `hide-${column.hide}`, column.main && 'main-cell']
      .filter(Boolean)
      .join(' ')

  return (
    <div ref={top} className="table-anchor">
      <table className="data">
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.key === column.key
              return (
                <th
                  key={column.key}
                  className={cls(column)}
                  scope="col"
                  aria-sort={active ? (sort.ascending ? 'ascending' : 'descending') : undefined}
                >
                  <button type="button" onClick={() => onSort(column.key)}>
                    {column.header}
                    {active && (sort.ascending ? <IconSortUp aria-hidden="true" /> : <IconSortDown aria-hidden="true" />)}
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)} onClick={() => onRow(row)}>
              {columns.map((column) => (
                <td key={column.key} className={cls(column)}>
                  {column.main ? (
                    // The whole row takes a click; this button is what a
                    // keyboard and a screen reader get.
                    <button type="button" className="row-open" aria-label={rowLabel(row)}>
                      {column.render(row)}
                    </button>
                  ) : (
                    column.render(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {page && page.pages > 1 && (
        <nav className="pager" aria-label="Table pages">
          <span className="num">
            {page.from.toLocaleString()} to {page.to.toLocaleString()} of {page.total.toLocaleString()}
          </span>
          <button type="button" className="btn" onClick={turn(page.previous)} disabled={page.page === 0}>
            <IconCaretLeft aria-hidden="true" />
            Previous
          </button>
          <button type="button" className="btn" onClick={turn(page.next)} disabled={page.page >= page.pages - 1}>
            Next
            <IconCaretRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  )
}
