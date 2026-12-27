import { Laptop, Moon, Sun } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../stores/useAppStore'

const order = ['light', 'dark', 'system']

export function ThemeToggle() {
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)
  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Laptop
  const next = order[(order.indexOf(theme) + 1) % order.length]

  return (
    <motion.button
      type="button"
      className="icon-button theme-toggle"
      onClick={() => setTheme(next)}
      aria-label={`Theme: ${theme}. Switch to ${next}.`}
      title={`Theme: ${theme}`}
      whileTap={{ scale: 0.9 }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
          transition={{ duration: 0.18 }}
        >
          <Icon size={18} />
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}
