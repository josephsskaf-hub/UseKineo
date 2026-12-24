// KINEO-ESCONDE-CLIP-RECREATE-3011 — guardião do interruptor único (dono 30/11 10:22: "esconde o clip e o recreate, por enquanto de todos
// os lugares, todos os menus e etc.").
// O QUE ELE PROVA:
//   I. lib/produtosVisiveis.ts: os dois interruptores fechados; linkVisivel barra /clips, /create/clip, /effects, /recreate, /recreate/<x>,
//      /recreate-preview e o /signup?redirect= que leva a eles; deixa passar Film, Cartoon, Ads, Library e as páginas de SEO de "clipping".
//   N. lateral e celular (lib/ui/workspaceNavigation): nenhum item leva a Clip ou Recreate; Film, Cartoon, Library e Pricing seguem.
//   T. cada tela que desenha o link do topo, o rodapé, as abas, a porta do Studio, a Library e o aviso de clipe passa pelo interruptor
//      (lendo o arquivo real); as rotas dos dois produtos seguem no disco (as URLs continuam respondendo).
//   M. mutantes: abrir um interruptor, tirar o filtro de uma tela ou apagar uma rota deixa este guardião vermelho.
import fs from 'node:fs'
import path from 'node:path'
import { linkVisivel, CLIP_VISIVEL, RECREATE_VISIVEL } from '../lib/produtosVisiveis'
import { FOCUSED_WORKSPACE_NAV, sidebarNavItems } from '../lib/ui/workspaceNavigation'

const raiz = path.resolve(import.meta.dirname, '..')
const ler = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8')

type Fontes = Record<string, string>
const ARQUIVOS = {
  topoHome: 'app/KineoLanding.tsx', topoComum: 'components/PublicSiteHeader.tsx', topoSeo: 'components/seo/PaginaClara.tsx', barraSeo: 'components/homeZero/TopoZero.tsx', topoExemplos: 'app/examples/page.tsx',
  rodape: 'components/Footer.tsx', abas: 'components/create/CreateTabs.tsx', celular: 'components/MobileNav.tsx', studio: 'components/studio/StudioSimples.tsx',
  studioAvancado: 'app/(dashboard)/studio/StudioClient.tsx', library: 'app/(dashboard)/library/LibraryClient.tsx', faixaRegiao: 'components/RegionPaidOnlyBanner.tsx',
  grade: 'components/home/HomeMosaic.tsx', mudo: 'app/(dashboard)/generate/GenerateClient.tsx', lib: 'lib/produtosVisiveis.ts',
  estante: 'components/library/RecreateShelf.tsx',
} as const
type Chave = keyof typeof ARQUIVOS
const ROTAS = ['app/(dashboard)/clips/page.tsx', 'app/recreate/page.tsx', 'app/recreate/[id]/page.tsx', 'app/create/[tab]/page.tsx']

function regras(f: Record<Chave, string>, flags: { clip: boolean; recreate: boolean }, link: (h: string) => boolean, nav: readonly { href: string }[], rotas: readonly string[]): string[] {
  const e: string[] = []
  if (flags.clip || flags.recreate) e.push(`I: interruptor aberto (clip=${flags.clip}, recreate=${flags.recreate})`)
  if (!/export const CLIP_VISIVEL = false/.test(f.lib) || !/export const RECREATE_VISIVEL = false/.test(f.lib)) e.push('I: o arquivo do interruptor não diz false')
  const escondidos = ['/clips', '/clips?engine=h3', '/create/clip', '/effects/melt', '/recreate', '/recreate/effect-hug', '/recreate-preview', '/signup?redirect=%2Frecreate%2Fx', 'https://www.usekineo.com/recreate']
  // KINEO-ESCONDE-ADS-3011 [dono 30/11 15:30: "ads ta aqui ainda, ta errado"] — '/ads/new' saiu desta lista: o Ads agora também fica escondido
  // (o guardião dele é scripts/test-esconde-ads-3011.mts); aqui seguem só os destinos que NENHUM interruptor esconde.
  const visiveis = ['/studio', '/create/film', '/create/cartoon', '/kids-cartoon', '/library', '/pricing', '/made-with-kineo', '/make-money-clipping-with-ai', '/alternatives/opusclip']
  for (const h of escondidos) if (link(h)) e.push(`I: ${h} ainda aparece`)
  for (const h of visiveis) if (!link(h)) e.push(`I: ${h} sumiu sem motivo`)
  for (const i of nav) if (!link(i.href)) e.push(`N: lateral/celular leva a ${i.href}`)
  for (const h of ['/studio', '/kids-cartoon', '/library', '/pricing']) if (!nav.some(i => i.href === h)) e.push(`N: ${h} saiu da lateral`)
  const recreateNoTopo = (s: string) => (s.match(/<Link href=\{RECREATE_MENU_HREF\}/g) ?? []).length
  const recreateGuardado = (s: string) => (s.match(/\{RECREATE_VISIVEL && <Link href=\{RECREATE_MENU_HREF\}/g) ?? []).length
  // Desde 24/12 as páginas de busca usam a barra da home nova, que não tem Recreate nem Clip: o guarda delas é a ausência.
  if (!/<TopoZero\b/.test(f.topoSeo)) e.push('T: as páginas de busca deixaram a barra da home')
  for (const k of ['topoSeo', 'barraSeo'] as const) if (/RECREATE_|['"`]\/(?:recreate|clips)\b/.test(f[k])) e.push(`T: ${k} voltou a levar ao Recreate ou ao Clip`)
  for (const k of ['topoHome', 'topoComum', 'topoExemplos'] as const) {
    if (!recreateNoTopo(f[k])) e.push(`T: ${k} perdeu o link (o interruptor precisa poder trazê-lo de volta)`)
    if (recreateNoTopo(f[k]) !== recreateGuardado(f[k])) e.push(`T: ${k} tem link do Recreate fora do interruptor`)
  }
  if (!/\.\.\.\(RECREATE_VISIVEL \? \[\{ href: '\/recreate'/.test(f.rodape) || !/\.\.\.\(CLIP_VISIVEL \? \[\{ href: publicCreateCtaHref\('\/clips'/.test(f.rodape)) e.push('T: rodapé sem o interruptor')
  if (!/\(showRecreate && RECREATE_VISIVEL\)/.test(f.abas) || !/\(showClip && CLIP_VISIVEL\)/.test(f.abas)) e.push('T: abas de criar sem o interruptor')
  if (!/\]\.filter\(item => linkVisivel\(item\.href\)\)/.test(f.celular)) e.push('T: "More" do celular sem o filtro')
  if (!/\]\.filter\(\(p\) => linkVisivel\(p\.href\)\)/.test(f.studio)) e.push('T: porta Clip do Studio sem o filtro')
  if (!/\{CLIP_VISIVEL && <button type="button" data-testid="script-mode-clip"/.test(f.studioAvancado)) e.push('T: botão Clip do Studio avançado sem o interruptor')
  if (!/\{CLIP_VISIVEL && <Link className="pill"[^\n]*href="\/clips"/.test(f.library) || /<Link href="\/clips"><UiLabel>Make a clip<\/UiLabel>/.test(f.library.replace(/\{CLIP_VISIVEL && <Link href="\/clips"><UiLabel>Make a clip/g, ''))) e.push('T: Library leva ao Clip')
  if (!f.library.includes("{ key: 'clips', label: 'Clips', count: clps.length }") || !f.library.includes(".filter((t) => t.key !== 'clips' || CLIP_VISIVEL || RECREATE_VISIVEL || clps.length > 0)")) e.push('T: a aba Clips sumiu para quem já tem clipe (My videos não pode perder nada)')
  if (!/useFreeClipGift\(freeClip && CLIP_VISIVEL\)/.test(f.faixaRegiao)) e.push('T: aviso do clipe grátis sem o interruptor')
  if (!/\.filter\(tileVisivel\)/.test(f.grade) || !/recreate = recreate && RECREATE_VISIVEL/.test(f.grade)) e.push('T: grade (home/Made with Kineo) sem o filtro de cartões ou do selo Recreate')
  if (!/\{CLIP_VISIVEL && <a href=\{hrefDoClipeComTexto\(prompt\)\}/.test(f.mudo) || !/CLIP_VISIVEL \? pedidoMudoCopy\(capacityLocale\)\.body : pedidoMudoSemClipe\(capacityLocale\)/.test(f.mudo)) e.push('T: aviso do vídeo mudo ainda manda ao Clip')
  if (!/aria-label=\{titulo\}/.test(f.estante) || !/RECREATE_VISIVEL \? 'Recreate and clips' : 'Your clips'/.test(f.estante)) e.push('T: estante de /history e /my-videos ainda diz Recreate')
  for (const r of ROTAS) if (!rotas.includes(r)) e.push(`T: rota ${r} sumiu (URL precisa seguir respondendo)`)
  return e
}

const fontes = Object.fromEntries(Object.entries(ARQUIVOS).map(([k, f]) => [k, ler(f)])) as Record<Chave, string>
const rotasNoDisco = ROTAS.filter(r => fs.existsSync(path.join(raiz, r)))
const nav = [...FOCUSED_WORKSPACE_NAV, ...sidebarNavItems(true), ...sidebarNavItems(false)]
const base = regras(fontes, { clip: CLIP_VISIVEL, recreate: RECREATE_VISIVEL }, linkVisivel, nav, rotasNoDisco)
if (base.length) { console.error('VERMELHO:\n' + base.join('\n')); process.exit(1) }

const troca = (k: Chave, de: RegExp | string, para: string): Record<Chave, string> => {
  const s = fontes[k].replace(de, para)
  if (s === fontes[k]) throw new Error(`mutante não se aplicou em ${k}: ${de}`)
  return { ...fontes, [k]: s }
}
const mutantes: [string, () => string[]][] = [
  ['interruptor do Clip aberto', () => regras(fontes, { clip: true, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['linkVisivel deixa tudo passar', () => regras(fontes, { clip: false, recreate: false }, () => true, nav, rotasNoDisco)],
  ['Recreate volta à lateral', () => regras(fontes, { clip: false, recreate: false }, linkVisivel, [...nav, { href: '/recreate' }], rotasNoDisco)],
  ['topo da home sem o interruptor', () => regras(troca('topoHome', '{RECREATE_VISIVEL && <Link href={RECREATE_MENU_HREF}', '<Link href={RECREATE_MENU_HREF}'), { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['Recreate na barra das páginas de busca', () => regras(troca('barraSeo', '<Link href="/pricing" data-nav-item="pricing">', '<Link href="/recreate">Recreate</Link><Link href="/pricing" data-nav-item="pricing">'), { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['rodapé com o Recreate fixo', () => regras(troca('rodape', "...(RECREATE_VISIVEL ? [{ href: '/recreate'", "...(true ? [{ href: '/recreate'"), { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['abas ignoram o interruptor', () => regras(troca('abas', '(showClip && CLIP_VISIVEL)', 'showClip'), { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['grade sem filtro', () => regras(troca('grade', /\.filter\(tileVisivel\)/g, ''), { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['Library some com a aba dos clipes do cliente', () => regras(troca('library', 'RECREATE_VISIVEL || clps.length > 0)', 'RECREATE_VISIVEL || false)'), { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco)],
  ['rota do Recreate apagada', () => regras(fontes, { clip: false, recreate: false }, linkVisivel, nav, rotasNoDisco.filter(r => r !== 'app/recreate/page.tsx'))],
]
let vivos = 0
for (const [nome, rodar] of mutantes) { const e = rodar(); if (!e.length) { vivos++; console.error(`mutante VIVO: ${nome}`) } }
if (vivos) process.exit(1)
console.log(`ok · interruptor fechado, ${nav.length} itens de navegação conferidos, ${Object.keys(ARQUIVOS).length} arquivos lidos, ${mutantes.length}/${mutantes.length} mutantes mortos`)

// G. a grade DE VERDADE (home e /made-with-kineo, visitante e logado): nenhum cartão leva a Clip ou Recreate, nenhum selo "Recreate", e a grade
//    não fica vazia. Mutante: o filtro deixa tudo passar → vermelho. (Render offline com o carregador comum dos guardiões.)
import { createRequire } from 'node:module'
const requireCjs = createRequire(import.meta.url)
const React = requireCjs('react')
const { renderToStaticMarkup } = requireCjs('react-dom/server')
const { loader } = requireCjs('../docs/recreate-0911/test-recreate.cjs')
const MOSAICO = 'components/home/HomeMosaic.tsx'
function grade(overrides: Record<string, string> = {}): string[] {
  const e: string[] = []
  const Mosaic = loader({}, overrides)('components/home/HomeMosaic').default
  for (const signedIn of [false, true]) for (const full of [false, true]) {
    const html: string = renderToStaticMarkup(React.createElement(Mosaic, { signedIn, full, styles: [] }))
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map(m => m[1].replace(/&amp;/g, '&'))
    if (hrefs.length < 20) e.push(`G: grade quase vazia (${hrefs.length} links; signedIn=${signedIn}, full=${full})`)
    const ruins = hrefs.filter(h => !linkVisivel(h))
    if (ruins.length) e.push(`G: ${ruins.length} cartão(ões) levam a produto escondido (signedIn=${signedIn}, full=${full}): ${ruins.slice(0, 2).join(' ')}`)
    if (/class="kmz-chip kmz-re"[^>]*>(?:(?!<\/span>)[\s\S])*?Recreate</.test(html)) e.push(`G: selo "Recreate" na grade (signedIn=${signedIn}, full=${full})`)
  }
  return e
}
const g = grade()
if (g.length) { console.error('VERMELHO:\n' + g.join('\n')); process.exit(1) }
const ANCORA = 'export function tileVisivel(t: Tile): boolean {\n'
const mosaicoSrc = fs.readFileSync(path.join(raiz, MOSAICO), 'utf8').replace(/\r\n/g, '\n')
if (!mosaicoSrc.includes(ANCORA)) { console.error('âncora do mutante G sumiu'); process.exit(1) }
if (!grade({ [MOSAICO]: mosaicoSrc.replace(ANCORA, ANCORA + '  return true\n') }).length) { console.error('mutante VIVO: filtro da grade deixa tudo passar'); process.exit(1) }
console.log('ok · grade real sem destino escondido nem selo Recreate (4 telas) · mutante do filtro morto')
