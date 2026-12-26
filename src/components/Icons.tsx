const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const StarIcon = () => <svg {...base}><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" /></svg>
export const LaterIcon = () => <svg {...base}><path d="M6.5 3.5h11a1 1 0 0 1 1 1v16L12 16l-6.5 4.5v-16a1 1 0 0 1 1-1z" /></svg>
export const SearchIcon = ({ size = 24 }: { size?: number }) => <svg {...base} width={size} height={size}><circle cx="11" cy="11" r="6.8" /><path d="M20.5 20.5L16 16" /></svg>
export const PersonIcon = () => <svg {...base}><circle cx="12" cy="8" r="4" /><path d="M4 20.5c.8-4 4-6 8-6s7.2 2 8 6" /></svg>
export const SortIcon = () => <svg {...base} width={22} height={22}><path d="M8 20V5M8 5L4.5 8.5M8 5l3.5 3.5" /><path d="M16 4v15M16 19l-3.5-3.5M16 19l3.5-3.5" /></svg>
export const MoreIcon = () => <svg {...base} width={20} height={20} fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="19" r="1.7" /></svg>
export const CloseIcon = () => <svg {...base} width={20} height={20}><path d="M6 6l12 12M18 6L6 18" /></svg>
export const CheckIcon = () => <svg {...base} width={20} height={20} strokeWidth={2.2}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
export const LockIcon = () => <svg {...base} width={14} height={14} strokeWidth={2}><rect x="5" y="11" width="14" height="9.5" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
export const Chevron = ({ open }: { open?: boolean }) => <svg {...base} className={'chev' + (open ? ' open' : '')} width={18} height={18} strokeWidth={2}><path d="M9 5l7 7-7 7" /></svg>
