import { useEffect, useState } from 'react'
import { useApp } from '../App'
import { useWatchlist, removeFromWatchlist, markSeen, unseenOf } from '../lib/extras'
import TypeSelect, { useTypeFilter } from './TypeSelect'
import { ConfirmSheet } from './Sheets'
import { Poster, SkeletonList } from './Media'
import { CloseIcon } from './Icons'
import type { WatchItem } from '../lib/types'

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
      <h1 className="page-title" style={{ paddingTop: 16 }}>Pendientes de ver <TypeSelect value={type} onChange={setType} news={news} /></h1>
      {!shown ? <SkeletonList /> : !shown.length ? (
        <p className="empty">No hay {type === 'tv' ? 'series' : 'películas'} pendientes. Abre una ficha y pulsa “Ver en otro momento”.<br /><a href="#/search">Buscar un título</a></p>
      ) : (
        <ul className="list">
          {shown.map((i, n) => (
            <li key={i.id} className="item">
              <a className="item-link" href={`#/${i.mediaType}/${i.tmdbId}`}>
                <div className="poster-col"><Poster path={i.posterPath} title={i.title} eager={n < 6} /></div>
                <div className="grow">
                  <div className="title">{i.title}</div>
                  {i.releaseYear && <div className="meta num">{i.releaseYear}</div>}
                  <div className="meta">Apuntada por {i.addedBy === user.uid ? 'ti' : i.addedByName}</div>
                </div>
              </a>
              <button className="dots" onClick={() => setDel(i)} aria-label={`Quitar ${i.title} de pendientes`}><CloseIcon /></button>
            </li>
          ))}
        </ul>
      )}
      {del && <ConfirmSheet title="¿Quitar de pendientes?" text={del.title} confirm="Quitar" onYes={() => removeFromWatchlist(del.id)} onClose={() => setDel(null)} />}
    </div>
  )
}
