import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from './firebase'
import { mediaKey } from './scores'
import type { Detail, Person, WatchItem, WatchStatus } from './types'

// Pendientes: lista compartida por todos.
export function useWatchlist() {
  const [items, setItems] = useState<WatchItem[] | null>(null)
  useEffect(
    () =>
      onSnapshot(collection(db, 'watchlist'), s =>
        setItems(
          s.docs
            .map(d => ({ id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as object) }) as WatchItem & { addedAt?: { toMillis(): number } })
            .sort((a, b) => (b.addedAt?.toMillis() ?? 0) - (a.addedAt?.toMillis() ?? 0)),
        ),
      ),
    [],
  )
  return items
}

export const addToWatchlist = (d: Detail, user: Person) =>
  setDoc(doc(db, 'watchlist', mediaKey(d.type, d.id)), {
    tmdbId: d.id, mediaType: d.type, title: d.title, posterPath: d.poster, releaseYear: d.year,
    addedBy: user.uid, addedByName: user.displayName, addedAt: serverTimestamp(),
  })
export const removeFromWatchlist = (key: string) => deleteDoc(doc(db, 'watchlist', key))

// Estado de seguimiento: privado, solo lo ve quien lo marca.
let lastStatuses: { uid: string; map: Record<string, WatchStatus> } | null = null
export function useStatuses(uid: string) {
  // null mientras carga; se recuerda para no dar saltos al volver a la lista.
  const [map, setMap] = useState<Record<string, WatchStatus> | null>(lastStatuses?.uid === uid ? lastStatuses.map : null)
  useEffect(
    () =>
      onSnapshot(
        collection(db, 'users', uid, 'status'),
        s => {
          const m = Object.fromEntries(s.docs.map(d => [d.id, d.data().status as WatchStatus]))
          lastStatuses = { uid, map: m }
          setMap(m)
        },
        () => setMap({}),
      ),
    [uid],
  )
  return map
}
export const setStatus = (uid: string, key: string, status: WatchStatus | null) =>
  status ? setDoc(doc(db, 'users', uid, 'status', key), { status, updatedAt: serverTimestamp() }) : deleteDoc(doc(db, 'users', uid, 'status', key))

export const STATUS_LABEL: Record<WatchStatus, string> = { watching: 'Viendo', waiting: 'Esperando más contenido', done: 'Visto' }

// Aviso de novedades en Pendientes: puntito rojo con lo apuntado por otros que aún no has visto.
const SEEN_KEY = 'pendingSeen'
const readSeen = () => new Set<string>(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'))
export const unseenOf = (items: WatchItem[]) => {
  const seen = readSeen()
  return items.filter(i => !seen.has(i.id))
}
export function markSeen(items: WatchItem[]) {
  localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), ...items.map(i => i.id)])]))
  dispatchEvent(new Event('pending-seen'))
}
export function useUnseen(items: WatchItem[] | null, uid: string) {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick(n => n + 1)
    addEventListener('pending-seen', f)
    return () => removeEventListener('pending-seen', f)
  }, [])
  return items ? unseenOf(items).length : 0
}
