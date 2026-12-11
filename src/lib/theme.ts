export type Theme = 'dark' | 'light'
const META = { dark: '#0B0C0F', light: '#F4F2EE' }

export const getTheme = (): Theme => (localStorage.getItem('theme') === 'light' ? 'light' : 'dark')

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[t])
  localStorage.setItem('theme', t)
}
