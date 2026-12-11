import { doc, setDoc, writeBatch, serverTimestamp, deleteField } from 'firebase/firestore'
import { db } from './firebase'
import { mediaKey, overallOf } from './scores'

// Guarda la valoración completa de un usuario y actualiza el resumen en media_items (un único batch).
import type { Detail, Person, Rating } from './types'

export function saveRating({ user, detail, next }: { user: Person; detail: Detail; next: Rating }) {
  const key = mediaKey(detail.type, detail.id)
  const { average, mode } = overallOf(detail.type, next)
  const batch = writeBatch(db)
  batch.set(doc(db, 'media_items', key, 'ratings', user.uid), {
    ...next,
    uid: user.uid,
    userName: user.displayName,
    updatedAt: serverTimestamp(),
  })
  batch.set(
    doc(db, 'media_items', key),
    {
      tmdbId: detail.id,
      mediaType: detail.type,
      title: detail.title,
      posterPath: detail.poster || null,
      logoPath: detail.logo || null,
      releaseYear: detail.year,
      totalSeasons: detail.totalSeasons,
      totalEpisodes: detail.totalEpisodes,
      updatedAt: serverTimestamp(),
      userScores: {
        [user.uid]:
          average == null ? deleteField() : { userName: user.displayName, average, mode, updatedAt: serverTimestamp() },
      },
    },
    { merge: true },
  )
  return batch.commit()
}

export function saveProfile(uid: string, displayName: string) {
  return setDoc(doc(db, 'users', uid), { displayName, updatedAt: serverTimestamp() }, { merge: true })
}
