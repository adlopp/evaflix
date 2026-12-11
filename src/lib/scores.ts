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

// Nota de una temporada según el modo del usuario, con respaldo en la otra fuente.
export function seasonValue(r: Rating | undefined, s: number | string) {
  if (!r) return null
  const direct = r.seasons?.[s] ?? null
  const eps = mean(epScores(r, s))
  return r.mode === 'seasons' ? direct ?? eps : eps ?? direct
}

// { average, mode } de un usuario para una serie.
export function tvOverall(r?: Rating): { average: number | null; mode: Mode } {
  if (!r) return { average: null, mode: 'episodes' }
  const fromEps = mean(Object.values(r.episodes || {}))
  const fromSeasons = mean(Object.values(r.seasons || {}))
  if (r.mode === 'seasons') return fromSeasons != null ? { average: fromSeasons, mode: 'seasons' } : { average: fromEps, mode: 'episodes' }
  return fromEps != null ? { average: fromEps, mode: 'episodes' } : { average: fromSeasons, mode: 'seasons' }
}

export function overallOf(type: MediaType, r?: Rating): { average: number | null; mode: string | null } {
  if (!r) return { average: null, mode: null }
  return type === 'movie' ? { average: r.score ?? null, mode: 'movie' } : tvOverall(r)
}
