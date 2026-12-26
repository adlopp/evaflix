import { img } from '../lib/tmdb'

export const typeLabel = (t: string) => (t === 'tv' ? 'Serie' : 'Película')

export function Poster({ path, title, eager }: { path?: string | null; title?: string; eager?: boolean }) {
  return path
    ? <img className="poster" src={img(path, 'w185')} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" width="185" height="278" draggable={false} />
    : <div className="poster ph" aria-hidden="true">{title?.[0]}</div>
}

export function SkeletonList({ n = 5, final }: { n?: number; final?: boolean }) {
  return (
    <div className="list" role="status" aria-label="Cargando">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="item">
          <div className="item-link">
            <div className="poster-col"><div className="poster sk" />{final && <div className="sk" style={{ width: 34, height: 15, margin: '6px auto 0' }} />}</div>
            <div className="grow">
              <div className="sk sk-line" style={{ width: '62%', height: 18, marginTop: 2 }} />
              <div className="sk sk-line" style={{ width: '28%' }} />
              <div className="sk sk-line" style={{ width: '40%', height: 22 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
