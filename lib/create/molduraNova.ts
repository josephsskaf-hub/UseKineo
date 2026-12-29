// Only these three route families include descendants. All other entries are
// exact customer pages, so internal tools under /ads keep their own layout.
export const MOLDURA_TOPO_ROTAS: readonly string[] = ['/library', '/account', '/studio']
export const CLIENT_PAGES_2912 = [
  '/referral', '/affiliate', '/my-videos', '/history', '/kids-cartoon',
  '/audio', '/animate', '/avatar', '/video', '/thumbnail-generator',
  '/templates', '/viral-now', '/channel', '/spaces', '/autopilot', '/v2',
  '/ads/v2', '/ads/new', '/ads/team', '/ads/team/join',
] as const
const pages = new Set<string>(CLIENT_PAGES_2912)
const within = (path: string, root: string) => path === root || path.startsWith(root + '/')

export function abaDaMoldura(pathname: string): 'film' | 'cartoon' | 'ads' | null {
  if (within(pathname, '/studio') || ['/video', '/avatar', '/v2'].includes(pathname)) return 'film'
  if (pathname === '/kids-cartoon') return 'cartoon'
  if (pages.has(pathname) && pathname.startsWith('/ads/')) return 'ads'
  return null
}

export function superficieDaMoldura(pathname: string): string {
  if (within(pathname, '/studio')) return 'studio_top'
  if (within(pathname, '/library') || pathname === '/history' || pathname === '/my-videos') return 'library_top'
  if (within(pathname, '/account') || pathname === '/referral') return 'account_top'
  return pages.has(pathname) ? pathname.slice(1).replace(/[^a-z0-9]/g, '_') + '_top' : 'dashboard_top'
}

export function usaMolduraNova(pathname: string): boolean {
  return pages.has(pathname) || MOLDURA_TOPO_ROTAS.some(r => within(pathname, r))
}
