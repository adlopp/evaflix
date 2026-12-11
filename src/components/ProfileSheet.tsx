import { useState } from 'react'
import { signOut, updateProfile, updateEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { saveProfile } from '../lib/data'
import { toEmail, fromEmail } from '../lib/account'
import { useApp } from '../App'
import Avatar from './Avatar'
import { applyTheme, getTheme } from '../lib/theme'

function PassField({ value, onChange, placeholder, auto }: { value: string; onChange: (v: string) => void; placeholder: string; auto: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="pass">
      <input className="field" type={show ? 'text' : 'password'} value={value} placeholder={placeholder} autoComplete={auto} onChange={e => onChange(e.target.value)} />
      <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Ver contraseña'}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
          {show && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  )
}

const errMsg = (c: string) =>
  (({
    'auth/invalid-credential': 'La contraseña actual no es correcta.',
    'auth/wrong-password': 'La contraseña actual no es correcta.',
    'auth/email-already-in-use': 'Ese usuario ya existe.',
    'auth/weak-password': 'La nueva contraseña necesita al menos 6 caracteres.',
    'auth/invalid-email': 'Usuario o correo no válido.',
    'auth/operation-not-allowed': 'Firebase no permite cambiar el usuario en este proyecto. Desactiva la "protección de enumeración de correos" en Authentication → Configuración.',
    'auth/requires-recent-login': 'Vuelve a iniciar sesión e inténtalo de nuevo.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
  }) as Record<string, string>)[c] || 'No se pudo guardar. Inténtalo de nuevo.'

export default function ProfileSheet({ onClose }: { onClose: () => void }) {
  const { user, refresh } = useApp()
  const [view, setView] = useState<'menu' | 'edit' | 'logout'>('menu')
  const [name, setName] = useState(user.displayName)
  const [login, setLogin] = useState(fromEmail(user.email))
  const [newPass, setNewPass] = useState('')
  const [curPass, setCurPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [light, setLight] = useState(getTheme() === 'light')
  const toggleTheme = () => { applyTheme(light ? 'dark' : 'light'); setLight(!light) }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const u = auth.currentUser
    if (!u) return
    setErr('')
    const emailChanged = toEmail(login) !== (u.email || '')
    const nameChanged = name.trim() !== user.displayName
    if (!name.trim() || !login.trim()) return setErr('El nombre y el usuario no pueden estar vacíos.')
    if ((emailChanged || newPass) && !curPass) return setErr('Escribe tu contraseña actual para cambiar el usuario o la contraseña.')
    setBusy(true)
    try {
      if (emailChanged || newPass) {
        await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, curPass))
        if (emailChanged) await updateEmail(u, toEmail(login))
        if (newPass) await updatePassword(u, newPass)
      }
      if (nameChanged) {
        await updateProfile(u, { displayName: name.trim() })
        await saveProfile(u.uid, name.trim())
      }
      await refresh()
      onClose()
    } catch (x: any) {
      setErr(errMsg(x.code)); setBusy(false)
    }
  }

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet profile" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="grab" />
        {view === 'menu' && (
          <>
            <div className="profile-head">
              <Avatar name={user.displayName} size={64} />
              <h3 className="sheet-title">{user.displayName}</h3>
              <p className="sheet-sub">{fromEmail(user.email)}</p>
            </div>
            <button className="menu-item" onClick={() => setView('edit')}>Modificar datos<span className="chev">›</span></button>
            <button className="theme-row" onClick={toggleTheme} role="switch" aria-checked={light}>Modo claro<span className={'switch' + (light ? ' on' : '')} /></button>
            <button className="menu-item danger" onClick={() => setView('logout')}>Cerrar sesión</button>
            <button className="btn ghost wide" onClick={onClose}>Cerrar</button>
          </>
        )}
        {view === 'edit' && (
          <form onSubmit={save} className="form">
            <h3 className="sheet-title">Modificar datos</h3>
            <label className="lbl-f">Nombre<input className="field" value={name} onChange={e => setName(e.target.value)} autoComplete="nickname" /></label>
            <label className="lbl-f">Usuario o correo<input className="field" value={login} onChange={e => setLogin(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" /></label>
            <label className="lbl-f">Nueva contraseña<PassField value={newPass} onChange={setNewPass} placeholder="Dejar vacío para no cambiarla" auto="new-password" /></label>
            <label className="lbl-f">Contraseña actual<PassField value={curPass} onChange={setCurPass} placeholder="Necesaria para cambiar usuario o contraseña" auto="current-password" /></label>
            {err && <p className="error">{err}</p>}
            <div className="sheet-actions">
              <button type="button" className="btn ghost" onClick={() => { setView('menu'); setErr('') }}>Atrás</button>
              <button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </form>
        )}
        {view === 'logout' && (
          <div className="profile-head">
            <h3 className="sheet-title">¿Seguro/a que quieres cerrar sesión?</h3>
            <p className="sheet-sub">Tendrás que volver a entrar con tu usuario y contraseña.</p>
            <div className="sheet-actions" style={{ width: '100%', marginTop: 18 }}>
              <button className="btn ghost" onClick={() => setView('menu')}>Cancelar</button>
              <button className="btn primary" style={{ flex: 1 }} onClick={() => signOut(auth)}>Cerrar sesión</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
