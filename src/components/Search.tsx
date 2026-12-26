import { useEffect, useState } from 'react'
import { searchMulti } from '../lib/tmdb'
import type { SearchResult } from '../lib/types'
import { Poster, SkeletonList, typeLabel } from './Media'
import { SearchIcon } from './Icons'

function Results({ q }: { q: string }) {
  const [res, setRes] = useState<SearchResult[] | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    setErr(false)
    let live = true
    const t = setTimeout(() => searchMulti(q).then(r => live && setRes(r)).catch(() => live && setErr(true)), 300)
    return () => { live = false; clearTimeout(t) }
  }, [q])
  if (err) return <p className="error">No se pudo buscar. Revisa tu conexión e inténtalo de nuevo.</p>
  if (!res) return <SkeletonList />
  if (!res.length) return <p className="empty">Sin resultados para “{q}”.</p>
  return (
    <ul className="list">
      {res.map(r => (
        <li key={r.type + r.id} className="item">
          <a className="item-link" href={`#/${r.type}/${r.id}`}>
            <div className="poster-col"><Poster path={r.poster} title={r.title} /></div>
            <div className="grow">
              <div className="title">{r.title}</div>
              <div className="meta"><span>{typeLabel(r.type)}</span>{r.year && <span className="num">{r.year}</span>}</div>
            </div>
          </a>
        </li>
      ))}
    </ul>
  )
}

export default function Search() {
  // La búsqueda se conserva al volver de una ficha.
  const [q, setQ] = useState(() => sessionStorage.getItem('q') || '')
  const change = (v: string) => { setQ(v); sessionStorage.setItem('q', v) }
  const term = q.trim()
  return (
    <div className="page">
      <h1 className="sr-only">Buscar</h1>
      <div className="searchbar">
        <span className="s-ico"><SearchIcon size={18} /></span>
        <input className="field search" type="search" aria-label="Buscar películas y series" placeholder="Título de película o serie" value={q} onChange={e => change(e.target.value)} enterKeyHint="search" autoComplete="off" autoFocus={!q} />
      </div>
      {term.length > 1 ? <Results q={term} /> : <p className="empty">Escribe un título para puntuarlo o guardarlo en pendientes.</p>}
    </div>
  )
}
