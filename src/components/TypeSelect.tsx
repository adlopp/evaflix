import { useState } from 'react'
import type { MediaType } from '../lib/types'

// "Series" por defecto; se recuerda mientras la app siga abierta.
export function useTypeFilter(key: string) {
  const [type, setType] = useState<MediaType>(() => (sessionStorage.getItem(key) as MediaType) || 'tv')
  return [type, (t: MediaType) => { setType(t); sessionStorage.setItem(key, t) }] as const
}

export default function TypeSelect({ value, onChange, news }: { value: MediaType; onChange: (t: MediaType) => void; news?: Partial<Record<MediaType, number>> }) {
  const label = (t: MediaType, text: string) => (news?.[t] && t !== value ? `${text} •` : text)
  return (
    <span className="type-select">
      <span aria-hidden="true">—</span>
      <span className="ts-box">
        <span aria-hidden="true">{value === 'tv' ? 'Series' : 'Películas'}</span>
        <i className="ts-arrow" aria-hidden="true" />
        <select value={value} onChange={e => onChange(e.target.value as MediaType)} aria-label="Ver series o películas">
          <option value="tv">{label('tv', 'Series')}</option>
          <option value="movie">{label('movie', 'Películas')}</option>
        </select>
      </span>
    </span>
  )
}
