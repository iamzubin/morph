import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

type Theme = 'dark' | 'light'

interface ThemeContextValue {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => {},
  setTheme: () => {}
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem('morph-theme') as Theme) || 'dark'
  })

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'light')
    root.classList.add(theme)

    // Set CSS variables for theming
    if (theme === 'dark') {
      root.style.setProperty('--bg-primary', '#171717')
      root.style.setProperty('--bg-secondary', '#262626')
      root.style.setProperty('--bg-tertiary', '#404040')
      root.style.setProperty('--text-primary', '#f5f5f5')
      root.style.setProperty('--text-secondary', '#a3a3a3')
      root.style.setProperty('--text-muted', '#737373')
      root.style.setProperty('--border-color', '#404040')
      root.style.setProperty('--accent', '#3b82f6')
    } else {
      root.style.setProperty('--bg-primary', '#ffffff')
      root.style.setProperty('--bg-secondary', '#f5f5f5')
      root.style.setProperty('--bg-tertiary', '#e5e5e5')
      root.style.setProperty('--text-primary', '#171717')
      root.style.setProperty('--text-secondary', '#525252')
      root.style.setProperty('--text-muted', '#a3a3a3')
      root.style.setProperty('--border-color', '#d4d4d4')
      root.style.setProperty('--accent', '#2563eb')
    }

    localStorage.setItem('morph-theme', theme)
  }, [theme])

  const setTheme = (t: Theme) => setThemeState(t)
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'))

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
