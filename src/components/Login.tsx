import { useState } from 'react'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { auth } from '../lib/firebase'
import { saveProfile } from '../lib/data'

import { toEmail } from '../lib/account'
const errMsg = (c: string) =>
  (({
    'auth/invalid-credential': 'Usuario o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ese usuario ya existe.',
    'auth/weak-password': 'La contraseña necesita al menos 6 caracteres.',
    'auth/invalid-email': 'Usuario no válido.',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
  }) as Record<string, string>)[c] || 'No se pudo completar. Inténtalo de nuevo.'

export default function Login() {
  const [mode, setMode] = useState('in')
  const [name, setName] = useState('')
  const [login, setLogin] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      if (mode === 'in') await signInWithEmailAndPassword(auth, toEmail(login), pass)
      else {
        const dn = name.trim() || login.trim()
        const c = await createUserWithEmailAndPassword(auth, toEmail(login), pass)
        await updateProfile(c.user, { displayName: dn })
        await saveProfile(c.user.uid, dn)
        location.reload()
      }
    } catch (x: any) {
      setErr(errMsg(x.code)); setBusy(false)
    }
  }

  return (
    <form className="center-screen login" onSubmit={submit}>
      <img className="app-icon" src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
      <h1 className="brand center">Evaflix</h1>
      <p className="muted center">Puntuad juntos. Comparad después.</p>
      {mode === 'up' && (
        <input className="field" placeholder="Nombre visible (ej. Eva)" value={name} onChange={e => setName(e.target.value)} autoComplete="nickname" required />
      )}
      <input className="field" placeholder="Usuario o email" value={login} onChange={e => setLogin(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="username" required />
      <input className="field" type="password" placeholder="Contraseña" value={pass} onChange={e => setPass(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required />
      {err && <p className="error">{err}</p>}
      <button className="btn primary" disabled={busy}>{mode === 'in' ? 'Entrar' : 'Crear cuenta'}</button>
      <button type="button" className="btn ghost" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr('') }}>
        {mode === 'in' ? 'Crear una cuenta' : 'Ya tengo cuenta'}
      </button>
    </form>
  )
}
