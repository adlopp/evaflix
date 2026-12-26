import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useApp } from '../App'
import { fmt, finalAverage, fmtFinal } from '../lib/scores'
import TypeSelect, { useTypeFilter } from './TypeSelect'
import { Poster, SkeletonList } from './Media'
import { MoreIcon, SortIcon } from './Icons'
import { StatusSheet, SortSheet, StateInfo } from './Sheets'
import { STATUS_LABEL, setStatus, useStatuses } from '../lib/extras'
import type { FeedItem, SortKey, WatchStatus } from '../lib/types'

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

const STATE_WORD: Record<WatchStatus, string> = { watching: 'Viendo', waiting: 'Esperando', done: 'Visto' }

function FeedRow({ i, status, eager, onMenu, onInfo }: { i: FeedItem; status?: WatchStatus; eager: boolean; onMenu: () => void; onInfo: () => void }) {
  const { user, people } = useApp()
  const lp = useLongPress(onMenu)
  const final = finalAverage(Object.values(i.userScores).map(u => u.average))
  const rows = people.filter(p => i.userScores[p.uid])
  return (
    <li className="item" {...lp}>
      <a className="item-link" href={`#/${i.mediaType}/${i.tmdbId}`} draggable={false}>
        <div className="poster-col">
          <Poster path={i.posterPath} title={i.title} eager={eager} />
          {final != null && <div className="final" aria-label={`Media final ${fmtFinal(final)}`}><b className="val">{fmtFinal(final)}</b><span className="star">★</span></div>}
        </div>
        <div className="grow">
          <div className="title">{i.title}</div>
          <div className="meta">
            {i.releaseYear && <span className="num">{i.releaseYear}</span>}
            {status && (
              <span className="sdot-btn" role="button" tabIndex={0} aria-label={`Estado: ${STATUS_LABEL[status]}`} onClick={e => { e.preventDefault(); e.stopPropagation(); onInfo() }}>
                <span className={'sword ' + status}>{STATE_WORD[status]}</span>
              </span>
            )}
          </div>
          <div className="scores">
            {rows.map(p => (
              <span key={p.uid} className={'sc' + (p.uid === user.uid ? ' mine' : '')}><b className="val">{fmt(i.userScores[p.uid].average)}</b><span className="who">{p.displayName}</span></span>
            ))}
          </div>
        </div>
      </a>
      <button className="dots" onClick={onMenu} aria-label={`Opciones de ${i.title}`}><MoreIcon /></button>
    </li>
  )
}

const TITLE: Record<SortKey, string> = {
  recent: 'Últimas valoraciones',
  oldest: 'Valoraciones más antiguas',
  'rating-desc': 'Mejor puntuadas por ti',
  'rating-asc': 'Peor puntuadas por ti',
}

// Última lista y posición, para volver de una ficha justo donde estabas.
let lastItems: FeedItem[] | null = null
let lastY = 0

export default function Home() {
  const { user } = useApp()
  const [items, setItems] = useState<FeedItem[] | null>(lastItems)
  const [menu, setMenu] = useState<FeedItem | null>(null)
  const [info, setInfo] = useState<FeedItem | null>(null)
  const [sortOpen, setSortOpen] = useState(false)
  const [type, setType] = useTypeFilter('homeType')
  const [sort, setSort] = useState<SortKey>(() => (localStorage.getItem('sort') as SortKey) || 'recent')
  const pickSort = (k: SortKey) => { setSort(k); localStorage.setItem('sort', k) }
  const loaded = useStatuses(user.uid)
  const statuses = loaded ?? {}
  const ready = !!items && !!loaded

  useEffect(
    () =>
      onSnapshot(query(collection(db, 'media_items'), orderBy('updatedAt', 'desc'), limit(300)), s => {
        lastItems = s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as FeedItem).filter(i => Object.keys(i.userScores || {}).length)
        setItems(lastItems)
      }),
    [],
  )
  useLayoutEffect(() => {
    window.scrollTo(0, lastY)
    const f = () => { lastY = window.scrollY }
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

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
  const watching = items?.filter(i => statuses[i.id] === 'watching') ?? []
  // Con una sola no hace falta carrusel. Mientras carga, se reserva el hueco si la última vez lo había.
  const shelf = ready ? watching.length > 1 : localStorage.getItem('shelf') === '1'
  useEffect(() => { if (ready) localStorage.setItem('shelf', shelf ? '1' : '0') }, [ready, shelf])

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand sm">Evaflix</span>
        <button className="icon-btn" onClick={() => setSortOpen(true)} aria-label="Ordenar"><SortIcon />{sort !== 'recent' && <span className="dot" />}</button>
      </header>
      {shelf && (
        <section className="shelf" aria-label="Viendo ahora">
          <h2>Viendo ahora</h2>
          <ul data-hscroll>
            {!ready && [0, 1, 2, 3, 4].map(n => <li key={n}><div className="poster sk" /></li>)}
            {ready && watching.map(i => <li key={i.id}><a href={`#/${i.mediaType}/${i.tmdbId}`} aria-label={i.title}><Poster path={i.posterPath} title={i.title} eager /></a></li>)}
          </ul>
        </section>
      )}
      <h1 className="page-title">{TITLE[sort]} <TypeSelect value={type} onChange={setType} /></h1>
      {!sorted || !ready ? <SkeletonList final /> : !sorted.length ? (
        <p className="empty">Aún no hay {type === 'tv' ? 'series' : 'películas'} con nota.<br /><a href="#/search">Buscar un título</a></p>
      ) : (
        <ul className="list">
          {sorted.map((i, n) => <FeedRow key={i.id} i={i} eager={n < 6} status={statuses[i.id]} onMenu={() => setMenu(i)} onInfo={() => setInfo(i)} />)}
        </ul>
      )}
      {info && statuses[info.id] && <StateInfo title={info.title} status={statuses[info.id]} onChange={() => { setMenu(info); setInfo(null) }} onClose={() => setInfo(null)} />}
      {menu && <StatusSheet title={menu.title} value={statuses[menu.id]} onClose={() => setMenu(null)} onPick={s => setStatus(user.uid, menu.id, s)} />}
      {sortOpen && <SortSheet value={sort} onPick={pickSort} onClose={() => setSortOpen(false)} />}
    </div>
  )
}
