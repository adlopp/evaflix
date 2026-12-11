import { useEffect, useState, createContext, useContext } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { auth, db, tmdbConfigured as configured } from './lib/firebase'
import { saveProfile } from './lib/data'
import Login from './components/Login'
import Home from './components/Home'
import Detail from './components/Detail'

import type { MediaType, Person } from './lib/types'

interface AppCtx { user: Person; people: Person[] }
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

  useEffect(() => {
    if (!configured) return
    return onAuthStateChanged(auth, async u => {
      if (!u) return setUser(null)
      let name = u.displayName
      try {
        const s = await getDoc(doc(db, 'users', u.uid))
        if (s.exists()) name = s.data().displayName || name
        else if (name) saveProfile(u.uid, name)
      } catch {}
      setUser({ uid: u.uid, displayName: name || (u.email || '').split('@')[0] })
    })
  }, [])

  useEffect(() => {
    if (!user) return
    return onSnapshot(collection(db, 'users'), s =>
      setUsers(s.docs.map(d => ({ uid: d.id, displayName: d.data().displayName || '?' }))),
    )
  }, [user])

  if (!configured) return <Setup />
  if (user === undefined) return <div className="center-screen"><h1 className="brand">Evaflix</h1></div>
  if (!user) return <Login />

  // Participantes: yo primero, luego el resto.
  const people = [user, ...users.filter(u => u.uid !== user.uid)]
  const m = hash.match(/^#\/(movie|tv)\/(\d+)/)

  return (
    <Ctx.Provider value={{ user, people }}>
      {m ? <Detail key={m[1] + m[2]} type={m[1] as MediaType} id={m[2]} /> : <Home />}
    </Ctx.Provider>
  )
}
