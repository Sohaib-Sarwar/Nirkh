import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Glass from './Glass'
import { IconCaretDown, IconCheck, IconClose, IconSearch } from '../lib/icons'
import { int } from '../lib/format'

/**
 * A filter menu. The first option is the "everything" one, with value ''.
 *
 * It replaces the browser's own select because these lists run to 38 entries:
 * people need to type into them, and to see how much is behind each choice.
 * Focus stays on one element while open and the active row is announced through
 * `aria-activedescendant`, which is what a screen reader expects of a listbox.
 */
export default function Select({ value, onChange, options, label, placeholder }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [place, setPlace] = useState({ up: false, height: 380 })
  const root = useRef(null)
  const button = useRef(null)
  const input = useRef(null)
  const list = useRef(null)
  const id = useId()

  const chosen = options.find((option) => option.value === value) || options[0]
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return options
    return options.filter((option) => option.value && words.every((word) => option.label.toLowerCase().includes(word)))
  }, [options, query])

  const show = () => {
    const box = button.current.getBoundingClientRect()
    // The dock covers the bottom of a phone screen, the bar the top of any.
    const dock = document.querySelector('.dock')?.offsetHeight || 0
    const below = window.innerHeight - box.bottom - dock - 32
    const above = box.top - 96
    const up = below < 260 && above > below
    setPlace({ up, height: Math.max(200, Math.min(420, up ? above : below)) })
    setQuery('')
    setActive(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }
  const hide = (refocus = true) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }
  const pick = (option) => {
    if (!option) return
    onChange(option.value)
    hide()
  }

  useEffect(() => {
    if (!open) return undefined
    // On a touch screen this would throw the keyboard over the list.
    const touch = window.matchMedia('(pointer: coarse)').matches
    ;(touch ? list : input).current?.focus({ preventScroll: true })
    const outside = (event) => !root.current?.contains(event.target) && setOpen(false)
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const onKeyDown = (event) => {
    const last = shown.length - 1
    const move = {
      ArrowDown: () => setActive((at) => (at >= last ? 0 : at + 1)),
      ArrowUp: () => setActive((at) => (at <= 0 ? last : at - 1)),
      PageDown: () => setActive((at) => Math.min(last, at + 8)),
      PageUp: () => setActive((at) => Math.max(0, at - 8)),
      Enter: () => pick(shown[active]),
      Escape: () => hide(),
    }[event.key]
    if (move) {
      event.preventDefault()
      move()
    } else if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div className="field field--select" ref={root}>
      <button
        ref={button}
        type="button"
        className="select"
        data-on={value ? '' : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${chosen.label}`}
        onClick={() => (open ? hide() : show())}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            show()
          }
        }}
      >
        <span>{chosen.label}</span>
        {!value && <IconCaretDown aria-hidden="true" />}
      </button>
      {value && (
        <button type="button" className="field-clear" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => onChange('')}>
          <IconClose aria-hidden="true" />
        </button>
      )}

      {open && (
        <Glass className="menu" data-up={place.up ? '' : undefined} onKeyDown={onKeyDown}>
          <div className="menu-in" style={{ maxHeight: place.height }}>
            <div className="menu-find">
              <IconSearch aria-hidden="true" />
              <input
                ref={input}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls={`${id}list`}
                aria-activedescendant={shown.length ? `${id}${active}` : undefined}
                aria-label={placeholder}
                placeholder={placeholder}
                autoComplete="off"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActive(0)
                }}
              />
            </div>
            <ul
              ref={list}
              id={`${id}list`}
              role="listbox"
              aria-label={label}
              tabIndex={-1}
              aria-activedescendant={shown.length ? `${id}${active}` : undefined}
            >
              {shown.map((option, index) => (
                <li
                  key={option.value}
                  id={`${id}${index}`}
                  role="option"
                  aria-selected={option.value === value}
                  data-active={index === active ? '' : undefined}
                  onPointerMove={() => index !== active && setActive(index)}
                  onClick={() => pick(option)}
                >
                  <IconCheck aria-hidden="true" />
                  <span>{option.label}</span>
                  <span className="num">{int(option.count)}</span>
                </li>
              ))}
            </ul>
            {!shown.length && <p className="menu-none">Nothing called “{query.trim()}”.</p>}
          </div>
        </Glass>
      )}
    </div>
  )
}
