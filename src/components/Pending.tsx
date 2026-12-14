import { useEffect, useState } from 'react'
import { useApp } from '../App'
import { useWatchlist, removeFromWatchlist, markSeen, unseenOf } from '../lib/extras'
import TypeSelect, { useTypeFilter } from './TypeSelect'
import { ConfirmSheet } from './Sheets'
import type { WatchItem } from '../lib/types'
import { Poster, typeLabel } from './Home'

export default function Pending() {
  const { user } = useApp()
  const items = useWatchlist()
  const [del, setDel] = useState<WatchItem | null>(null)
  const [type, setType] = useTypeFilter('pendingType')
  const shown = items?.filter(i => i.mediaType === type)
  useEffect(() => { if (items) markSeen(items.filter(i => i.mediaType === type)) }, [items, type])
  const unseen = unseenOf(items ?? [])
  const news = { tv: unseen.filter(i => i.mediaType === 'tv').length, movie: unseen.filter(i => i.mediaType === 'movie').length }
  return (
    <div className="page">
      <div className="detail-top"><button className="back" onClick={() => (history.length > 1 ? history.back() : (location.hash = ''))}>‹ Volver</button></div>
      <h2 className="section" style={{ marginTop: 8 }}>Pendientes de ver <TypeSelect value={type} onChange={setType} news={news} /></h2>
      {!shown ? <div className="skel" /> : !shown.length ? (
        <p className="muted empty">No hay {type === 'tv' ? 'series' : 'películas'} pendientes. Abre una y pulsa “Ver en otro momento”.</p>
      ) : (
        <ul className="list">
          {shown.map(i => (
            <li key={i.id} className="card row feed">
              <a className="card-link" href={`#/${i.mediaType}/${i.tmdbId}`}>
                <Poster path={i.posterPath} title={i.title} />
                <div className="grow">
                  <div className="title">{i.title}</div>
                  <div className="meta"><span className="badge">{typeLabel(i.mediaType)}</span>{i.releaseYear && <span className="num">{i.releaseYear}</span>}</div>
                  <div className="dim sm" style={{ marginTop: 8 }}>Apuntada por {i.addedBy === user.uid ? 'ti' : i.addedByName}</div>
                </div>
              </a>
              <button className="dots" onClick={() => setDel(i)} aria-label="Quitar de pendientes">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {del && <ConfirmSheet title="¿Seguro que quieres quitar la serie de pendientes?" text={del.title} confirm="Quitar" onYes={() => removeFromWatchlist(del.id)} onClose={() => setDel(null)} />}
    </div>
  )
}
