import { useEffect, useMemo, useState } from 'react'
import { collection, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useApp } from '../App'
import { getDetail, getSeason, img } from '../lib/tmdb'
import { saveRating } from '../lib/data'
import { addToWatchlist, removeFromWatchlist, useWatchlist } from '../lib/extras'
import { epKey, epScores, fmt, finalAverage, fmtFinal, mediaKey, overallOf, seasonValue } from '../lib/scores'
import RatingSheet from './RatingSheet'
import { ConfirmSheet } from './Sheets'
import { typeLabel } from './Media'
import { Chevron, LockIcon } from './Icons'
import type { Mode, Detail as DetailT, Episode, MediaType, Person, Rating, Ratings } from '../lib/types'

const goBack = () => (history.length > 1 ? history.back() : (location.hash = ''))

// Fila de notas: la mía es un botón táctil, las demás solo se leen.
function ScoreRow({ people, uid, getValue, onMine, label }: { people: Person[]; uid: string; getValue: (u: string) => number | null; onMine: () => void; label: string }) {
  return (
    <div className="vote-row">
      {people.map(p =>
        p.uid === uid ? (
          <button key={p.uid} className="vote mine" onClick={onMine} aria-label={label}>
            <span className="who">{p.displayName}</span>
            {getValue(p.uid) == null ? <span className="cta">Puntuar</span> : <b className="val">{fmt(getValue(p.uid))}</b>}
          </button>
        ) : (
          <span key={p.uid} className="vote">
            <span className="who">{p.displayName}</span>
            <b className="val">{fmt(getValue(p.uid))}</b>
          </span>
        ),
      )}
    </div>
  )
}

function Episodes({ tvId, s, people, user, ratings, onVote }: { tvId: number; s: number; people: Person[]; user: Person; ratings: Ratings; onVote: (e: { k: string; s: number; n: number; name: string }) => void }) {
  const [eps, setEps] = useState<Episode[] | null>(null)
  useEffect(() => { getSeason(tvId, s).then(setEps).catch(() => setEps([])) }, [tvId, s])
  if (!eps) return <div role="status" aria-label="Cargando">{[0, 1, 2].map(i => <div key={i} className="ep ep-head"><div className="still sk" /><div className="grow"><div className="sk sk-line" style={{ width: '70%' }} /><div className="sk sk-line" style={{ width: '30%' }} /></div></div>)}</div>
  if (!eps.length) return <p className="hint">Sin capítulos disponibles.</p>
  return (
    <ul className="eps">
      {eps.map(e => {
        const k = epKey(s, e.n)
        return (
          <li key={e.n} className="ep">
            <div className="ep-head">
              {e.still ? <img className="still" src={img(e.still, 'w300')} alt="" loading="lazy" decoding="async" width="300" height="169" /> : <div className="still" />}
              <div className="grow">
                <div className="ep-title"><span className="num dim">{e.n}</span> {e.name}</div>
                {e.runtime && <div className="dim sm num">{e.runtime} min</div>}
              </div>
            </div>
            {e.overview && <p className="ep-over">{e.overview}</p>}
            <ScoreRow people={people} uid={user.uid} getValue={u => ratings[u]?.episodes?.[k] ?? null} onMine={() => onVote({ k, s, n: e.n, name: e.name })} label={`Puntuar ${k}`} />
          </li>
        )
      })}
    </ul>
  )
}

type Sheet = { kind: 'movie' } | { kind: 'season'; s: number } | { kind: 'episode'; k: string; s: number; n: number; name: string }

export default function Detail({ type, id }: { type: MediaType; id: string }) {
  const { user, people } = useApp()
  const [d, setD] = useState<DetailT | null>(null)
  const [err, setErr] = useState(false)
  const [ratings, setRatings] = useState<Ratings>({})
  const [open, setOpen] = useState<number | null>(null)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const key = mediaKey(type, id)
  const watchlist = useWatchlist()
  const [confirmDel, setConfirmDel] = useState(false)
  const [view, setView] = useState<Mode | null>(null)
  const [full, setFull] = useState(false)
  const saved = !!watchlist?.some(w => w.id === key)
  const [replace, setReplace] = useState<{ title: string; text: string; then: Sheet } | null>(null)

  // Pone al día el resumen de la portada si se calculó con la regla anterior (no cambia el orden de recientes).
  useEffect(() => {
    if (type !== 'tv') return
    const ref = doc(db, 'media_items', key)
    Promise.all([getDoc(ref), getDoc(doc(db, 'media_items', key, 'ratings', user.uid))])
      .then(([m, r]) => {
        const old = m.data()?.userScores?.[user.uid]
        const now = overallOf('tv', r.data())
        if (old && now.average != null && old.average !== now.average)
          return setDoc(ref, { userScores: { [user.uid]: { average: now.average, mode: now.mode } } }, { merge: true })
      })
      .catch(() => {})
  }, [key, user.uid])

  useEffect(() => { window.scrollTo(0, 0); getDetail(type, id).then(setD).catch(() => setErr(true)) }, [type, id])
  useEffect(
    () => onSnapshot(collection(db, 'media_items', key, 'ratings'), s => setRatings(Object.fromEntries(s.docs.map(x => [x.id, x.data()])))),
    [key],
  )

  const mine = ratings[user.uid]
  const base: Rating = type === 'tv' ? { mode: 'episodes', seasons: {}, episodes: {} } : {}
  const cur: Rating = useMemo(() => ({ ...base, ...(mine || {}) }), [mine, type])
  const commit = (next: Rating) => saveRating({ user, detail: d!, next }).catch(() => alert('No se pudo guardar. Se reintentará al volver la conexión.'))

  // Una temporada solo tiene un tipo de nota: al guardar uno se borra el otro.
  function putScore(s: number, ep: string | null, v: number | null) {
    const seasons: Record<string, number> = { ...(cur.seasons || {}) }
    const episodes: Record<string, number> = { ...(cur.episodes || {}) }
    const target = ep ? episodes : seasons
    const k = ep ?? String(s)
    if (v == null) delete target[k]
    else {
      target[k] = v
      if (ep) delete seasons[s]
      else Object.keys(episodes).filter(e => e.startsWith(`${s}x`)).forEach(e => delete episodes[e])
    }
    const { updatedAt, ...rest } = cur
    commit({ ...rest, seasons, episodes, mode: ep ? 'episodes' : 'seasons' })
  }
  function voteSeason(s: number) {
    const n = epScores(cur, s).length
    const next: Sheet = { kind: 'season', s }
    if (!n) return setSheet(next)
    setReplace({
      title: 'Se borrarán las notas de los capítulos',
      text: `Has puntuado ${n} ${n === 1 ? 'capítulo' : 'capítulos'} de la temporada ${s}. Si pones una nota a la temporada entera, al guardarla se perderán esas notas.`,
      then: next,
    })
  }
  function voteEpisode(e: { k: string; s: number; n: number; name: string }) {
    const next: Sheet = { kind: 'episode', ...e }
    if (cur.seasons?.[e.s] == null || epScores(cur, e.s).length) return setSheet(next)
    setReplace({
      title: 'Se borrará la nota de la temporada',
      text: `Has puntuado la temporada ${e.s} entera. Si puntúas capítulos, al guardar se perderá esa nota y la temporada tendrá la media de los capítulos.`,
      then: next,
    })
  }
  const saveSheet = (v: number | null) => {
    const t = sheet!
    setSheet(null)
    if (t.kind === 'movie') { const { updatedAt, ...r } = cur; commit(v == null ? { ...r, score: null } : { ...r, score: v }) }
    else if (t.kind === 'season') putScore(t.s, null, v)
    else putScore(t.s, t.k, v)
  }

  if (err) return <div className="page detail"><button className="back" onClick={goBack}>‹ Volver</button><p className="error">No se pudo cargar la ficha.</p></div>
  if (!d) return <div className="page detail"><button className="back" onClick={goBack}>‹ Volver</button><div className="hero sk" /><div className="sk sk-line" style={{ width: '50%' }} /><div className="sk sk-line" style={{ height: 64 }} /></div>

  // Cambiar de pestaña solo cambia lo que ves; no guarda nada.
  const mode = view ?? cur.mode
  const bySeason = mode === 'seasons'
  const seasons = [...d.seasons.filter(s => s.n > 0), ...d.seasons.filter(s => s.n === 0)]
  const avgOf = (u: string) => overallOf(type, ratings[u]).average
  const sheetCfg = !sheet ? null : sheet.kind === 'movie'
    ? { title: d.title, subtitle: 'Tu nota', value: cur.score ?? null }
    : sheet.kind === 'season'
      ? { title: `Temporada ${sheet.s}`, subtitle: d.title, value: cur.seasons?.[sheet.s] ?? null }
      : { title: `${sheet.k} ${sheet.name || ''}`, subtitle: d.title, value: cur.episodes?.[sheet.k] ?? null }

  return (
    <div className="page detail">
      <div className="detail-top">
        <button className="back" onClick={goBack}>‹ Volver</button>
        <button className={'later' + (saved ? ' on' : '')} onClick={() => (saved ? setConfirmDel(true) : addToWatchlist(d, user))}>
          {saved ? 'En pendientes' : 'Ver en otro momento'}
        </button>
      </div>
      {d.backdrop ? (
        <div className="hero">
          <img className="hero-img" src={img(d.backdrop, 'w780')} alt="" decoding="async" />
          <div className="hero-shade" />
          <div className="hero-content">
            {d.logo ? <h1><img className="logo" src={img(d.logo, 'w500')} alt={d.title} /></h1> : <h1 className="fallback-title">{d.title}</h1>}
          </div>
        </div>
      ) : <h1 className="fallback-title no-hero">{d.title}</h1>}

      <p className="facts num">
        {[
          typeLabel(type), d.year, d.runtime && `${d.runtime} min`,
          type === 'tv' && d.totalSeasons != null && `${d.totalSeasons} ${d.totalSeasons === 1 ? 'temporada' : 'temporadas'}, ${d.totalEpisodes} cap.`,
          d.tmdbRating && `TMDB ${fmt(d.tmdbRating)}`,
        ].filter(Boolean).join(' · ')}
        {d.credits.length > 0 && <><br />{type === 'tv' ? 'Creada por' : 'Dirigida por'} <b>{d.credits.join(', ')}</b></>}
      </p>

      <div className="compare" role="group" aria-label={type === 'tv' ? 'Media global' : 'Nota'}>
        {people.map(p => (
          <div key={p.uid} className={'cmp' + (p.uid === user.uid ? ' mine' : '')}>
            <b className="val">{fmt(avgOf(p.uid))}</b>
            <span className="who">{p.displayName}</span>
          </div>
        ))}
        {people.some(p => avgOf(p.uid) != null) && (
          <div className="cmp">
            <b className="val">{fmtFinal(finalAverage(people.map(p => avgOf(p.uid))))}<span className="star">★</span></b>
            <span className="who">Media final</span>
          </div>
        )}
      </div>
      {type === 'movie' && <button className={'btn wide' + (cur.score == null ? ' primary' : '')} onClick={() => setSheet({ kind: 'movie' })}>{cur.score == null ? 'Puntuar' : 'Cambiar tu nota'}</button>}

      {d.overview && <p className={'overview' + (full ? '' : ' clamp')}>{d.overview}</p>}
      {d.overview.length > 150 && <button className="more" aria-expanded={full} onClick={() => setFull(!full)}>{full ? 'Leer menos' : 'Leer más'}</button>}

      {type === 'tv' && (
        <>
          <h2 className="section">Temporadas</h2>
          <div className="tabs" role="tablist" aria-label="Modo de puntuación">
            {([['episodes', 'Por capítulos'], ['seasons', 'Por temporadas']] as [Mode, string][]).map(([m, l]) => (
              <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => setView(m)}>{l}</button>
            ))}
          </div>
          <p className="hint">Cada temporada se puntúa entera o por capítulos, no de las dos formas.</p>
          <ul className="list">
            {seasons.map(s => {
              const isOpen = !bySeason && open === s.n
              const locked = bySeason && epScores(cur, s.n).length > 0
              return (
                <li key={s.n} className="season">
                  <button className="season-head" onClick={() => (bySeason ? voteSeason(s.n) : setOpen(isOpen ? null : s.n))} aria-expanded={bySeason ? undefined : isOpen}>
                    <div className="grow">
                      <div className="title">{s.n === 0 ? 'Especiales' : `Temporada ${s.n}`}</div>
                      <div className="dim sm">{locked ? <span className="lock"><LockIcon />Por capítulos</span> : `${s.count} cap.`}</div>
                    </div>
                    <div className="season-scores">
                      {people.map(p => {
                        const v = seasonValue(ratings[p.uid], s.n)
                        const me = p.uid === user.uid
                        return (
                          <span key={p.uid} className={'sc' + (me ? ' mine' : '')}>
                            {me && bySeason && v == null ? <span className="cta">Puntuar</span> : <b className="val">{fmt(v)}</b>}
                            <span className="who">{p.displayName}</span>
                          </span>
                        )
                      })}
                    </div>
                    {!bySeason && <Chevron open={isOpen} />}
                  </button>
                  {isOpen && (
                    <div className="season-body">
                      <Episodes tvId={d.id} s={s.n} people={people} user={user} ratings={ratings} onVote={voteEpisode} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      {confirmDel && <ConfirmSheet title="¿Quitar de pendientes?" text={d.title} confirm="Quitar" onYes={() => removeFromWatchlist(key)} onClose={() => setConfirmDel(false)} />}
      {replace && <ConfirmSheet title={replace.title} text={replace.text} confirm="Continuar" onYes={() => setSheet(replace.then)} onClose={() => setReplace(null)} />}
      {sheet && sheetCfg && (
        <RatingSheet
          {...sheetCfg}
          onClose={() => setSheet(null)}
          onSave={saveSheet}
          onClear={() => {
            if (sheet.kind === 'movie') { setSheet(null); const { updatedAt, ...r } = cur; commit({ ...r, score: null }) } else saveSheet(null)
          }}
        />
      )}
    </div>
  )
}
