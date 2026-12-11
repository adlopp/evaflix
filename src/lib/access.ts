import { doc, writeBatch, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import type { Member, Person, PendingEntry } from './types'

export const ensurePending = (p: Person) =>
  setDoc(doc(db, 'pending', p.uid), { displayName: p.displayName, email: p.email || '', status: 'pending', createdAt: serverTimestamp() })

export function approve(e: PendingEntry) {
  const b = writeBatch(db)
  b.set(doc(db, 'approved', e.uid), { displayName: e.displayName, email: e.email, approvedAt: serverTimestamp() })
  b.delete(doc(db, 'pending', e.uid))
  return b.commit()
}

export const reject = (uid: string) => setDoc(doc(db, 'pending', uid), { status: 'rejected' }, { merge: true })

export function revoke(m: Member) {
  const b = writeBatch(db)
  b.delete(doc(db, 'approved', m.uid))
  b.delete(doc(db, 'users', m.uid))
  b.set(doc(db, 'pending', m.uid), { displayName: m.displayName, email: m.email, status: 'rejected', createdAt: serverTimestamp() })
  return b.commit()
}
