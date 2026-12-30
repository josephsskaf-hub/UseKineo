// KINEO-ESCONDE-ADS-3011 — guardião do interruptor do produto de anúncio (dono 30/11 15:30, foto do menu Film · Cartoon · Ads · Image:
// "ads ta aqui ainda, ta errado"). Mesmo interruptor do Clip e do Recreate (lib/produtosVisiveis.ts).
// O QUE ELE PROVA:
//   I. ADS_VISIVEL false; linkVisivel barra /create/ads, /ads, /ads/new, /ads/v2?entry=…, /ads/for/<segmento>, a pilar UGC (en e pt) e o
//      /signup?redirect= que leva a eles; deixa passar Film, Cartoon, Image, Library, Pricing, /business e as páginas de conteúdo vizinhas.
//   A. as abas de criar DE VERDADE (CREATE_TAB_LINKS filtradas como em CreateTabs): Film · Cartoon · Image, sem Ads.
//   N. lateral e celular: nenhum item leva ao Ads.
//   T. cada tela que desenhava um link de anúncio passa pelo interruptor (lendo o arquivo real): topo (home, comum, SEO, /examples), UGC Ads
//      do menu, cards e portas da home, rodapé, tile do Studio, aviso do clipe de venda, pós-compra, cartão DFY, Library, vitrine do conector,
//      grade da home. As rotas do produto seguem no disco (as URLs respondem) e a Library mantém os anúncios de quem já tem.
//   M. mutantes: abrir o interruptor, tirar o filtro de uma tela ou apagar uma rota deixa este guardião vermelho.
//   G. a grade real (home e /made-with-kineo, visitante e logado) não tem cartão que leve ao Ads.
import fs from 'node:fs'
import path from 'node:path'
import { linkVisivel, hrefDoAds, ADS_VISIVEL } from '../lib/produtosVisiveis'
import { FOCUSED_WORKSPACE_NAV, sidebarNavItems } from '../lib/ui/workspaceNavigation'

const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\r\n/g, '\n')

const ARQUIVOS = {
  lib: 'lib/produtosVisiveis.ts', abas: 'components/create/CreateTabs.tsx', tabs: 'lib/create/tabs.ts',
  topoHome: 'app/KineoLanding.tsx', topoComum: 'components/PublicSiteHeader.tsx', topoSeo: 'components/seo/PaginaClara.tsx', barraSeo: 'components/homeZero/TopoZero.tsx', topoExemplos: 'app/examples/page.tsx',
  ugcMenu: 'components/NavUgcAdsLink.tsx', cards: 'components/home/HomeThreeCards.tsx', portas: 'components/home/HomePortasCelular.tsx',
  rodape: 'components/Footer.tsx', studioAvancado: 'app/(dashboard)/studio/StudioClient.tsx', posCompra: 'app/checkout/success/page.tsx',
  dfy: 'components/DfyOfferCard.tsx', library: 'app/(dashboard)/library/LibraryClient.tsx', conector: 'app/claude-connector/ShowcaseGrid.tsx',
  exemplos: 'app/examples/BusinessAdExamples.tsx', grade: 'components/home/HomeMosaic.tsx', celular: 'components/MobileNav.tsx', studio: 'components/studio/StudioSimples.tsx',
  watch: 'components/home/WatchVisitorHomeView.tsx', conectorPagina: 'app/claude-connector/page.tsx', precos: 'components/pricing/PricingBusinessBlock.tsx',
} as const
type Chave = keyof typeof ARQUIVOS
const ROTAS = ['app/create/[tab]/page.tsx', 'app/ads/page.tsx', 'app/(dashboard)/ads/new/page.tsx', 'app/(dashboard)/ads/v2/page.tsx', 'app/ads/for/[segment]/page.tsx']

const conta = (s: string, re: RegExp) => (s.match(re) ?? []).length
function regras(f: Record<Chave, string>, ads: boolean, link: (h: string) => boolean, nav: readonly { href: string }[], rotas: readonly string[], abas: readonly string[]): string[] {
  const e: string[] = []
  if (ads) e.push('I: interruptor do Ads aberto')
  if (!/export const ADS_VISIVEL = false/.test(f.lib)) e.push('I: o arquivo do interruptor não diz ADS_VISIVEL = false')
  const escondidos = ['/create/ads', '/create/ads?entry=ugc', '/ads', '/ads?from=dfy_card', '/ads/new', '/ads/new?utm_source=studio_door', '/ads/v2?entry=product&utm_source=home_card',
    '/ads/for/online-stores', '/ai-ugc-ads', '/anuncios-ugc-com-ia', '/signup?redirect=%2Fcreate%2Fads%3Fentry%3Dugc', 'https://www.usekineo.com/ads/new']
  const visiveis = ['/studio', '/create/film', '/create/cartoon', '/create/image', '/kids-cartoon', '/library', '/pricing', '/made-with-kineo', '/business',
    '/business?from=agencies', '/business-video-ads', '/ai-shorts-for-agencies', '/adsense-guide', '/product-to-video-script', '/signup?redirect=%2Fcreate%2Ffilm']
  for (const h of escondidos) if (link(h)) e.push(`I: ${h} ainda aparece`)
  for (const h of visiveis) if (!link(h)) e.push(`I: ${h} sumiu sem motivo`)
  if (abas.includes('ads')) e.push('A: a aba Ads segue na barra de criar')
  for (const id of ['film', 'cartoon', 'image']) if (!abas.includes(id)) e.push(`A: a aba ${id} sumiu`)
  if (!/\(ADS_VISIVEL \|\| t\.id !== 'ads'\)/.test(f.abas)) e.push('A: CreateTabs sem o interruptor')
  if (!/\{ id: 'ads', label: 'Ads'/.test(f.tabs)) e.push('A: a aba Ads saiu da fonte (o interruptor precisa poder trazê-la de volta)')
  for (const i of nav) if (!link(i.href)) e.push(`N: lateral/celular leva a ${i.href}`)
  // Desde 24/12 as páginas de busca usam a barra da home nova, que não tem Product ads nem UGC Ads: o guarda delas é a ausência.
  if (!/<TopoZero\b/.test(f.topoSeo)) e.push('T: as páginas de busca deixaram a barra da home')
  for (const k of ['topoSeo', 'barraSeo'] as const) if (/ADS_VISIVEL|NavUgcAdsLink|['"`]\/ads\b|createEntryHref\('ads'/.test(f[k])) e.push(`T: ${k} voltou a levar ao Ads`)
  for (const k of ['topoHome', 'topoComum', 'topoExemplos'] as const) {
    const total = conta(f[k], /<Link href=\{(?:createEntryHref\('ads'|publicCreateCtaHref\('\/ads\/new')/g)
    const guardado = conta(f[k], /ADS_VISIVEL && <Link href=\{(?:createEntryHref\('ads'|publicCreateCtaHref\('\/ads\/new')/g)
    if (!total) e.push(`T: ${k} perdeu o link Product ads (o interruptor precisa poder trazê-lo de volta)`)
    if (total !== guardado) e.push(`T: ${k} tem link Product ads fora do interruptor (${guardado}/${total})`)
  }
  if (!/if \(!ADS_VISIVEL\) return null/.test(f.ugcMenu)) e.push('T: item UGC Ads do menu sem o interruptor')
  if (!/\.filter\(c => ADS_VISIVEL \|\| \(c\.card !== 'product_ads' && c\.card !== 'ugc_ads'\)\)/.test(f.cards) || !/!focusedShowcase && ADS_VISIVEL && <Link className="k3c-more"/.test(f.cards)) e.push('T: cards da home sem o interruptor')
  if (!/\.filter\(p => ADS_VISIVEL \|\| \(p\.card !== 'product_ads' && p\.card !== 'ugc_ads'\)\)/.test(f.portas)) e.push('T: portas do celular sem o interruptor')
  if (!/\.\.\.\(ADS_VISIVEL \? \[\{ href: '\/ads', label: 'Videos for businesses', sublist: ADS_SEGMENT_SUBLIST \}\] : \[\]\)/.test(f.rodape)) e.push('T: rodapé sem o interruptor')
  if (!/\{adsPassLive\(\) && ADS_VISIVEL && \(/.test(f.studioAvancado) || !/\{ADS_VISIVEL && <div style=\{\{ marginTop: 8 \}\}><a className="pill" href=\{CLIPE_VENDA_ADS_HREF\}/.test(f.studioAvancado)) e.push('T: Studio (tile e aviso de venda) sem o interruptor')
  if (!/ADS_SUBSCRIBER_PLANS\.includes\(accountPlan\) && adsPassLive\(\) && ADS_VISIVEL/.test(f.posCompra)) e.push('T: pós-compra sem o interruptor')
  if (!/\{adsPassLive\(\) && ADS_VISIVEL && \(/.test(f.dfy)) e.push('T: cartão DFY sem o interruptor')
  if (!/\{ADS_VISIVEL && <Link href="\/ads\/new"><UiLabel>Make a product ad/.test(f.library) || !/\{ADS_VISIVEL && <Link className="pill"[^\n]*href="\/ads\/new"/.test(f.library)) e.push('T: links de anúncio da Library sem o interruptor')
  if (!f.library.includes(".filter((t) => t.key !== 'ads' || ADS_VISIVEL || t.count > 0)")) e.push('T: a aba Ads da Library sumiu para quem tem anúncio (ou ficou para quem não tem)')
  if (!/SHOWCASE_GROUPS\.filter\(\(g\) => linkVisivel\(g\.href\)\)\.map/.test(f.conector)) e.push('T: vitrine do conector sem o filtro')
  if (!/\{ADS_VISIVEL && <Link className=\{styles\.action\}/.test(f.exemplos) || !/<h2 id="business-ads-examples-heading">Business ads<\/h2>/.test(f.exemplos)) e.push('T: /examples: botão sem o interruptor ou texto citável apagado')
  if (!/if \(clipeNovoAnuncio\(c\)\) return ADS_VISIVEL/.test(f.grade) || !/\.filter\(tileVisivel\)/.test(f.grade)) e.push('T: grade da home sem o filtro do exemplo de anúncio')
  if (!/\]\.filter\(item => linkVisivel\(item\.href\)\)/.test(f.celular) || !/\]\.filter\(\(p\) => linkVisivel\(p\.href\)\)/.test(f.studio) || !/\]\.filter\(p=>linkVisivel\(p\.href\)\)/.test(f.watch)) e.push('T: celular, porta do Studio ou home do visitante sem o filtro')
  if (!f.conectorPagina.includes('{linkVisivel(pr.learnMore) && <Link href={pr.learnMore}')) e.push('T: "Learn more" do conector sem o filtro')
  if (!f.precos.includes('{linkVisivel(UGC_PILLAR_PATH) && <a href={UGC_PILLAR_PATH} data-kineo="pricing-ugc-link"')) e.push('T: link UGC do bloco Business do /pricing sem o filtro')
  for (const r of ROTAS) if (!rotas.includes(r)) e.push(`T: rota ${r} sumiu (URL precisa seguir respondendo)`)
  return e
}

const { CREATE_TAB_LINKS } = await import('../lib/create/tabs.ts').catch(() => ({ CREATE_TAB_LINKS: null as null | readonly { id: string }[] }))
// lib/create/tabs.ts importa módulos com '@/…' (o Node não resolve sozinho): sem ele, a barra é lida da fonte, na mesma ordem.
const idsDaFonte = (src: string) => [...src.matchAll(/\{ id: '([a-z]+)', label: '[^']+', href:/g)].map(m => m[1])
const barra = (fonteTabs: string, fonteAbas: string, ads: boolean): string[] => {
  const ids = CREATE_TAB_LINKS ? CREATE_TAB_LINKS.map(t => t.id) : idsDaFonte(fonteTabs)
  const temFiltro = /\(ADS_VISIVEL \|\| t\.id !== 'ads'\)/.test(fonteAbas)
  // CreateTabs com showRecreate e showClip padrão (o Clip e o Recreate têm o guardião deles): só a regra do Ads interessa aqui.
  return ids.filter(id => id !== 'clip' && id !== 'recreate').filter(id => !temFiltro || ads || id !== 'ads')
}

const fontes = Object.fromEntries(Object.entries(ARQUIVOS).map(([k, f]) => [k, ler(f)])) as Record<Chave, string>
const rotasNoDisco = ROTAS.filter(r => fs.existsSync(path.join(raiz, r)))
const nav = [...FOCUSED_WORKSPACE_NAV, ...sidebarNavItems(true), ...sidebarNavItems(false)]
const rodar = (f: Record<Chave, string>, ads = ADS_VISIVEL, link = linkVisivel, n: readonly { href: string }[] = nav, rotas = rotasNoDisco) => regras(f, ads, link, n, rotas, barra(f.tabs, f.abas, ads))
const base = rodar(fontes)
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }
if (!hrefDoAds('/ads/v2?mode=batch') || hrefDoAds('/business')) { console.error('VERMELHO: hrefDoAds confunde /ads com /business'); process.exit(1) }

const troca = (k: Chave, de: RegExp | string, para: string): Record<Chave, string> => {
  const s = fontes[k].replace(de, para)
  if (s === fontes[k]) throw new Error(`mutante não se aplicou em ${k}: ${de}`)
  return { ...fontes, [k]: s }
}
const mutantes: [string, () => string[]][] = [
  ['interruptor do Ads aberto', () => rodar(fontes, true)],
  ['linkVisivel deixa o Ads passar', () => rodar(fontes, false, (h) => linkVisivel(h) || hrefDoAds(h))],
  ['aba Ads sem o interruptor', () => rodar(troca('abas', " && (ADS_VISIVEL || t.id !== 'ads')", ''))],
  ['Product ads volta ao topo da home', () => rodar(troca('topoHome', /ADS_VISIVEL && <Link href=\{createEntryHref\('ads'/, "<Link href={createEntryHref('ads'"))],
  ['Product ads volta às páginas claras', () => rodar(troca('barraSeo', '<Link href="/pricing" data-nav-item="pricing">', '<Link href={publicCreateCtaHref(\'/ads/new\', \'ads\')}>Product ads</Link><Link href="/pricing" data-nav-item="pricing">'))],
  ['páginas de busca com outra barra', () => rodar(troca('topoSeo', '<TopoZero ', '<OutraBarra '))],
  ['UGC Ads volta ao menu', () => rodar(troca('ugcMenu', 'if (!ADS_VISIVEL) return null', ''))],
  ['cards de anúncio voltam', () => rodar(troca('cards', "ADS_VISIVEL || (c.card !== 'product_ads'", "true || (c.card !== 'product_ads'"))],
  ['Learn more do conector sem filtro', () => rodar(troca('conectorPagina', '{linkVisivel(pr.learnMore) && <Link', '{<Link'))],
  ['link UGC do /pricing sem filtro', () => rodar(troca('precos', '{linkVisivel(UGC_PILLAR_PATH) && <a', '{<a'))],
  ['rodapé com o Ads fixo', () => rodar(troca('rodape', "...(ADS_VISIVEL ? [{ href: '/ads'", "...(true ? [{ href: '/ads'"))],
  ['Library esconde os anúncios de quem tem', () => rodar(troca('library', "ADS_VISIVEL || t.count > 0)", 'ADS_VISIVEL)'))],
  ['exemplo de anúncio volta à grade', () => rodar(troca('grade', 'if (clipeNovoAnuncio(c)) return ADS_VISIVEL', 'if (clipeNovoAnuncio(c)) return true'))],
  ['Ads volta à lateral', () => rodar(fontes, false, linkVisivel, [...nav, { href: '/ads/new' }])],
  ['rota /create/ads apagada', () => rodar(fontes, false, linkVisivel, nav, rotasNoDisco.filter(r => r !== 'app/create/[tab]/page.tsx'))],
]
let vivos = 0
for (const [nome, m] of mutantes) { const e = m(); if (!e.length) { vivos++; console.error(`mutante VIVO: ${nome}`) } }
if (vivos) process.exit(1)
console.log(`ok · Ads escondido: ${nav.length} itens de navegação, ${Object.keys(ARQUIVOS).length} arquivos, ${ROTAS.length} rotas no disco, ${mutantes.length}/${mutantes.length} mutantes mortos`)

// G. a grade DE VERDADE (home e /made-with-kineo): nenhum cartão leva ao Ads, e ela não fica vazia. Mutante: o filtro deixa o anúncio passar.
import { createRequire } from 'node:module'
const requireCjs = createRequire(import.meta.url)
const React = requireCjs('react')
const { renderToStaticMarkup } = requireCjs('react-dom/server')
const { loader } = requireCjs('../docs/recreate-0911/test-recreate.cjs')
const MOSAICO = 'components/home/HomeMosaic.tsx'
const ESTILO = [{ key: 'estilo-teste', title: 'Estilo', engine: null, video: '/previews/x.mp4', poster: null, href: '/ads/v2?style=estilo-teste' }]
function grade(overrides: Record<string, string> = {}): string[] {
  const e: string[] = []
  const Mosaic = loader({}, overrides)('components/home/HomeMosaic').default
  for (const signedIn of [false, true]) for (const full of [false, true]) {
    const html: string = renderToStaticMarkup(React.createElement(Mosaic, { signedIn, full, styles: ESTILO }))
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map(m => m[1].replace(/&amp;/g, '&'))
    if (hrefs.length < 20) e.push(`G: grade quase vazia (${hrefs.length} links; signedIn=${signedIn}, full=${full})`)
    const ruins = hrefs.filter(h => hrefDoAds(h))
    if (ruins.length) e.push(`G: ${ruins.length} cartão(ões) levam ao Ads (signedIn=${signedIn}, full=${full}): ${ruins.slice(0, 2).join(' ')}`)
  }
  return e
}
const g = grade()
if (g.length) { console.error('VERMELHO:\n' + g.join('\n')); process.exit(1) }
const mosaicoSrc = ler(MOSAICO)
const ANCORA = '  if (clipeNovoAnuncio(c)) return ADS_VISIVEL'
if (!mosaicoSrc.includes(ANCORA)) { console.error('âncora do mutante G sumiu'); process.exit(1) }
if (!grade({ [MOSAICO]: mosaicoSrc.replace(ANCORA, '  if (clipeNovoAnuncio(c)) return true') }).length) { console.error('mutante VIVO: exemplo de anúncio volta à grade real'); process.exit(1) }
console.log('ok · grade real sem cartão de anúncio (4 telas, com estilo de anúncio na entrada) · mutante do filtro morto')
