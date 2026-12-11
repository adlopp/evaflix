import { STATUS_LABEL } from '../lib/extras'
import type { SortKey, WatchStatus } from '../lib/types'

export const SORT_LABEL: Record<SortKey, string> = {
  'rating-desc': 'Calificación: de más a menos',
  'rating-asc': 'Calificación: de menos a más',
  recent: 'Recientes',
  oldest: 'Más antiguas',
}

const Check = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>

function Wrap({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="grab" />
        {children}
        <button className="btn ghost wide" onClick={onClose}>Cerrar</button>
      </div>
    </div>
  )
}

export function SortSheet({ value, onPick, onClose }: { value: SortKey; onPick: (k: SortKey) => void; onClose: () => void }) {
  const opt = (k: SortKey) => (
    <button key={k} className="menu-item" onClick={() => { onPick(k); onClose() }}>
      {SORT_LABEL[k]}{value === k && <span className="gold"><Check /></span>}
    </button>
  )
  return (
    <Wrap onClose={onClose}>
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
      <span className="opt"><span className={'sdot ' + s} />{STATUS_LABEL[s]}</span>{value === s && <span className="gold"><Check /></span>}
    </button>
  )
  return (
    <Wrap onClose={onClose}>
      <p className="sheet-sub">¿Cómo vas con…?</p>
      <h3 className="sheet-title">{title}</h3>
      <p className="group-lbl center">Solo lo ves tú</p>
      {opt('watching')}{opt('waiting')}{opt('done')}
      {value && <button className="menu-item danger" onClick={() => { onPick(null); onClose() }}>Quitar estado</button>}
    </Wrap>
  )
}

export function ConfirmSheet({ title, text, confirm, onYes, onClose }: { title: string; text: string; confirm: string; onYes: () => void; onClose: () => void }) {
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="alertdialog" aria-modal="true">
        <div className="grab" />
        <h3 className="sheet-title">{title}</h3>
        <p className="sheet-sub" style={{ marginTop: 6 }}>{text}</p>
        <div className="sheet-actions" style={{ marginTop: 18 }}>
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary danger-fill" style={{ flex: 1 }} onClick={() => { onYes(); onClose() }}>{confirm}</button>
        </div>
      </div>
    </div>
  )
}

const STATE_TEXT: Record<WatchStatus, string> = {
  watching: 'La estás viendo ahora.',
  waiting: 'Esperando a que salga más contenido.',
  done: 'Ya la has visto entera.',
}

export function StateInfo({ title, status, onChange, onClose }: { title: string; status: WatchStatus; onChange: () => void; onClose: () => void }) {
  return (
    <div className="sheet-wrap center-pop" onClick={onClose}>
      <div className="popup" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <p className="sheet-sub">{title}</p>
        <div className="pop-state"><span className={'sdot ' + status} /><b>{STATUS_LABEL[status]}</b></div>
        <p className="sheet-sub">{STATE_TEXT[status]} Solo lo ves tú.</p>
        <div className="sheet-actions" style={{ marginTop: 16 }}>
          <button className="btn ghost" onClick={onChange}>Cambiar</button>
          <button className="btn primary" style={{ flex: 1 }} onClick={onClose}>Vale</button>
        </div>
      </div>
    </div>
  )
}
