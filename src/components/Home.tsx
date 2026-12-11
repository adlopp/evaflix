import { useEffect, useRef, useState } from 'react'
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useApp } from '../App'
import { searchMulti, img } from '../lib/tmdb'
import { fmt } from '../lib/scores'
import Avatar from './Avatar'
import ProfileSheet from './ProfileSheet'

import type { FeedItem, SearchResult } from '../lib/types'

export const typeLabel = (t: string) => (t === 'tv' ? 'Serie' : 'Película')

function Poster({ path, title }: { path?: string | null; title?: string }) {
  return path ? <img className="poster" src={img(path, 'w154')} alt="" loading="lazy" width="54" height="81" /> : <div className="poster ph">{title?.[0]}</div>
}

function Feed() {
  const { user, people } = useApp()
  const [items, setItems] = useState<FeedItem[] | null>(null)
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'media_items'), orderBy('updatedAt', 'desc'), limit(40)), s =>
        setItems(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as FeedItem).filter(i => Object.keys(i.userScores || {}).length)),
      ),
    [],
  )
  if (!items) return <div className="skel-list">{[0, 1, 2, 3].map(i => <div key={i} className="skel" />)}</div>
  if (!items.length) return <p className="muted empty">Aún no hay valoraciones. Busca algo y puntúalo.</p>
  return (
    <ul className="list">
      {items.map(i => {
        // Mi nota primero, luego el resto, usando el orden de "people".
        const rows = people.filter(p => i.userScores[p.uid]).map(p => ({ ...i.userScores[p.uid], uid: p.uid, name: p.uid === user.uid ? p.displayName : p.displayName }))
        return (
          <li key={i.id}>
            <a className="card row" href={`#/${i.mediaType}/${i.tmdbId}`}>
              <Poster path={i.posterPath} title={i.title} />
              <div className="grow">
                <div className="title">{i.title}</div>
                <div className="meta"><span className="badge">{typeLabel(i.mediaType)}</span>{i.releaseYear && <span className="num">{i.releaseYear}</span>}</div>
                <div className="scores">
                  {rows.map(r => (
                    <span key={r.uid} className="score-pill"><span className="who">{r.name}</span><b className="num gold">{fmt(r.average)}</b><span className="gold star">★</span></span>
                  ))}
                </div>
              </div>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

function Results({ q }: { q: string }) {
  const [res, setRes] = useState<SearchResult[] | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    setErr(false)
    const t = setTimeout(() => searchMulti(q).then(setRes).catch(() => setErr(true)), 300)
    return () => clearTimeout(t)
  }, [q])
  if (err) return <p className="error">No se pudo buscar. Revisa tu conexión o la clave de TMDB.</p>
  if (!res) return <div className="skel-list">{[0, 1, 2].map(i => <div key={i} className="skel" />)}</div>
  if (!res.length) return <p className="muted empty">Sin resultados para “{q}”.</p>
  return (
    <ul className="list">
      {res.map(r => (
        <li key={r.type + r.id}>
          <a className="card row" href={`#/${r.type}/${r.id}`}>
            <Poster path={r.poster} title={r.title} />
            <div className="grow">
              <div className="title">{r.title}</div>
              <div className="meta"><span className="badge">{typeLabel(r.type)}</span>{r.year && <span className="num">{r.year}</span>}</div>
            </div>
          </a>
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  const { user, isAdmin, requests } = useApp()
  const waiting = isAdmin && requests.some(r => r.status === 'pending')
  const [q, setQ] = useState('')
  const term = q.trim()
  const [profile, setProfile] = useState(false)
  return (
    <div className="page">
      <header className="topbar">
        <h1 className="brand sm">Evaflix</h1>
        <button className="avatar-btn" onClick={() => setProfile(true)} aria-label="Perfil"><Avatar name={user.displayName} />{waiting && <span className="dot" />}</button>
      </header>
      <div className="searchbar">
        <svg className="s-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input className="field search" type="search" placeholder="Buscar películas y series" value={q} onChange={e => setQ(e.target.value)} enterKeyHint="search" />
      </div>
      <h2 className="section">{term.length > 1 ? 'Resultados' : 'Últimas valoraciones'}</h2>
      {term.length > 1 ? <Results q={term} /> : <Feed />}
      {profile && <ProfileSheet onClose={() => setProfile(false)} />}
    </div>
  )
}
