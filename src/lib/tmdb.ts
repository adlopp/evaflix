const BASE = 'https://api.themoviedb.org/3'
const KEY = import.meta.env.VITE_TMDB_API_KEY
const TOKEN = import.meta.env.VITE_TMDB_TOKEN
import type { Detail, Episode, MediaType, SearchResult } from './types'
const cache = new Map<string, { t: number; v: any }>()

export const img = (path: string | null | undefined, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined)

async function get(path: string, params: Record<string, string> = {}, { ttl = 1000 * 60 * 30, pick = (v: any) => v } = {}): Promise<any> {
  const q = new URLSearchParams({ language: 'es-ES', ...params })
  if (!TOKEN && KEY) q.set('api_key', KEY)
  const url = `${BASE}${path}?${q}`
  const hit = cache.get(url)
  if (hit && Date.now() - hit.t < ttl) return hit.v
  const ls = localStorage.getItem('tmdb:' + url)
  if (ls) {
    try { const o = JSON.parse(ls); if (Date.now() - o.t < 1000 * 60 * 60 * 24 * 7) { cache.set(url, o); return o.v } } catch {}
  }
  const res = await fetch(url, TOKEN ? { headers: { Authorization: `Bearer ${TOKEN}` } } : undefined)
  if (!res.ok) throw new Error(`TMDB ${res.status}`)
  const v = pick(await res.json())
  const o = { t: Date.now(), v }
  cache.set(url, o)
  if (!path.startsWith('/search')) { try { localStorage.setItem('tmdb:' + url, JSON.stringify(o)) } catch {} }
  return v
}

export async function searchMulti(query: string): Promise<SearchResult[]> {
  const d = await get('/search/multi', { query, include_adult: 'false' }, { ttl: 1000 * 60 * 5 })
  return d.results
    .filter((r: any) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r: any) => ({
      id: r.id,
      type: r.media_type,
      title: r.title || r.name,
      year: (r.release_date || r.first_air_date || '').slice(0, 4),
      poster: r.poster_path,
    }))
}

function pickLogo(logos: any[] = []): string | null {
  const rank = (l: any) => (l.iso_639_1 === 'es' ? 0 : l.iso_639_1 === 'en' ? 1 : l.iso_639_1 == null ? 2 : 3)
  return [...logos].sort((a, b) => rank(a) - rank(b) || b.vote_average - a.vote_average)[0]?.file_path || null
}

export async function getDetail(type: MediaType, id: string | number): Promise<Detail> {
  const [d, im, directors] = await Promise.all([
    get(`/${type}/${id}`),
    get(`/${type}/${id}/images`, { include_image_language: 'es,en,null' }).catch(() => ({ logos: [] })),
    type === 'movie'
      ? get(`/movie/${id}/credits`, {}, { pick: c => (c.crew || []).filter((p: any) => p.job === 'Director').map((p: any) => p.name) }).catch(() => [])
      : [],
  ])
  return {
    id: Number(id),
    type,
    title: d.title || d.name,
    overview: d.overview || '',
    credits: (type === 'tv' ? (d.created_by || []).map((p: any) => p.name) : directors).slice(0, 3),
    year: Number((d.release_date || d.first_air_date || '').slice(0, 4)) || null,
    tmdbRating: d.vote_average ? Math.round(d.vote_average * 10) / 10 : null,
    poster: d.poster_path,
    backdrop: d.backdrop_path,
    logo: pickLogo(im.logos),
    runtime: d.runtime || d.episode_run_time?.[0] || null,
    genres: (d.genres || []).map((g: any) => g.name),
    totalSeasons: d.number_of_seasons ?? null,
    totalEpisodes: d.number_of_episodes ?? null,
    seasons: (d.seasons || []).map((s: any) => ({ n: s.season_number, name: s.name, count: s.episode_count })),
  }
}

export async function getSeason(id: string | number, n: number): Promise<Episode[]> {
  const d = await get(`/tv/${id}/season/${n}`)
  return (d.episodes || []).map((e: any) => ({
    n: e.episode_number,
    name: e.name,
    runtime: e.runtime,
    still: e.still_path,
    overview: e.overview,
  }))
}
