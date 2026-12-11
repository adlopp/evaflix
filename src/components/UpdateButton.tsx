import { useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export default function UpdateButton() {
  const [busy, setBusy] = useState(false)
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return
      // Comprueba nuevas versiones al volver a abrir la app y cada hora.
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {})
      })
    },
  })

  async function refresh() {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      await reg?.update()
      // Nueva versión lista: actívala y recarga.
      if (needRefresh || reg?.waiting) return void (await updateServiceWorker(true))
      // Sin versión nueva: limpia cachés antiguas (conserva imágenes y la precaché vigente) y recarga.
      const keys = await caches.keys()
      await Promise.all(keys.filter(k => !k.includes('precache') && k !== 'tmdb-img').map(k => caches.delete(k)))
    } catch {}
    location.reload()
  }

  return (
    <button className="icon-btn upd" onClick={refresh} disabled={busy} aria-label="Actualizar la app">
      {busy ? '…' : 'Actualizar'}
      {needRefresh && <span className="dot" />}
    </button>
  )
}
