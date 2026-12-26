export type Theme = 'dark' | 'light'
const META = { dark: '#111110', light: '#F7F7F5' }

export const getTheme = (): Theme => (localStorage.getItem('theme') === 'light' ? 'light' : 'dark')

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[t])
  localStorage.setItem('theme', t)
}
