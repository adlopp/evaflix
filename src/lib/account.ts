const DOMAIN = '@evaflix.app'
export const toEmail = (u: string) => (u.includes('@') ? u.trim() : `${u.trim().toLowerCase().replace(/\s+/g, '')}${DOMAIN}`)
export const fromEmail = (e: string | null | undefined) => (e && e.endsWith(DOMAIN) ? e.slice(0, -DOMAIN.length) : e || '')
