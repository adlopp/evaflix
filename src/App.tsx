import { useEffect, useState, createContext, useContext } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { auth, db, tmdbConfigured as configured } from './lib/firebase'
import { saveProfile } from './lib/data'
import { ADMIN_UID, gateEnabled } from './lib/admin'
import { ensurePending } from './lib/access'
import Login from './components/Login'
import Home from './components/Home'
import Detail from './components/Detail'
import Pending from './components/Pending'
import Search from './components/Search'
import Profile from './components/Profile'
import Nav from './components/Nav'

import type { MediaType, Member, PendingEntry, Person } from './lib/types'

interface AppCtx {
  user: Person
  people: Person[]
  refresh: () => Promise<void>
  isAdmin: boolean
  requests: PendingEntry[]
  members: Member[]
}
const Ctx = createContext<AppCtx>(null as unknown as AppCtx)
export const useApp = () => useContext(Ctx)

type Access = 'checking' | 'approved' | 'pending' | 'rejected'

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

function Waiting({ rejected }: { rejected: boolean }) {
  return (
    <div className="center-screen splash">
      <img className="app-icon" src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
      <h1 className="brand center">Evaflix</h1>
      <p className="muted center">
        {rejected ? 'No se ha aprobado el acceso a esta cuenta.' : 'Solicitud enviada. El administrador tiene que aprobar tu cuenta; esta pantalla se actualizará sola.'}
      </p>
      <button className="btn" onClick={() => signOut(auth)}>Cerrar sesión</button>
    </div>
  )
}

function Setup() {
  return (
    <div className="center-screen">
      <h1 className="brand">Evaflix</h1>
      <p className="muted">Faltan variables de entorno. Copia <b>.env.example</b> a <b>.env</b> y rellena la clave de TMDB.</p>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState<Person | null | undefined>(undefined)
  const [users, setUsers] = useState<Person[]>([])
  const [access, setAccess] = useState<Access>('checking')
  const [requests, setRequests] = useState<PendingEntry[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const hash = useHash()
  const isAdmin = gateEnabled && user?.uid === ADMIN_UID

  async function loadUser(u: User | null) {
    if (!u) return setUser(null)
    let name = u.displayName
    try {
      const s = await getDoc(doc(db, 'users', u.uid))
      if (s.exists()) name = s.data().displayName || name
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

  // Control de acceso: solo cuentas aprobadas por el administrador entran.
  useEffect(() => {
    if (!user) return
    if (!gateEnabled || user.uid === ADMIN_UID) return setAccess('approved')
    setAccess('checking')
    let unsubPending = () => {}
    const unsubApproved = onSnapshot(
      doc(db, 'approved', user.uid),
      s => {
        if (!s.exists() && s.metadata.fromCache) return
        unsubPending(); unsubPending = () => {}
        if (s.exists()) return setAccess('approved')
        unsubPending = onSnapshot(
          doc(db, 'pending', user.uid),
          p => {
            if (!p.exists()) {
              if (p.metadata.fromCache) return
              setAccess('pending')
              ensurePending(user).catch(() => {})
              return
            }
            setAccess(p.data().status === 'rejected' ? 'rejected' : 'pending')
          },
          () => setAccess('pending'),
        )
      },
      () => setAccess('pending'),
    )
    return () => { unsubApproved(); unsubPending() }
  }, [user?.uid])

  // Ficha pública del usuario (nombre) una vez aprobado.
  useEffect(() => {
    if (!user || access !== 'approved') return
    getDoc(doc(db, 'users', user.uid)).then(s => { if (!s.exists()) saveProfile(user.uid, user.displayName).catch(() => {}) }).catch(() => {})
    return onSnapshot(collection(db, 'users'), s =>
      setUsers(s.docs.map(d => ({ uid: d.id, displayName: d.data().displayName || '?' }))),
    )
  }, [user?.uid, access])

  // Solo el administrador ve y gestiona solicitudes y miembros.
  useEffect(() => {
    if (!isAdmin) return
    const a = onSnapshot(collection(db, 'pending'), s =>
      setRequests(s.docs.map(d => ({ uid: d.id, ...(d.data() as Omit<PendingEntry, 'uid'>) }))))
    const b = onSnapshot(collection(db, 'approved'), s =>
      setMembers(s.docs.map(d => ({ uid: d.id, ...(d.data() as Omit<Member, 'uid'>) }))))
    return () => { a(); b() }
  }, [isAdmin])

  if (!configured) return <Setup />
  if (user === undefined || (user && access === 'checking')) return <Splash />
  if (!user) return <Login />
  if (access !== 'approved') return <Waiting rejected={access === 'rejected'} />

  // Participantes: yo primero, luego el resto.
  const people = [user, ...users.filter(u => u.uid !== user.uid)]
  const m = hash.match(/^#\/(movie|tv)\/(\d+)/)

  return (
    <Ctx.Provider value={{ user, people, refresh, isAdmin, requests, members }}>
      {hash === '#/pending' ? <Pending /> : hash === '#/search' ? <Search /> : hash === '#/profile' ? <Profile /> : m ? <Detail key={m[1] + m[2]} type={m[1] as MediaType} id={m[2]} /> : <Home />}
      <Nav hash={hash} />
    </Ctx.Provider>
  )
}
