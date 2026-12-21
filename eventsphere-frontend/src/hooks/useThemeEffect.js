import { useEffect } from 'react'
import { useAppStore } from '../stores/useAppStore'

export function useThemeEffect() {
  const theme = useAppStore((state) => state.theme)
  useEffect(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const resolved = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
    document.documentElement.dataset.theme = resolved
    document.documentElement.style.colorScheme = resolved
  }, [theme])
}
