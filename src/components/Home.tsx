import { useEffect, useMemo, useRef, useState } from 'react'
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useApp } from '../App'
import { searchMulti, img } from '../lib/tmdb'
import { fmt, finalAverage, fmtFinal } from '../lib/scores'
import Avatar from './Avatar'
import TypeSelect, { useTypeFilter } from './TypeSelect'
import ProfileSheet from './ProfileSheet'

import { StatusSheet, SortSheet, StateInfo } from './Sheets'
import { STATUS_LABEL, setStatus, useStatuses, useWatchlist, useUnseen } from '../lib/extras'
import type { FeedItem, MediaType, SearchResult, SortKey, WatchStatus } from '../lib/types'

export const typeLabel = (t: string) => (t === 'tv' ? 'Serie' : 'Película')

export function Poster({ path, title }: { path?: string | null; title?: string }) {
  return path ? <img className="poster" src={img(path, 'w154')} alt="" loading="lazy" width="54" height="81" /> : <div className="poster ph">{title?.[0]}</div>
}

function useLongPress(onLong: () => void) {
  const timer = useRef<number>(0)
  const fired = useRef(false)
  const origin = useRef<[number, number]>([0, 0])
  const stop = () => clearTimeout(timer.current)
  return {
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false
      origin.current = [e.clientX, e.clientY]
      timer.current = window.setTimeout(() => { fired.current = true; navigator.vibrate?.(12); onLong() }, 450)
    },
    onPointerMove: (e: React.PointerEvent) => { if (Math.hypot(e.clientX - origin.current[0], e.clientY - origin.current[1]) > 10) stop() },
    onPointerUp: stop,
    onPointerCancel: stop,
    onClickCapture: (e: React.MouseEvent) => { if (fired.current) { e.preventDefault(); e.stopPropagation(); fired.current = false } },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }
}

function FeedCard({ i, status, onMenu, onInfo }: { i: FeedItem; status?: WatchStatus; onMenu: () => void; onInfo: () => void }) {
  const { user, people } = useApp()
  const lp = useLongPress(onMenu)
  const final = finalAverage(Object.values(i.userScores).map(u => u.average))
  const rows = people.filter(p => i.userScores[p.uid]).map(p => ({ ...i.userScores[p.uid], uid: p.uid, name: p.displayName }))
  return (
    <li className="card row feed" {...lp}>
      <a className="card-link" href={`#/${i.mediaType}/${i.tmdbId}`} draggable={false}>
        <div className="poster-col">
          <Poster path={i.posterPath} title={i.title} />
          {final != null && <div className="final" aria-label={`Media final ${fmtFinal(final)}`}><b className="num">{fmtFinal(final)}</b><span className="star">★</span></div>}
        </div>
        <div className="grow">
          <div className="title title-row">
            <span>{i.title}</span>
          </div>
          <div className="meta"><span className="badge">{typeLabel(i.mediaType)}</span>{i.releaseYear && <span className="num">{i.releaseYear}</span>}
          {status && (
            <span className="sdot-btn" role="button" tabIndex={0} aria-label={`Estado: ${STATUS_LABEL[status]}`} onClick={e => { e.preventDefault(); e.stopPropagation(); onInfo() }}>
              <span className={'sword ' + status}>{{ watching: 'Viendo', waiting: 'Esperando', done: 'Visto' }[status]}</span>
            </span>
          )}
          </div>
          <div className="scores">
            {rows.map(r => (
              <span key={r.uid} className="score-pill"><span className="who">{r.name}</span><b className="num gold">{fmt(r.average)}</b><span className="gold star">★</span></span>
            ))}
          </div>
        </div>
      </a>
      <button className="dots" onClick={onMenu} aria-label="Opciones">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
      </button>
    </li>
  )
}

function Feed({ sort, type }: { sort: SortKey; type: MediaType }) {
  const { user } = useApp()
  const [items, setItems] = useState<FeedItem[] | null>(null)
  const [menu, setMenu] = useState<FeedItem | null>(null)
  const [info, setInfo] = useState<FeedItem | null>(null)
  const statuses = useStatuses(user.uid)
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'media_items'), orderBy('updatedAt', 'desc'), limit(300)), s =>
        setItems(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as FeedItem).filter(i => Object.keys(i.userScores || {}).length)),
      ),
    [],
  )
  const sorted = useMemo(() => {
    if (!items) return null
    const ms = (i: FeedItem) => i.updatedAt?.toMillis?.() ?? 0
    const mine = (i: FeedItem) => i.userScores[user.uid]?.average ?? null
    return items.filter(i => i.mediaType === type).sort((a, b) => {
      if (sort === 'recent') return ms(b) - ms(a)
      if (sort === 'oldest') return ms(a) - ms(b)
      const x = mine(a), y = mine(b)
      if (x == null && y == null) return ms(b) - ms(a)
      if (x == null) return 1
      if (y == null) return -1
      return (sort === 'rating-desc' ? y - x : x - y) || ms(b) - ms(a)
    })
  }, [items, sort, type, user.uid])
  if (!sorted) return <div className="skel-list">{[0, 1, 2, 3].map(i => <div key={i} className="skel" />)}</div>
  if (!sorted.length) return <p className="muted empty">Aún no hay {type === 'tv' ? 'series' : 'películas'} valoradas. Busca algo y puntúalo.</p>
  return (
    <>
      <ul className="list">
        {sorted.map(i => <FeedCard key={i.id} i={i} status={statuses[i.id]} onMenu={() => setMenu(i)} onInfo={() => setInfo(i)} />)}
      </ul>
      {info && statuses[info.id] && <StateInfo title={info.title} status={statuses[info.id]} onChange={() => { setMenu(info); setInfo(null) }} onClose={() => setInfo(null)} />}
      {menu && <StatusSheet title={menu.title} value={statuses[menu.id]} onClose={() => setMenu(null)} onPick={s => setStatus(user.uid, menu.id, s)} />}
    </>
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

const TITLE: Record<SortKey, string> = {
  recent: 'Últimas valoraciones',
  oldest: 'Valoraciones más antiguas',
  'rating-desc': 'Mejor puntuadas por ti',
  'rating-asc': 'Peor puntuadas por ti',
}

export default function Home() {
  const { user, isAdmin, requests } = useApp()
  const waiting = isAdmin && requests.some(r => r.status === 'pending')
  const [q, setQ] = useState('')
  const term = q.trim()
  const [profile, setProfile] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [type, setType] = useTypeFilter('homeType')
  const [sort, setSort] = useState<SortKey>(() => (localStorage.getItem('sort') as SortKey) || 'recent')
  const pickSort = (k: SortKey) => { setSort(k); localStorage.setItem('sort', k) }
  const unseen = useUnseen(useWatchlist(), user.uid)
  return (
    <div className="page">
      <header className="topbar">
        <h1 className="brand sm">Evaflix</h1>
        <div className="top-actions">
          <a className="icon-circle" href="#/pending" aria-label="Pendientes de ver">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9z" /><path d="M3 9l2-4.5h14L21 9" /><path d="M8.5 14.5s1.4-2.4 3.5-2.4 3.5 2.4 3.5 2.4-1.4 2.4-3.5 2.4-3.5-2.4-3.5-2.4z" /><circle cx="12" cy="14.5" r=".8" fill="currentColor" /></svg>
            {unseen > 0 && <span className="notif" aria-label={`${unseen} nuevas`} />}
          </a>
          <button className="icon-circle" onClick={() => setSortOpen(true)} aria-label="Ordenar">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M8 20V5M8 5L4.5 8.5M8 5l3.5 3.5" /><path d="M16 4v15M16 19l-3.5-3.5M16 19l3.5-3.5" /></svg>
            {sort !== 'recent' && <span className="dot" />}
          </button>
        <button className="avatar-btn" onClick={() => setProfile(true)} aria-label="Perfil"><Avatar name={user.displayName} />{waiting && <span className="dot" />}</button>
        </div>
      </header>
      <div className="searchbar">
        <svg className="s-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input className="field search" type="search" placeholder="Buscar películas y series" value={q} onChange={e => setQ(e.target.value)} enterKeyHint="search" />
      </div>
      <h2 className="section">{term.length > 1 ? 'Resultados' : <>{TITLE[sort]} <TypeSelect value={type} onChange={setType} /></>}</h2>
      {term.length > 1 ? <Results q={term} /> : <Feed sort={sort} type={type} />}
      {sortOpen && <SortSheet value={sort} onPick={pickSort} onClose={() => setSortOpen(false)} />}
      {profile && <ProfileSheet onClose={() => setProfile(false)} />}
    </div>
  )
}
