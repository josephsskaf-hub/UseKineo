import { NOMES_DE_PRODUTO } from './nomesDeProduto'
import { linkVisivel } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011
/** One navigation model; legacy history URLs remain valid project detail links. */
// KINEO-NAV-4-ITENS-2026-09-25 — decisao do fundador (24/09): o app mostra 4 portas
// (Studio, Biblioteca, Anuncios, Precos) e o resto vai para "More". 14 dias: video
// 172 pessoas, Animate 11, Viral Now/roteiros 10, Imagem 4, Audio 0; os 9 pagantes
// de 45 dias so usaram video. Home saiu: o logo ja leva a /.
// KINEO-DUAS-PORTAS-2026-10-13 — fundador 13/10 ("tudo sim", ação B): 2 PORTAS no topo da lateral e do celular — "Make a
// film" (o Studio, filme narrado: 11 dos 12 pagantes) e "Product ads" (o Studio Ads, plano Business) — + Library e
// Pricing. Imagem, Clipes e Espaços descem para MORE_TOOLS_NAV (grupo "More tools", sempre à vista na lateral e 1º item
// do "More" no celular): nenhuma rota saiu, tudo segue a ≤ 2 cliques.
export const WORKSPACE_NAV = [
  { href: '/studio', label: NOMES_DE_PRODUTO.film.curto, icon: 'generate' },
  { href: '/ads/new', label: 'Product ads', icon: 'ads' },
  // KINEO-GALERIA-HOME-2710 — fundador 27/10: "Made with Kineo" (galeria de clipes, imagens e filmes) logo depois das 2 portas,
  // par do topo do site. No celular abre o "More" logo depois do 🔥 Trending (a barra segue com as 5 vagas de sempre).
  { href: '/made-with-kineo', label: 'Made with Kineo', icon: 'made' }, // KINEO-GALERIA-HOME-2710
  { href: '/library', label: 'Library', icon: 'videos' },
  // KINEO-TRENDING-2026-10-13 — fundador 13/10: a página "🔥 Trending now" (vídeos reais feitos na Kineo + "Make mine") entra logo
  // antes de Pricing, sem tirar nada. Par: topo do site (app/KineoLanding.tsx), /examples, Sidebar e o "More" do MobileNav.
  // KINEO-JUNTA-TRENDING-3110 — fundador 30/10 ("juntar sim"): o Trending virou o topo do Made with Kineo; /trending redireciona.
  { href: '/pricing', label: 'Pricing', icon: 'pricing' },
] as const
/** KINEO-DUAS-PORTAS-2026-10-13 — o que saiu do topo, na ordem: Imagem primeiro (fundador: "pode deixar Imagem no topo, os
 *  outros sites têm" — aqui ela abre o grupo), depois Clipes e Espaços. Par: Sidebar.tsx (grupo) e MobileNav.tsx ("More"). */
export const MORE_TOOLS_NAV = [
  // KINEO-MENU-4-VIDEO-IMAGEM-2026-09-25 — Imagem (fundador 25/09); espelha na lateral e no mobile.
  { href: '/create/image', label: 'Images', icon: 'images' },
  // KINEO-CLIPES-2026-09-29 — Clipes (5–15 s, uma cena, sem narração) ao lado de Imagem; par no MobileNav e no mega-menu.
  { href: '/clips', label: 'Clips', icon: 'clips' },
  // KINEO-ESPACOS-LANCAMENTO-2026-09-30 — Espaços (espaço vazio → pronto, vídeo antes → depois); par no MobileNav e no mega-menu.
  { href: '/spaces', label: 'Spaces', icon: 'spaces' },
] as const
// KINEO-MENU-LATERAL-3110 — fundador 30/10: a lateral vira UMA lista, sem o título "More tools": Make a film, Product ads,
// Made with Kineo, 🔥 Trending, Images, Clips — e por último Library e Pricing (coisas de conta). Spaces sai só da lateral
// (/spaces segue no ar, no topo do site e no "More" do celular). O celular (MobileNav) não muda.
const SIDEBAR_LAST = new Set(['/library', '/pricing'])
// KINEO-CARTOON-NO-MENU-0511 — fundador 05/11 ("1 sim"): quem compra precisa achar o Cartoon; entra logo depois de Clips na lateral e no "More" do celular.
export const CARTOON_NAV = { href: '/kids-cartoon', label: 'Cartoon', icon: 'cartoon' } as const
// KINEO-MENU-RECREATE-1211 [fundador 12/11: "não tem o Recreate no menu"] — par do topo da home: Recreate logo depois do Cartoon na lateral
// e no "More" do celular; leva ao catálogo de todos os modelos que a conta pode recriar (/recreate).
export const RECREATE_NAV = { href: '/recreate', label: 'Recreate', icon: 'recreate' } as const
export const FOCUSED_PRODUCT_NAV_2511 = true
// KINEO-ESCONDE-CLIP-RECREATE-3011 — dono 30/11: Recreate (e Clip) somem da lateral e do celular enquanto o interruptor estiver fechado.
export const FOCUSED_WORKSPACE_NAV = [WORKSPACE_NAV[0], CARTOON_NAV, RECREATE_NAV, ...WORKSPACE_NAV.filter(item => SIDEBAR_LAST.has(item.href))].filter(item => linkVisivel(item.href))

export function sidebarNavItems(clipsOn: boolean): readonly { href: string; label: string; icon: string }[] {
  if (FOCUSED_PRODUCT_NAV_2511) return FOCUSED_WORKSPACE_NAV
  const doors = WORKSPACE_NAV.filter(item => !SIDEBAR_LAST.has(item.href))
  const tools = MORE_TOOLS_NAV.filter(item => item.href !== '/spaces' && (item.href !== '/clips' || clipsOn))
  const last = WORKSPACE_NAV.filter(item => SIDEBAR_LAST.has(item.href))
  return [...doors, ...tools, CARTOON_NAV, RECREATE_NAV, ...last].filter(item => linkVisivel(item.href)) // KINEO-MENU-RECREATE-1211 · KINEO-ESCONDE-CLIP-RECREATE-3011
}
/** Public "More" links shared by Sidebar and MobileNav; each shell appends its signed-in account links. */
// KINEO-MENU-ENXUTO-2026-10-09 — fundador ("1 sim"): Animate (o Clips faz), Audio (0 uso em 30 dias), Autopilot (0
// assinantes) e Channel Builder (0) saem do menu; as páginas continuam no ar (links e Google). O "More" vira só "Earn 30%" (era 40% até 13/10).
export const MORE_NAV: readonly { href: string; label: string; icon: string }[] = []
export function workspaceNavActive(pathname: string, href: string): boolean {
  const matches = (path: string) => pathname === path || pathname.startsWith(path + '/')
  if (href === '/') return pathname === '/'
  if (href === '/create/image') return matches('/create/image') || matches('/images')
  if (href === '/library') return ['/library', '/history', '/my-videos'].some(matches)
  // Animate virou item proprio do "More" (KINEO-NAV-4-ITENS-2026-09-25).
  if (href === '/studio') return ['/studio', '/generate', '/avatar'].some(matches)
  if (href === '/ads/new') return matches('/ads')
  return matches(href)
}

// KINEO-MENU-4-VIDEO-IMAGEM-2026-09-25 — id de medição (nav_item_clicked) por destino, para a lateral e o mobile do app
// marcarem `data-nav-item` sem ninguém digitar id à mão. Ids fixos do contrato em lib/navTelemetry (NAV_ITEM_IDS);
// o resto vira `more:<slug>`.
const NAV_ITEM_BY_HREF: Record<string, string> = {
  '/studio': 'video',
  '/images': 'image',
  '/create/image': 'image',
  '/ads': 'ads',
  '/ads/new': 'ads',
  '/library': 'library',
  '/pricing': 'pricing',
  '/examples': 'examples',
  '/business-video-ads': 'business',
  '/login': 'login',
  '/viral-now': 'more:viral',
  '/scripts': 'more:scripts',
  '/animate': 'more:animate',
  '/audio': 'more:audio',
  '/autopilot': 'more:autopilot',
  '/channel': 'more:channel',
  '/referral': 'more:invite',
  '/affiliate': 'more:affiliates',
  '/account': 'more:account',
}
export function navItemIdFor(href: string): string {
  const path = href.split('?')[0].split('#')[0]
  if (NAV_ITEM_BY_HREF[path]) return NAV_ITEM_BY_HREF[path]
  const slug = path.replace(/^\//, '').replace(/[^a-z0-9_-]+/gi, '-').toLowerCase().slice(0, 24) || 'root'
  return 'more:' + slug
}
