// KINEO-TIRA-EARN-3011 — guardião do pedido do dono (30/11, print do menu lateral logado com "Earn 30%": "esse earn precisa tirar tambem").
// O QUE ELE PROVA (render real, sessão injetada, sem rede):
//   L. a lateral LOGADA (components/Sidebar.tsx) e o MobileNav LOGADO (par obrigatório) não têm item que leve a /affiliate nem rótulo "Earn".
//   P. o painel /affiliate segue existindo: a rota está no disco, o menu de conta (lib/ui/accountMenu.ts) e a engrenagem antiga
//      (components/SiteSettingsMenu.tsx) levam a ele com "Affiliate program", e as páginas públicas /partners, /agencies e /business seguem no disco.
//   N. nenhum "30%" de comissão digitado nas telas tocadas: o cartão de momentum e o rótulo do rodapé leem AFFILIATE_COMMISSION_PCT.
//   M. mutantes: devolver o item a qualquer um dos dois menus, apagar o item da engrenagem ou digitar a taxa deixa este guardião vermelho.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { renderPage, setCurrentFilter } from './preview-ux-complete.mjs'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const ROOT = path.resolve(import.meta.dirname, '..')
const ler = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')

const SIDEBAR = 'components/Sidebar.tsx', MOBILE = 'components/MobileNav.tsx', SETTINGS = 'components/SiteSettingsMenu.tsx'
const MOMENTUM = 'components/AffiliateMomentumCard.tsx', FOOTER = 'components/Footer.tsx', ACCOUNT = 'lib/ui/accountMenu.ts'
const link = { __esModule: true, default: ({ href, children, prefetch, ...rest }) => React.createElement('a', { ...rest, href }, children) }
const stubs = {
  'next/link': link,
  '@/lib/analytics': { trackEvent: async () => true, trackClosedEvent: async () => 'stored' },
  'next/navigation': { usePathname: () => '/library', useRouter: () => ({ push() {}, refresh() {} }), useSearchParams: () => new URLSearchParams() },
  '@/lib/supabase/client': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, channel: () => ({ on() { return this }, subscribe() { return this } }), removeChannel() {}, from: () => { throw Error('db') } }) },
}
const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'))
const textos = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const lateral = (ov = {}) => renderToStaticMarkup(React.createElement(loader(stubs, ov)(SIDEBAR.replace(/\.tsx$/, '')).default, { userEmail: 'customer@example.org', isLoggedIn: true, credits: 10, plan: 'free' }))
const celular = (ov = {}) => { setCurrentFilter((t, f) => ov[f] ?? t); try { return renderPage(MOBILE, false, { pathname: '/library' }, { isLoggedIn: true }) } finally { setCurrentFilter((t) => t) } }

function regras(ov = {}) {
  const e = []
  const src = (f) => ov[f] ?? ler(f)
  for (const [nome, html] of [['lateral logada', lateral(ov)], ['celular logado', celular(ov)]]) {
    if (html.length < 200) e.push(`L: ${nome} não renderizou`)
    if (hrefs(html).some((h) => h.split(/[?#]/)[0] === '/affiliate')) e.push(`L: ${nome} ainda leva a /affiliate`)
    if (/\bEarn\b/.test(textos(html))) e.push(`L: ${nome} ainda diz "Earn"`)
    if (!hrefs(html).some((h) => h.split(/[?#]/)[0] === '/pricing')) e.push(`L: ${nome} perdeu Pricing (o menu não pode encolher além do pedido)`)
  }
  if (!fs.existsSync(path.join(ROOT, 'app/(dashboard)/affiliate/page.tsx'))) e.push('P: a rota /affiliate sumiu')
  for (const r of ['app/partners/page.tsx', 'app/agencies/page.tsx', 'app/business/page.tsx']) if (!fs.existsSync(path.join(ROOT, r))) e.push(`P: página pública ${r} sumiu`)
  if (!/\{ id: 'affiliate', href: '\/affiliate', label: 'Affiliate program'/.test(src(ACCOUNT))) e.push('P: menu de conta perdeu "Affiliate program"')
  if (!src(SETTINGS).includes(`<Link href="/affiliate" className="site-settings-row" data-settings-item="affiliate"`) || !src(SETTINGS).includes(`{t('Affiliate program')}`)) e.push('P: engrenagem perdeu "Affiliate program"')
  if (!src(MOMENTUM).includes('earn ${AFFILIATE_COMMISSION_PCT} on eligible subscription payments') || /earn \d+% on eligible/.test(src(MOMENTUM))) e.push('N: cartão de momentum digita a taxa')
  if (!src(FOOTER).includes('label: `Affiliate program - ${AFFILIATE_COMMISSION_PCT} recurring`') || /label: 'Affiliate program - \d+% recurring'/.test(src(FOOTER))) e.push('N: rodapé digita a taxa')
  for (const f of [SIDEBAR, MOBILE, SETTINGS]) if (/label[=:] ?["']Earn \d+%/.test(src(f))) e.push(`N: ${f} digita "Earn N%"`)
  return e
}

const base = regras()
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }
const troca = (f, de, para) => { const s = ler(f); if (!s.includes(de)) throw new Error(`âncora do mutante sumiu em ${f}: ${de.slice(0, 60)}`); return { [f]: s.replace(de, para) } }
const mutantes = [
  ['item volta à lateral', troca(SIDEBAR, '{sidebarNavItems(clipsOn).map(', '{<NavItem href="/affiliate" icon={NAV_ICONS.pricing} label="Earn 30%" exact={false} pathname={pathname} onClick={onClose} />}{sidebarNavItems(clipsOn).map(')],
  ['item volta ao celular', troca(MOBILE, "  { href: '/account', label: 'Account', signedIn: true },", "  { href: '/affiliate', label: 'Earn 30%', signedIn: true },\n  { href: '/account', label: 'Account', signedIn: true },")],
  ['engrenagem perde o painel', troca(SETTINGS, `<Link href="/affiliate" className="site-settings-row" data-settings-item="affiliate"`, `<Link href="/library" className="site-settings-row" data-settings-item="affiliate"`)],
  ['cartão volta a digitar 30%', troca(MOMENTUM, 'earn ${AFFILIATE_COMMISSION_PCT} on eligible', 'earn 30% on eligible')],
  ['rodapé volta a digitar 30%', troca(FOOTER, 'label: `Affiliate program - ${AFFILIATE_COMMISSION_PCT} recurring`', "label: 'Affiliate program - 30% recurring'")],
]
let vivos = 0
for (const [nome, ov] of mutantes) if (!regras(ov).length) { vivos++; console.error(`mutante VIVO: ${nome}`) }
if (vivos) process.exit(1)
console.log(`ok · Earn fora da lateral e do celular (render logado), /affiliate no menu de conta e na engrenagem, taxa só da constante · ${mutantes.length}/${mutantes.length} mutantes mortos`)
