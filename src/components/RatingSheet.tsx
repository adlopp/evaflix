import { useState } from 'react'
import { fmt } from '../lib/scores'
import { Sheet } from './Sheets'

const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const tick = () => navigator.vibrate?.(8)

interface Props { title: string; subtitle: string; value: number | null; onSave: (v: number) => void; onClear: () => void; onClose: () => void }

// Un toque para el entero y otro, opcional, para el medio punto.
export default function RatingSheet({ title, subtitle, value, onSave, onClear, onClose }: Props) {
  const [v, setV] = useState<number | null>(value)
  const whole = v == null ? null : Math.floor(v)
  const half = v != null && v % 1 !== 0
  return (
    <Sheet onClose={onClose} label={`Puntuar ${title}`}>
      <div className="rate-head">
        <div className="grow">
          <h3 className="sheet-title">{title}</h3>
          <p className="sheet-sub">{subtitle}</p>
        </div>
        <div className={'big-score' + (v == null ? ' none' : '')} aria-live="polite">{fmt(v)}</div>
      </div>
      <div className="pad" role="group" aria-label="Nota del 1 al 10">
        {NUMS.map(n => (
          <button key={n} className={whole === n ? 'on' : ''} aria-pressed={whole === n} onClick={() => { tick(); setV(n) }}>{n}</button>
        ))}
      </div>
      <button className="half" aria-pressed={half} disabled={whole == null || whole === 10} onClick={() => { tick(); setV(half ? whole : whole! + 0.5) }}>
        {half ? 'Quitar medio punto' : 'Añadir medio punto'}
      </button>
      <div className="sheet-actions">
        {value != null && <button className="btn danger" onClick={onClear}>Borrar</button>}
        <button className="btn primary" disabled={v == null} onClick={() => { tick(); onSave(v!) }}>Guardar</button>
      </div>
    </Sheet>
  )
}
