import { initializeApp } from 'firebase/app'
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

// Config web de Firebase (pública por diseño; la seguridad la dan las reglas de Firestore).
const firebaseConfig = {
  apiKey: 'AIzaSyC3zsIvuC0C7nvDmIuwq6gLjP51wFdc8Ng',
  authDomain: 'evaflix-e9392.firebaseapp.com',
  projectId: 'evaflix-e9392',
  storageBucket: 'evaflix-e9392.firebasestorage.app',
  messagingSenderId: '985605076454',
  appId: '1:985605076454:web:5fee25b15d7459eb7f5227',
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
setPersistence(auth, browserLocalPersistence).catch(() => {})
// Caché local persistente: lecturas instantáneas y UI optimista también sin conexión.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

export const tmdbConfigured = Boolean(import.meta.env.VITE_TMDB_API_KEY || import.meta.env.VITE_TMDB_TOKEN)
