import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from 'motion/react'
import { Outlet, useLocation } from 'react-router-dom'
import { motionTokens, pageTransition } from '../../motion/tokens'

const revealSelector = [
  '.home-section',
  '.trust-strip',
  '.listing-page__intro',
  '.editorial-page > *',
  '.faq-page > *',
  '.contact-page > *',
  '.page-header',
  '.demo-note',
  '.resource-panel',
  '.auth-card',
  '.form-section',
  '.detail-layout',
  '.registration-card',
  '.messages-shell',
  '.notification-layout',
  '.settings-layout',
  '.error-page > div',
].join(',')

const staggerSelector = [
  '.event-grid > *',
  '.directory-grid > *',
  '.metrics-grid > *',
  '.dashboard-grid > *',
  '.roles-grid > *',
  '.bento-grid > *',
  '.exhibitor-row > *',
  '.management-link-grid > *',
  '.bookmark-grid > *',
  '.resource-list > article',
  '.action-list > article',
  '.timeline-list > article',
].join(',')

const spotlightSelector = [
  '.event-card',
  '.directory-card',
  '.metric-card',
  '.panel',
  '.roles-grid > article',
  '.management-link-grid > a',
].join(',')

function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 32, mass: 0.28 })
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />
}

function MotionEnhancer() {
  const observerRef = useRef(null)

  useEffect(() => {
    const root = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canPoint = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    let scanFrame = 0

    root.classList.add('motion-ready')

    if (!reduced && 'IntersectionObserver' in window) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            entry.target.classList.add('is-motion-visible')
            observerRef.current?.unobserve(entry.target)
          })
        },
        { threshold: 0.12, rootMargin: '0px 0px -7% 0px' },
      )
    }

    const bindReveal = (element, order = 0) => {
      if (element.dataset.motionBound) return
      element.dataset.motionBound = 'true'
      element.dataset.motionReveal = 'true'
      element.style.setProperty('--motion-order', String(Math.min(order, 8)))

      if (reduced || !observerRef.current) {
        element.classList.add('is-motion-visible')
        return
      }

      const bounds = element.getBoundingClientRect()
      if (bounds.top < window.innerHeight * 0.93) {
        requestAnimationFrame(() => element.classList.add('is-motion-visible'))
      } else {
        observerRef.current.observe(element)
      }
    }

    const scan = () => {
      document.querySelectorAll(revealSelector).forEach((element) => bindReveal(element))

      document.querySelectorAll(staggerSelector).forEach((element) => {
        const siblings = Array.from(element.parentElement?.children || [])
        bindReveal(element, siblings.indexOf(element))
      })

      if (canPoint && !reduced) {
        document.querySelectorAll(spotlightSelector).forEach((element) => {
          element.dataset.motionSpotlight = 'true'
        })
      }
    }

    const queueScan = () => {
      cancelAnimationFrame(scanFrame)
      scanFrame = requestAnimationFrame(scan)
    }

    const mutations = new MutationObserver(queueScan)
    mutations.observe(document.body, { childList: true, subtree: true })
    scan()

    const handlePointerMove = (event) => {
      if (!canPoint || reduced || !(event.target instanceof Element)) return
      const card = event.target.closest('[data-motion-spotlight="true"]')
      if (!card) return
      const bounds = card.getBoundingClientRect()
      card.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`)
      card.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`)
    }

    document.addEventListener('pointermove', handlePointerMove, { passive: true })

    return () => {
      cancelAnimationFrame(scanFrame)
      mutations.disconnect()
      observerRef.current?.disconnect()
      observerRef.current = null
      document.removeEventListener('pointermove', handlePointerMove)
      root.classList.remove('motion-ready')
    }
  }, [])

  return null
}

export function MotionProvider({ children }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: motionTokens.duration.component, ease: motionTokens.easing.standard }}
    >
      <MotionEnhancer />
      <ScrollProgress />
      {children}
    </MotionConfig>
  )
}

export function AnimatedOutlet({ className = '' }) {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        className={`route-stage ${className}`}
        key={location.pathname}
        {...pageTransition}
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  )
}

export function Reveal({ children, className = '', as = 'div', delay = 0 }) {
  const Component = motion[as]
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y: motionTokens.distance.component }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: motionTokens.duration.section,
        delay,
        ease: motionTokens.easing.standard,
      }}
    >
      {children}
    </Component>
  )
}
