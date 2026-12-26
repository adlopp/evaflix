import { useEffect, useRef } from 'react'
import { STATUS_LABEL } from '../lib/extras'
import { CheckIcon } from './Icons'
import type { SortKey, WatchStatus } from '../lib/types'

export const SORT_LABEL: Record<SortKey, string> = {
  'rating-desc': 'Calificación: de más a menos',
  'rating-asc': 'Calificación: de menos a más',
  recent: 'Recientes',
  oldest: 'Más antiguas',
}

const Check = () => <span className="check"><CheckIcon /></span>

// Panel inferior común: bloquea el fondo, recibe el foco y se cierra con Escape o tocando fuera.
export function Sheet({ onClose, children, label, center }: { onClose: () => void; children: React.ReactNode; label?: string; center?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    addEventListener('keydown', key)
    return () => { document.body.style.overflow = o; removeEventListener('keydown', key); prev?.focus?.({ preventScroll: true }) }
  }, [])
  return (
    <div className={'sheet-wrap' + (center ? ' center-pop' : '')} onClick={onClose}>
      <div ref={ref} tabIndex={-1} className={center ? 'popup' : 'sheet'} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={label}>
        {!center && <div className="grab" />}
        {children}
      </div>
    </div>
  )
}

function Wrap({ onClose, children, label }: { onClose: () => void; children: React.ReactNode; label: string }) {
  return <Sheet onClose={onClose} label={label}>{children}<button className="sheet-close" onClick={onClose}>Cerrar</button></Sheet>
}

export function SortSheet({ value, onPick, onClose }: { value: SortKey; onPick: (k: SortKey) => void; onClose: () => void }) {
  const opt = (k: SortKey) => (
    <button key={k} className="menu-item" onClick={() => { onPick(k); onClose() }}>
      {SORT_LABEL[k]}{value === k && <Check />}
    </button>
  )
  return (
    <Wrap onClose={onClose} label="Ordenar">
      <h3 className="sheet-title">Ordenar</h3>
      <p className="group-lbl">Por calificación (tu nota)</p>
      {opt('rating-desc')}{opt('rating-asc')}
      <p className="group-lbl">Por fecha</p>
      {opt('recent')}{opt('oldest')}
    </Wrap>
  )
}

export function StatusSheet({ title, value, onPick, onClose }: { title: string; value?: WatchStatus; onPick: (s: WatchStatus | null) => void; onClose: () => void }) {
  const opt = (s: WatchStatus) => (
    <button key={s} className="menu-item" onClick={() => { onPick(value === s ? null : s); onClose() }}>
      <span className="opt"><span className={'sdot ' + s} />{STATUS_LABEL[s]}</span>{value === s && <Check />}
    </button>
  )
  return (
    <Wrap onClose={onClose} label={`Estado de ${title}`}>
      <p className="sheet-sub">¿Cómo vas con…?</p>
      <h3 className="sheet-title">{title}</h3>
      <p className="group-lbl">Solo lo ves tú</p>
      {opt('watching')}{opt('waiting')}{opt('done')}
      {value && <button className="menu-item danger" onClick={() => { onPick(null); onClose() }}>Quitar estado</button>}
    </Wrap>
  )
}

export function ConfirmSheet({ title, text, confirm, onYes, onClose }: { title: string; text: string; confirm: string; onYes: () => void; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={title}>
      <h3 className="sheet-title">{title}</h3>
      <p className="sheet-sub" style={{ marginTop: 6 }}>{text}</p>
      <div className="sheet-actions">
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary danger-fill" onClick={() => { onYes(); onClose() }}>{confirm}</button>
      </div>
    </Sheet>
  )
}

const STATE_TEXT: Record<WatchStatus, string> = {
  watching: 'La estás viendo ahora.',
  waiting: 'Esperando a que salga más contenido.',
  done: 'Ya la has visto entera.',
}

export function StateInfo({ title, status, onChange, onClose }: { title: string; status: WatchStatus; onChange: () => void; onClose: () => void }) {
  return (
    <Sheet onClose={onClose} label={title} center>
      <p className="sheet-sub">{title}</p>
      <div className="pop-state"><span className={'sdot ' + status} /><b>{STATUS_LABEL[status]}</b></div>
      <p className="sheet-sub">{STATE_TEXT[status]} Solo lo ves tú.</p>
      <div className="sheet-actions">
        <button className="btn" onClick={onChange}>Cambiar</button>
        <button className="btn primary" onClick={onClose}>Vale</button>
      </div>
    </Sheet>
  )
}
