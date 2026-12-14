export const MIN = 1
export const MAX = 10
export const STEP = 0.5

import type { MediaType, Mode, Rating } from './types'
const r1 = (n: number) => Math.round(n * 10) / 10
const mean = (a: number[]) => (a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : null)

export const fmt = (v: number | null | undefined) => (v == null ? '—' : Number(v).toFixed(1))
export const epKey = (s: number | string, e: number) => `${s}x${String(e).padStart(2, '0')}`
export const mediaKey = (type: string, id: string | number) => `${type}_${id}`

export function epScores(r: Rating | undefined, s: number | string) {
  const pre = `${s}x`
  return Object.entries(r?.episodes || {}).filter(([k]) => k.startsWith(pre)).map(([, v]) => v)
}

// Cada temporada tiene una sola nota: la media de sus capítulos o, si no hay, la de la temporada entera.
export function seasonValue(r: Rating | undefined, s: number | string) {
  if (!r) return null
  return mean(epScores(r, s)) ?? r.seasons?.[s] ?? null
}

// { average, mode } de un usuario para una serie.
export function tvOverall(r?: Rating): { average: number | null; mode: Mode } {
  if (!r) return { average: null, mode: 'episodes' }
  const byEpisodes = [...new Set(Object.keys(r.episodes || {}).map(k => k.split('x')[0]))]
  const whole = Object.entries(r.seasons || {}).filter(([s]) => !byEpisodes.includes(s)).map(([, v]) => v)
  // Solo capítulos: media de todos los capítulos.
  if (!whole.length) return { average: mean(Object.values(r.episodes || {})), mode: 'episodes' }
  // Con temporadas enteras: cada temporada pesa lo mismo, se haya puntuado como se haya puntuado.
  return { average: mean([...whole, ...byEpisodes.map(s => mean(epScores(r, s))!)]), mode: 'seasons' }
}

export function overallOf(type: MediaType, r?: Rating): { average: number | null; mode: string | null } {
  if (!r) return { average: null, mode: null }
  return type === 'movie' ? { average: r.score ?? null, mode: 'movie' } : tvOverall(r)
}

// Media final entre las notas medias de todos los que han votado (hasta 2 decimales, ej. 9.75).
export function finalAverage(vals: (number | null | undefined)[]): number | null {
  const v = vals.filter((x): x is number => typeof x === 'number')
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : null
}
export const fmtFinal = (v: number | null) => (v == null ? '—' : String(Number(v.toFixed(2))))
