import { useEffect, useRef } from 'react'
import { IconClose } from '../lib/icons'

/**
 * A modal sheet: centred on a desktop, rising from the bottom on a phone.
 * Built on <dialog>, so focus trapping, Escape and inert background are the
 * browser's own.
 */
export default function Sheet({ onClose, label, locked = false, className = '', children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      // Not the close button, which is what the browser would pick.
      ;(dialog.querySelector('[data-focus]') || dialog.querySelector('.sheet-in')).focus()
    }
    document.documentElement.classList.add('has-sheet')
    return () => document.documentElement.classList.remove('has-sheet')
  }, [])

  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        if (!locked) onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current && !locked) onClose()
      }}
    >
      <div className="sheet-in" tabIndex={-1}>
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close" disabled={locked}>
          <IconClose aria-hidden="true" />
        </button>
        {children}
      </div>
    </dialog>
  )
}
