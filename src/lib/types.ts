export type MediaType = 'movie' | 'tv'
export type Mode = 'episodes' | 'seasons'
export interface Person { uid: string; displayName: string; email?: string | null }

export interface Rating {
  score?: number | null
  mode?: Mode
  seasons?: Record<string, number>
  episodes?: Record<string, number>
  uid?: string
  userName?: string
  updatedAt?: unknown
}
export type Ratings = Record<string, Rating>

export interface SeasonInfo { n: number; name: string; count: number }
export interface Detail {
  id: number; type: MediaType; title: string; overview: string; year: number | null
  tmdbRating: number | null; poster: string | null; backdrop: string | null; logo: string | null
  runtime: number | null; credits: string[]; genres: string[]; totalSeasons: number | null; totalEpisodes: number | null
  seasons: SeasonInfo[]
}
export interface Episode { n: number; name: string; runtime: number | null; still: string | null; overview: string }
export interface SearchResult { id: number; type: MediaType; title: string; year: string; poster: string | null }

export interface UserScore { userName: string; average: number; mode: string }
export interface FeedItem {
  id: string; tmdbId: number; mediaType: MediaType; title: string; posterPath: string | null
  releaseYear: number | null; userScores: Record<string, UserScore>; updatedAt?: { toMillis(): number } | null
}

export interface PendingEntry { uid: string; displayName: string; email: string; status: 'pending' | 'rejected' }
export interface Member { uid: string; displayName: string; email: string }

export type WatchStatus = 'watching' | 'waiting' | 'done'
export type SortKey = 'rating-desc' | 'rating-asc' | 'recent' | 'oldest'
export interface WatchItem {
  id: string; tmdbId: number; mediaType: MediaType; title: string; posterPath: string | null
  releaseYear: number | null; addedBy: string; addedByName: string
}
