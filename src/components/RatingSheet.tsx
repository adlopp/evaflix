import { useEffect, useState } from 'react'
import { MIN, MAX, STEP, fmt } from '../lib/scores'

const QUICK = [5, 6, 7, 8, 9, 10]
const clamp = (v: number) => Math.min(MAX, Math.max(MIN, Math.round(v / STEP) * STEP))

interface Props { title: string; subtitle: string; value: number | null; onSave: (v: number) => void; onClear: () => void; onClose: () => void }

export default function RatingSheet({ title, subtitle, value, onSave, onClear, onClose }: Props) {
  const [v, setV] = useState(value ?? 7)
  useEffect(() => {
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = o }
  }, [])

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="grab" />
        <p className="sheet-sub">{subtitle}</p>
        <h3 className="sheet-title">{title}</h3>
        <div className="big-score num">{fmt(v)}</div>
        <div className="stepper">
          <button className="step-btn" onClick={() => setV(clamp(v - STEP))} aria-label="Bajar 0.5">−0.5</button>
          <input
            type="range" min={MIN} max={MAX} step={STEP} value={v}
            onChange={e => setV(Number(e.target.value))}
            className="slider" aria-label="Nota"
          />
          <button className="step-btn" onClick={() => setV(clamp(v + STEP))} aria-label="Subir 0.5">+0.5</button>
        </div>
        <div className="quick">
          {QUICK.map(q => (
            <button key={q} className={'chip num' + (v === q ? ' on' : '')} onClick={() => setV(q)}>{q}</button>
          ))}
        </div>
        <div className="sheet-actions">
          {value != null && <button className="btn ghost danger" onClick={onClear}>Borrar</button>}
          <button className="btn primary" onClick={() => onSave(v)}>Guardar</button>
        </div>
      </div>
    </div>
  )
}
