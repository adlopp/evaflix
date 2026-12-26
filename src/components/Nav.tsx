import { useApp } from '../App'
import { useUnseen, useWatchlist } from '../lib/extras'
import { LaterIcon, PersonIcon, SearchIcon, StarIcon } from './Icons'

export default function Nav({ hash }: { hash: string }) {
  const { user, isAdmin, requests } = useApp()
  const unseen = useUnseen(useWatchlist(), user.uid)
  const waiting = isAdmin && requests.some(r => r.status === 'pending')
  const here = hash.replace(/^#\/?/, '')
  const tabs = [
    { to: '', label: 'Notas', icon: <StarIcon /> },
    { to: 'pending', label: 'Pendientes', icon: <LaterIcon />, mark: unseen > 0 && <span className="notif" role="img" aria-label="Hay novedades" /> },
    { to: 'search', label: 'Buscar', icon: <SearchIcon /> },
    { to: 'profile', label: 'Perfil', icon: <PersonIcon />, mark: waiting && <span className="dot" role="img" aria-label="Hay solicitudes" /> },
  ]
  return (
    <nav className="nav" aria-label="Principal">
      <div className="nav-in">
        {tabs.map(t => (
          <a key={t.to} href={'#/' + t.to} aria-current={here === t.to ? 'page' : undefined} onClick={() => here === t.to && window.scrollTo({ top: 0 })}>
            <span className="ico">{t.icon}{t.mark}</span>{t.label}
          </a>
        ))}
      </div>
    </nav>
  )
}
