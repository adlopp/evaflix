import { useEffect, useState, createContext, useContext } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { auth, db, tmdbConfigured as configured } from './lib/firebase'
import { saveProfile } from './lib/data'
import Login from './components/Login'
import Home from './components/Home'
import Detail from './components/Detail'

import type { MediaType, Person } from './lib/types'

interface AppCtx { user: Person; people: Person[]; refresh: () => Promise<void> }
const Ctx = createContext<AppCtx>(null as unknown as AppCtx)
export const useApp = () => useContext(Ctx)

function useHash() {
  const [h, setH] = useState(location.hash)
  useEffect(() => {
    const f = () => setH(location.hash)
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return h
}

function Splash() {
  return (
    <div className="center-screen splash">
      <img className="app-icon" src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
      <h1 className="brand center">Evaflix</h1>
      <div className="spinner" role="status" aria-label="Cargando" />
    </div>
  )
}

function Setup() {
  return (
    <div className="center-screen">
      <h1 className="brand">Evaflix</h1>
      <p className="muted">Faltan variables de entorno. Copia <b>.env.example</b> a <b>.env</b> y rellena Firebase y TMDB.</p>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState<Person | null | undefined>(undefined)
  const [users, setUsers] = useState<Person[]>([])
  const hash = useHash()

  async function loadUser(u: User | null) {
    if (!u) return setUser(null)
    let name = u.displayName
    try {
      const s = await getDoc(doc(db, 'users', u.uid))
      if (s.exists()) name = s.data().displayName || name
      else if (name) saveProfile(u.uid, name)
    } catch {}
    setUser({ uid: u.uid, displayName: name || (u.email || '').split('@')[0], email: u.email })
  }
  const refresh = async () => {
    await auth.currentUser?.reload()
    await loadUser(auth.currentUser)
  }

  useEffect(() => {
    if (!configured) return
    return onAuthStateChanged(auth, loadUser)
  }, [])

  useEffect(() => {
    if (!user) return
    return onSnapshot(collection(db, 'users'), s =>
      setUsers(s.docs.map(d => ({ uid: d.id, displayName: d.data().displayName || '?' }))),
    )
  }, [user])

  if (!configured) return <Setup />
  if (user === undefined) return <Splash />
  if (!user) return <Login />

  // Participantes: yo primero, luego el resto.
  const people = [user, ...users.filter(u => u.uid !== user.uid)]
  const m = hash.match(/^#\/(movie|tv)\/(\d+)/)

  return (
    <Ctx.Provider value={{ user, people, refresh }}>
      {m ? <Detail key={m[1] + m[2]} type={m[1] as MediaType} id={m[2]} /> : <Home />}
    </Ctx.Provider>
  )
}
