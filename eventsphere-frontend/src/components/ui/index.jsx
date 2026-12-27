import { useEffect, useId, useRef } from 'react'
import { LoaderCircle, Search, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { motionTokens } from '../../motion/tokens'

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  children,
  ...props
}) {
  return (
    <motion.button
      className={`button button--${variant} button--${size} ${className}`}
      disabled={loading || props.disabled}
      whileTap={{ scale: 0.975 }}
      transition={motionTokens.spring}
      {...props}
    >
      <AnimatePresence initial={false}>
        {loading && (
          <motion.span
            className="button__loader"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 16, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
          >
            <LoaderCircle size={16} className="spin" />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
    </motion.button>
  )
}

export function StatusBadge({ status = 'neutral', children }) {
  return (
    <span className={`status status--${String(status).toLowerCase().replaceAll(' ', '-')}`}>
      <span className="status__dot" />
      {children || status}
    </span>
  )
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="page-header">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  )
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function SearchField({ value, onChange, placeholder = 'Search', label = 'Search' }) {
  return (
    <label className="search-field">
      <span className="sr-only">{label}</span>
      <Search size={18} aria-hidden="true" />
      <input value={value} onChange={onChange} placeholder={placeholder} />
      <AnimatePresence>
        {value && (
          <motion.button
            type="button"
            onClick={() => onChange({ target: { value: '' } })}
            aria-label="Clear search"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
          >
            <X size={15} />
          </motion.button>
        )}
      </AnimatePresence>
    </label>
  )
}

export function MetricCard({ label, value, change, icon: Icon, tone = 'cyan' }) {
  return (
    <motion.article
      className="metric-card"
      whileHover={{ y: -4 }}
      transition={motionTokens.spring}
      data-motion-spotlight="true"
    >
      <div className={`metric-card__icon metric-card__icon--${tone}`}>
        {Icon && <Icon size={19} />}
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      {change && <small>{change}</small>}
    </motion.article>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      className="empty-state"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: motionTokens.duration.section, ease: motionTokens.easing.standard }}
    >
      {Icon && (
        <motion.div
          className="empty-state__icon"
          initial={{ scale: 0.75, rotate: -8 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={motionTokens.spring}
        >
          <Icon size={24} />
        </motion.div>
      )}
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </motion.div>
  )
}

export function Modal({ open, title, description, children, onClose, footer }) {
  const titleId = useId()
  const descriptionId = useId()
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus())
    const handleKeyDown = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      cancelAnimationFrame(focusFrame)
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => event.target === event.currentTarget && onClose()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: motionTokens.duration.component }}
        >
          <motion.section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            initial={{ opacity: 0, y: 18, scale: 0.965 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={motionTokens.spring}
          >
            <button
              ref={closeRef}
              className="icon-button modal__close"
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
            >
              <X size={19} />
            </button>
            <div className="modal__header">
              <h2 id={titleId}>{title}</h2>
              {description && <p id={descriptionId}>{description}</p>}
            </div>
            <div className="modal__body">{children}</div>
            {footer && <footer className="modal__footer">{footer}</footer>}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function DemoDataNote() {
  return (
    <div className="demo-note">
      <span>DEMO DATA</span>
      <p>Mock mode is active. Actions are simulated locally until the Express API is connected.</p>
    </div>
  )
}
