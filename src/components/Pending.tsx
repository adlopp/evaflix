import { useEffect, useState } from 'react'
import { useApp } from '../App'
import { useWatchlist, removeFromWatchlist, markSeen } from '../lib/extras'
import { ConfirmSheet } from './Sheets'
import type { WatchItem } from '../lib/types'
import { Poster, typeLabel } from './Home'

export default function Pending() {
  const { user } = useApp()
  const items = useWatchlist()
  const [del, setDel] = useState<WatchItem | null>(null)
  useEffect(() => { if (items) markSeen(items) }, [items])
  return (
    <div className="page">
      <div className="detail-top"><button className="back" onClick={() => (history.length > 1 ? history.back() : (location.hash = ''))}>‹ Volver</button></div>
      <h2 className="section" style={{ marginTop: 8 }}>Pendientes de ver</h2>
      {!items ? <div className="skel" /> : !items.length ? (
        <p className="muted empty">No hay nada pendiente. Abre una serie o película y pulsa “Apuntar para ver en otro momento”.</p>
      ) : (
        <ul className="list">
          {items.map(i => (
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
