import { useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useApp } from '../App'
import { getDetail, getSeason, img } from '../lib/tmdb'
import { saveRating } from '../lib/data'
import { addToWatchlist, removeFromWatchlist, useWatchlist } from '../lib/extras'
import { epKey, fmt, finalAverage, fmtFinal, mediaKey, overallOf, seasonValue } from '../lib/scores'
import RatingSheet from './RatingSheet'
import { ConfirmSheet } from './Sheets'
import { typeLabel } from './Home'
import type { Mode, Detail as DetailT, Episode, MediaType, Person, Rating, Ratings } from '../lib/types'

const goBack = () => (history.length > 1 ? history.back() : (location.hash = ''))

// Fila de notas: la mía es un botón táctil, las demás solo se leen.
function ScoreRow({ people, uid, getValue, onMine, label }: { people: Person[]; uid: string; getValue: (u: string) => number | null; onMine: () => void; label: string }) {
  return (
    <div className="vote-row">
      {people.map(p =>
        p.uid === uid ? (
          <button key={p.uid} className={'vote mine' + (getValue(p.uid) == null ? ' empty' : '')} onClick={onMine} aria-label={label}>
            <span className="who">{p.displayName}</span>
            <b className="num">{getValue(p.uid) == null ? 'Puntuar' : fmt(getValue(p.uid))}</b>
          </button>
        ) : (
          <span key={p.uid} className="vote">
            <span className="who">{p.displayName}</span>
            <b className="num">{fmt(getValue(p.uid))}</b>
          </span>
        ),
      )}
    </div>
  )
}

function Episodes({ tvId, s, people, user, ratings, onVote }: { tvId: number; s: number; people: Person[]; user: Person; ratings: Ratings; onVote: (e: { k: string; s: number; n: number; name: string }) => void }) {
  const [eps, setEps] = useState<Episode[] | null>(null)
  useEffect(() => { getSeason(tvId, s).then(setEps).catch(() => setEps([])) }, [tvId, s])
  if (!eps) return <div className="skel" style={{ height: 120 }} />
  if (!eps.length) return <p className="muted empty">Sin capítulos disponibles.</p>
  return (
    <ul className="eps">
      {eps.map(e => {
        const k = epKey(s, e.n)
        return (
          <li key={e.n} className="ep">
            <div className="ep-head">
              {e.still ? <img className="still" src={img(e.still, 'w300')} alt="" loading="lazy" width="112" height="63" /> : <div className="still ph" />}
              <div className="grow">
                <div className="ep-title"><span className="num dim">{k}</span> {e.name}</div>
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
  const saved = !!watchlist?.some(w => w.id === key)

  useEffect(() => { window.scrollTo(0, 0); getDetail(type, id).then(setD).catch(() => setErr(true)) }, [type, id])
  useEffect(
    () => onSnapshot(collection(db, 'media_items', key, 'ratings'), s => setRatings(Object.fromEntries(s.docs.map(x => [x.id, x.data()])))),
    [key],
  )

  const mine = ratings[user.uid]
  const base: Rating = type === 'tv' ? { mode: 'episodes', seasons: {}, episodes: {} } : {}
  const cur: Rating = useMemo(() => ({ ...base, ...(mine || {}) }), [mine, type])
  const commit = (next: Rating) => saveRating({ user, detail: d!, next }).catch(() => alert('No se pudo guardar. Se reintentará al volver la conexión.'))

  function putMap(field: 'seasons' | 'episodes', k: string | number, v: number | null, mode: Rating['mode']) {
    const m: Record<string, number> = { ...(cur[field] || {}) }
    if (v == null) delete m[k]; else m[k] = v
    const { updatedAt, ...rest } = cur
    commit({ ...rest, [field]: m, mode })
  }
  const saveSheet = (v: number | null) => {
    const t = sheet!
    setSheet(null)
    if (t.kind === 'movie') { const { updatedAt, ...r } = cur; commit(v == null ? { ...r, score: null } : { ...r, score: v }) }
    else if (t.kind === 'season') putMap('seasons', t.s, v, 'seasons')
    else putMap('episodes', t.k, v, 'episodes')
  }
  const setMode = (m: Rating['mode']) => { const { updatedAt, ...r } = cur; commit({ ...r, mode: m }) }

  if (err) return <div className="page"><button className="back" onClick={goBack}>‹ Volver</button><p className="error">No se pudo cargar la ficha.</p></div>
  if (!d) return <div className="page"><button className="back" onClick={goBack}>‹ Volver</button><div className="skel" style={{ height: 220 }} /></div>

  const bySeason = cur.mode === 'seasons'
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
      <div className="hero">
        {d.backdrop && <img className="hero-img" src={img(d.backdrop, 'w780')} alt="" />}
        <div className="hero-shade" />
        <div className="hero-content">
          {d.logo ? <img className="logo" src={img(d.logo, 'w500')} alt={d.title} /> : <h1 className="fallback-title">{d.title}</h1>}
        </div>
      </div>

      <div className="meta line">
        <span className="badge">{typeLabel(type)}</span>
        {d.year && <span className="num">{d.year}</span>}
        {d.runtime && <span className="num">{d.runtime} min</span>}
        {type === 'tv' && d.totalSeasons != null && <span>{d.totalSeasons} {d.totalSeasons === 1 ? 'temporada' : 'temporadas'} · {d.totalEpisodes} cap.</span>}
        {d.tmdbRating && <span className="num">TMDB {fmt(d.tmdbRating)}</span>}
      </div>
      {d.overview && <p className="overview">{d.overview}</p>}

      <h2 className="section">{type === 'tv' ? 'Media global' : 'Nota'}</h2>
      <div className="compare">
        {people.map(p => (
          <div key={p.uid} className="cmp">
            <span className="who">{p.displayName}</span>
            <b className="num big gold">{fmt(avgOf(p.uid))}</b>
          </div>
        ))}
        {people.filter(p => avgOf(p.uid) != null).length > 0 && (
          <div className="cmp final-cell">
            <span className="who">Media final</span>
            <b className="num big gold">{fmtFinal(finalAverage(people.map(p => avgOf(p.uid))))}<span className="star"> ★</span></b>
          </div>
        )}
      </div>

      {type === 'movie' ? (
        <button className="btn primary wide" onClick={() => setSheet({ kind: 'movie' })}>{cur.score != null ? `Tu nota: ${fmt(cur.score)} · Cambiar` : 'Puntuar'}</button>
      ) : (
        <>
          <div className="seg" role="tablist" aria-label="Modo de puntuación">
            {[['episodes', 'Por capítulos'], ['seasons', 'Por temporadas']].map(([m, l]) => (
              <button key={m} role="tab" aria-selected={cur.mode === m} className={cur.mode === m ? 'on' : ''} onClick={() => setMode(m as Mode)}>{l}</button>
            ))}
          </div>
          <p className="hint">{cur.mode === 'seasons' ? 'Tu media global es la media de las temporadas que has puntuado.' : 'Tu media global es la media de los capítulos que has puntuado.'}</p>

          <h2 className="section">Temporadas</h2>
          <ul className="list">
            {seasons.map(s => {
              const isOpen = open === s.n
              return (
                <li key={s.n} className="card season">
                  <button className="season-head" onClick={() => !bySeason && setOpen(isOpen ? null : s.n)} aria-expanded={isOpen} disabled={bySeason}>
                    <div className="grow">
                      <div className="title">{s.n === 0 ? 'Especiales' : `Temporada ${s.n}`}</div>
                      <div className="dim sm">{s.count} cap.</div>
                    </div>
                    <div className="season-scores">
                      {people.map(p => (
                        <span key={p.uid} className="mini"><span className="who">{p.displayName}</span><b className="num gold">{fmt(seasonValue(ratings[p.uid], s.n))}</b></span>
                      ))}
                    </div>
                    {!bySeason && <span className={'chev' + (isOpen ? ' open' : '')}>›</span>}
                  </button>
                  {bySeason && (
                    <div className="season-body">
                      <ScoreRow people={people} uid={user.uid} getValue={u => ratings[u]?.seasons?.[s.n] ?? null} onMine={() => setSheet({ kind: 'season', s: s.n })} label={`Puntuar temporada ${s.n}`} />
                    </div>
                  )}
                  {!bySeason && isOpen && (
                    <div className="season-body">
                      <Episodes tvId={d.id} s={s.n} people={people} user={user} ratings={ratings} onVote={e => setSheet({ kind: 'episode', ...e })} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}

      {confirmDel && <ConfirmSheet title="¿Seguro que quieres quitar la serie de pendientes?" text={d.title} confirm="Quitar" onYes={() => removeFromWatchlist(key)} onClose={() => setConfirmDel(false)} />}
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
