import { useState } from 'react'
import { signOut, updateProfile, updateEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { saveProfile } from '../lib/data'
import { toEmail, fromEmail } from '../lib/account'
import { useApp } from '../App'
import Avatar from './Avatar'
import { Chevron } from './Icons'
import { ConfirmSheet } from './Sheets'
import { applyTheme, getTheme } from '../lib/theme'
import { gateEnabled } from '../lib/admin'
import { approve, reject, revoke } from '../lib/access'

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

export default function Profile() {
  const { user, refresh, isAdmin, requests, members } = useApp()
  const [view, setView] = useState<'menu' | 'edit' | 'logout' | 'admin'>('menu')
  const [name, setName] = useState(user.displayName)
  const [login, setLogin] = useState(fromEmail(user.email))
  const [newPass, setNewPass] = useState('')
  const [curPass, setCurPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const pendingCount = requests.filter(r => r.status === 'pending').length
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
      setNewPass(''); setCurPass(''); setBusy(false)
      setView('menu')
    } catch (x: any) {
      setErr(errMsg(x.code)); setBusy(false)
    }
  }

  return (
    <div className="page">
        {(view === 'menu' || view === 'logout') && (
          <>
            <div className="profile-head">
              <Avatar name={user.displayName} size={64} />
              <div className="grow">
                <h1 className="title">{user.displayName}</h1>
                <p className="muted">{fromEmail(user.email)}</p>
              </div>
            </div>
            <button className="menu-item" onClick={() => setView('edit')}>Modificar datos<Chevron /></button>
            {isAdmin && (
              <button className="menu-item" onClick={() => setView('admin')}>
                Solicitudes y miembros<span className="row-end">{pendingCount > 0 && <span className="count">{pendingCount}</span>}<Chevron /></span>
              </button>
            )}
            <button className="theme-row" onClick={toggleTheme} role="switch" aria-checked={light}>Modo claro<span className={'switch' + (light ? ' on' : '')} /></button>
            <button className="menu-item danger" onClick={() => setView('logout')}>Cerrar sesión</button>
            {!gateEnabled && (
              <p className="setup-id">ID de administrador (cópialo): <b>{user.uid}</b></p>
            )}
          </>
        )}
        {view === 'edit' && (
          <form onSubmit={save} className="form">
            <h1 className="page-title" style={{ paddingTop: 16 }}>Modificar datos</h1>
            <label className="lbl-f">Nombre<input className="field" value={name} onChange={e => setName(e.target.value)} autoComplete="nickname" /></label>
            <label className="lbl-f">Usuario o correo<input className="field" value={login} onChange={e => setLogin(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" /></label>
            <label className="lbl-f">Nueva contraseña<PassField value={newPass} onChange={setNewPass} placeholder="Dejar vacío para no cambiarla" auto="new-password" /></label>
            <label className="lbl-f">Contraseña actual<PassField value={curPass} onChange={setCurPass} placeholder="Necesaria para cambiar usuario o contraseña" auto="current-password" /></label>
            {err && <p className="error">{err}</p>}
            <div className="sheet-actions">
              <button type="button" className="btn" onClick={() => { setView('menu'); setErr('') }}>Atrás</button>
              <button className="btn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
            </div>
          </form>
        )}
        {view === 'admin' && (
          <div className="form">
            <h1 className="page-title" style={{ paddingTop: 16 }}>Solicitudes</h1>
            {requests.length === 0 && <p className="muted">No hay solicitudes.</p>}
            {requests.map(r => (
              <div key={r.uid} className="req">
                <div className="grow"><div className="title">{r.displayName}</div><div className="dim sm">{fromEmail(r.email)}{r.status === 'rejected' ? ' · rechazada' : ''}</div></div>
                {r.status === 'pending' && <button className="mini-btn" onClick={() => reject(r.uid)}>Rechazar</button>}
                <button className="mini-btn on" onClick={() => approve(r)}>Aprobar</button>
              </div>
            ))}
            <h2 className="section">Miembros</h2>
            {members.length === 0 && <p className="muted">Aún no has aprobado a nadie.</p>}
            {members.map(m => (
              <div key={m.uid} className="req">
                <div className="grow"><div className="title">{m.displayName}</div><div className="dim sm">{fromEmail(m.email)}</div></div>
                <button className="mini-btn danger" onClick={() => { if (confirm(`¿Quitar el acceso a ${m.displayName}?`)) revoke(m) }}>Quitar acceso</button>
              </div>
            ))}
            <button className="btn" onClick={() => setView('menu')}>Atrás</button>
          </div>
        )}
        {view === 'logout' && <ConfirmSheet title="¿Cerrar sesión?" text="Tendrás que volver a entrar con tu usuario y contraseña." confirm="Cerrar sesión" onYes={() => signOut(auth)} onClose={() => setView('menu')} />}
    </div>
  )
}
