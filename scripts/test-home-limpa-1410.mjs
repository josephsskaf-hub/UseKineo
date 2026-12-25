#!/usr/bin/env node
// KINEO-HOME-LIMPA-1410 — guardião da limpeza da home + galeria Nano Banana (fundador 14/10).
// Prova, no fonte E no render real da home (offline, sem rede/banco/geração):
//   (1) os 3 blocos velhos sumiram: banner Business (AgencyVolumeBridge entry="home"), "Start with the full toolkit"
//       (texto + botão + 3 cards) e "Videos for your business." (Restaurant/Product + nota);
//   (2) a galeria tem 10–15 imagens LOCAIS, cada uma ≤ 150 KB, WebP de verdade, com largura/altura declaradas iguais
//       às do arquivo (sem layout shift), lazy, todas levando a /images, com o selo honesto;
//   (3) as imagens vêm SÓ da pasta permitida public/home-images/ e cada uma tem procedência da casa (images.id de conta
//       interna, Nano Banana) registrada aqui — nenhuma imagem de cliente;
//   (4) o menu do topo não mudou (mesma sequência de itens);
//   (5) os ganchos do modal de login seguem intactos (KINEO-LOGIN-MODAL-1410).
// Mutantes embutidos (M1…M10) provam que cada trava fica vermelha quando o defeito volta.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderPage, setCurrentFilter } from './preview-ux-complete.mjs'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let okc = 0, fail = 0
const checa = (label, cond) => { if (cond) { okc++; console.log('  ok   ' + label) } else { fail++; console.log('  FALHA ' + label) } }

const GALLERY_DIR_FS = 'public/home-images'
const GALLERY_DIR_URL = '/home-images/'
const MAX_BYTES = 150 * 1024

// Procedência (só contas da casa, model nanobanana, consulta read-only de 14/10 na tabela `images`): arquivo → images.id.
// Fica aqui (scripts/ não vai para o navegador) para não expor ids no bundle.
const PROVENANCE = {
  'puddle.webp': 'f2c19419-759e-4ab3-bdff-848a094764ba',
  'lighthouse.webp': '2dfe9ac8-2d30-4522-9c76-2bc9746c35fc',
  'clock-blue.webp': 'a1cf8237-1346-4f62-8f9f-1bf9fb3b4856',
  'coffee.webp': 'bd12eb15-4c0c-4f9b-9e37-12a754ead4f7',
  'sneaker-white.webp': '83bbefdc-37a6-405a-a543-abbe1ebb6cc3',
  'raincoat.webp': '52fb63b4-233c-4044-85e2-ac9c22912c0d',
  'boutique.webp': '81678690-3d40-4f2b-9cbf-a8a9ca38c151',
  'astronaut.webp': 'aefc95b4-dd12-4d3f-94b7-2dee6f0e769b',
  'apple.webp': '9001edeb-3cfd-49c7-84fd-10c783f78d89',
  'coworking.webp': 'b53936b3-5ef1-4fe0-9584-5fc452f07c50',
  'clock-brass.webp': '45271a5a-a385-4885-842b-bcb43d50877e',
  'cube.webp': 'ed4fb4a0-1937-400b-8027-d3045816c2b8',
  'toycar.webp': '93b1f69f-3327-4608-81f0-ca5fa2b07bea',
  // KINEO-HOME-REMODELA-2010 — fundador 20/10: "Imagens feitas pelo Kineo. Eu quero mais 10 fotos feitas pelo Kineo. 10 fotos boas que lembrem de ads." + "more tools a gente vai cancelar": 10 fotos de anúncio (Nano Banana Pro, conta do fundador, 20/10, consulta read-only na tabela images) + a foto do antigo card Nano Banana Pro (30/09).
  'ad-01.webp': '75499b73-03c4-4d15-89eb-801e139c3e7b', // KINEO-HOME-REMODELA-2010
  'ad-02.webp': '520e4483-2827-47ff-82c9-7180806446b4', // KINEO-HOME-REMODELA-2010
  'ad-03.webp': '3bdf5481-e172-4a01-8b38-f223186a4865', // KINEO-HOME-REMODELA-2010
  'ad-04.webp': '7940ba49-85c2-4819-9e1f-158dee6a4c6c', // KINEO-HOME-REMODELA-2010
  'ad-05.webp': '7b570120-2745-4f21-88c1-1e2eabe7a158', // KINEO-HOME-REMODELA-2010
  'ad-06.webp': '2df783da-2ca2-403c-84b5-667bd9f22b44', // KINEO-HOME-REMODELA-2010
  'ad-07.webp': '044c191b-5ef1-43be-88c0-671240e59622', // KINEO-HOME-REMODELA-2010
  'ad-08.webp': '131d04f5-e663-489a-a6e0-659d1a9eb643', // KINEO-HOME-REMODELA-2010
  'ad-09.webp': '23eb4cb6-308c-43b3-b646-fbaf812048a5', // KINEO-HOME-REMODELA-2010
  'ad-10.webp': 'b39de5bd-bdec-4731-8734-4ddb98b38750', // KINEO-HOME-REMODELA-2010
  'perfume-splash.webp': '21f6d198-fa61-40fb-8c99-9aeb2c4eb1e8', // KINEO-HOME-REMODELA-2010
}

// Menu focado aprovado para desktop e celular. A lista é independente do menu do produto.
const NAV_ITEMS_LIGADO = [
  'video',
  'more:cartoon',
  'more:recreate',
  'more:made-with-kineo',
  'more:mcp',
  'pricing',
]
// KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate, por enquanto de todos os lugares"] — reancorado: com o
// interruptor fechado o menu é o mesmo sem o Recreate; a lista inteira acima segue conferida com ele religado (check "(M7r)" abaixo).
const RECREATE_VISIVEL = /export const RECREATE_VISIVEL = true/.test(rd('lib/produtosVisiveis.ts'))
const NAV_ITEMS = RECREATE_VISIVEL ? NAV_ITEMS_LIGADO : NAV_ITEMS_LIGADO.filter(item => item !== 'more:recreate')

// Frases dos 3 blocos removidos (como aparecem no render).
const GONE_TEXT = [
  'For businesses, agencies and freelancers', 'Making video ads for a product', 'See the Business plan', 'Self-service · monthly billing · cancel anytime',
  'Start with the full toolkit', 'Open the generator', 'utm_source=engine_bento', 'class="home-start"', 'class="home-create',
  'Videos for your business.', 'AI-generated visual concepts', 'business-reference-note', 'home-business-showcase',
  'data-growth-surface="home_b2b_bridge"',
]

// ─── fonte da home ───────────────────────────────────────────────────────────
function sourceProblems(src) {
  const p = []
  if (/<AgencyVolumeBridge\b/.test(src) || src.includes("from '@/components/AgencyVolumeBridge'")) p.push('banner Business (AgencyVolumeBridge) voltou')
  if (src.includes('businessShowcase') || /<BusinessVisualReferences\b/.test(src) || src.includes("from '@/components/BusinessVisualReferences'")) p.push('seção de empresas voltou')
  if (src.includes('home-create') || src.includes('home-start') || src.includes('Start with the full toolkit')) p.push('bloco "full toolkit" voltou')
  const more = src.indexOf('<section className="home-more-tools" aria-label={HOME_GALLERY_TITLE}>') // KINEO-HOME-REMODELA-2010 — a seção "More tools" virou "Images made by Kineo" (só a galeria)
  const moreEnd = more >= 0 ? src.indexOf('</section>', more) : -1
  const gal = src.indexOf('<HomeImageGallery />')
  if (!(more >= 0 && gal > more && gal < moreEnd)) p.push('galeria fora da seção Images made by Kineo') // KINEO-HOME-REMODELA-2010
  if ((src.match(/<HomeImageGallery \/>/g) || []).length !== 1) p.push('galeria montada 0 ou 2+ vezes')
  if (!src.includes("import HomeImageGallery from '@/components/home/HomeImageGallery'")) p.push('import da galeria ausente')
  if (!src.includes("import HomeAuthModal from '@/components/auth/HomeAuthModal'") || !/<HomeAuthModal signedIn=\{isSignedIn\} \/>/.test(src)) p.push('modal de login desmontado')
  if ((src.match(/KINEO-LOGIN-MODAL-1410/g) || []).length < 2) p.push('marcas KINEO-LOGIN-MODAL-1410 sumiram')
  if ((src.match(/data-auth-modal="login"/g) || []).length < 2) p.push('Log in (desktop+celular) sem data-auth-modal')
  for (const target of ['desktopStart', 'mobileStart']) {
    if (!src.includes(`data-auth-modal={${target}.startsWith('/signup?') ? 'signup' : undefined} href={${target}}`)) {
      p.push(`CTA de criação sem vínculo entre o destino e o modal (${target})`)
    }
  }
  return p
}

// ─── componente da galeria ───────────────────────────────────────────────────
function galleryList(comp) {
  const body = comp.match(/export const HOME_GALLERY_IMAGES[^=]*=\s*\[([\s\S]*?)\n\]/)?.[1] ?? ''
  return [...body.matchAll(/\{ file: '([^']+)', w: (\d+), h: (\d+), alt: '([^']*)' \}/g)].map((m) => ({ file: m[1], w: +m[2], h: +m[3], alt: m[4] }))
}
function componentProblems(comp) {
  const p = []
  if (!comp.includes(`export const HOME_GALLERY_DIR = '${GALLERY_DIR_URL}'`)) p.push('pasta da galeria não é /home-images/')
  if (!comp.includes('src={`${HOME_GALLERY_DIR}${img.file}`}')) p.push('src da imagem não sai da pasta permitida')
  if (/https?:\/\//.test(comp.replace(/\/\/.*$/gm, ''))) p.push('URL externa no componente')
  if (/^'use client'/m.test(comp)) p.push('galeria virou client component (sem necessidade)')
  return p
}

// WebP: lê a largura/altura do cabeçalho (VP8 com perdas, VP8L sem perdas ou VP8X estendido).
function webpSize(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null
  const kind = buf.toString('ascii', 12, 16)
  if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff }
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 } }
  if (kind === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 }
  return null
}
function fileProblems(list, readFile, listDir, sizeOf) {
  const p = []
  if (list.length < 20 || list.length > 30) p.push(`galeria com ${list.length} imagens (precisa 20–30)`) // KINEO-HOME-REMODELA-2010 — 13 de antes + 10 de anúncio + 1 do card Nano Banana = 24
  if (new Set(list.map((i) => i.file)).size !== list.length) p.push('imagem repetida na galeria')
  for (const img of list) {
    if (!/^[a-z0-9-]+\.webp$/.test(img.file)) { p.push(`${img.file}: nome/extensão fora do padrão`); continue }
    if (!PROVENANCE[img.file]) p.push(`${img.file}: sem procedência da casa registrada`)
    const bytes = sizeOf(img.file)
    if (bytes == null) { p.push(`${img.file}: arquivo ausente em ${GALLERY_DIR_FS}`); continue }
    if (bytes > MAX_BYTES) p.push(`${img.file}: ${bytes} B > 150 KB`)
    const dim = webpSize(readFile(img.file))
    if (!dim) p.push(`${img.file}: não é WebP`)
    else if (dim.w !== img.w || dim.h !== img.h) p.push(`${img.file}: declarado ${img.w}x${img.h}, arquivo ${dim.w}x${dim.h} (layout shift)`)
    if (img.w > 900 || img.w < 600) p.push(`${img.file}: largura ${img.w} fora de 600–900`)
    if (!img.alt || img.alt.length < 8) p.push(`${img.file}: sem alt descritivo`)
  }
  const onDisk = listDir()
  for (const f of onDisk) if (!list.some((i) => i.file === f)) p.push(`${f}: arquivo na pasta sem uso na galeria`)
  for (const f of Object.keys(PROVENANCE)) if (!list.some((i) => i.file === f)) p.push(`${f}: procedência sem imagem na galeria`)
  return p
}

// ─── render real ─────────────────────────────────────────────────────────────
// O render offline da home (scripts/preview-ux-complete.mjs) troca componentes filhos por stub; por isso a galeria é
// renderizada de verdade à parte (galleryRenderProblems) e o LUGAR dela na home é provado no fonte (sourceProblems).
function homeRenderProblems(html, signedIn, editorOpen = true, referral = false, navItems = NAV_ITEMS) {
  const p = []
  for (const t of GONE_TEXT) if (html.includes(t)) p.push(`render ainda mostra "${t}"`)
  const more = html.indexOf('class="home-more-tools"') >= 0 ? html.indexOf('class="home-more-tools"') : html.indexOf('<div id="samples">') // reancorado KINEO-HOME-MOSAICO-2910 — fundador 29/10 "sem separações": a galeria entra na vitrine contínua (components/home/HomeMosaic.tsx), ainda antes da prova
  if (more < 0 || more > html.indexOf('class="home-proof"')) p.push('More tools sumiu ou desceu para depois da prova')
  const nav = html.match(/<nav aria-label="Main">[\s\S]*?<\/nav>/)?.[0] ?? ''
  const mobileStart = nav.indexOf('id="mobile-nav-menu"')
  // LIBRARY-NA-HOME-2512 — quem entrou vê a Library logo depois do Cartoon, no computador e no celular.
  const comLibrary = navItems.flatMap((item) => item === 'more:cartoon' && !navItems.includes('library') ? [item, 'library'] : [item])
  const expected = signedIn ? comLibrary : [...navItems, 'login']
  for (const [surface, markup] of [['desktop', nav.slice(0, mobileStart)], ['celular', nav.slice(mobileStart)]]) {
    const items = [...markup.matchAll(/data-nav-item="([^"]+)"/g)].map(m => m[1])
    if (!signedIn) {
      const buttons = [...markup.matchAll(/<a\b[^>]*>/g)].map(m => m[0]).filter(tag => /class="[^"]*\bbtn-w\b/.test(tag))
      const button = buttons[0] ?? ''
      const href = button.match(/\bhref="([^"]*)"/)?.[1].replaceAll('&amp;', '&') ?? ''
      const source = surface === 'desktop' ? 'nav' : 'nav-mobile'
      const expectedHref = editorOpen ? `/create/film?utm_source=${source}&intent_campaign=studio_simple`
        : referral ? '#try-kineo' : `/signup?utm_source=${source}`
      const shouldOpenSignup = !editorOpen && !referral
      if (buttons.length !== 1 || href !== expectedHref || button.includes('data-auth-modal="signup"') !== shouldOpenSignup) {
        p.push(`destino ou modal do CTA mudou (${surface})`)
      }
    }
    if (mobileStart < 0 || JSON.stringify(items) !== JSON.stringify(expected)) {
      p.push(`menu do topo mudou (${surface}): ${JSON.stringify(items)}`)
    }
  }
  if (!signedIn) {
    if ((nav.match(/data-auth-modal="login"/g) || []).length < 2) p.push('menu sem Log in com data-auth-modal')
  }
  return p
}
function galleryRenderProblems(block) {
  const p = []
  if (!block.includes('data-home-section="image-gallery"')) { p.push('galeria não renderiza'); return p }
  if (!block.includes('Made with Kineo Images · Nano Banana')) p.push('selo honesto da galeria ausente')
  const imgs = [...block.matchAll(/<img [^>]*>/g)].map((m) => m[0])
  if (imgs.length < 20 || imgs.length > 30) p.push(`render com ${imgs.length} imagens na galeria`) // KINEO-HOME-REMODELA-2010
  for (const tag of imgs) {
    const src = tag.match(/src="([^"]+)"/)?.[1] ?? ''
    if (!src.startsWith(GALLERY_DIR_URL) || src.includes('..') || !src.endsWith('.webp')) p.push(`imagem fora da pasta permitida: ${src}`)
    if (!/loading="lazy"/.test(tag)) p.push(`${src}: sem lazy`)
    if (!/width="\d+"/.test(tag) || !/height="\d+"/.test(tag)) p.push(`${src}: sem width/height`)
  }
  const links = [...block.matchAll(/<a [^>]*class="khg-item[^"]*"[^>]*>/g)].map((m) => m[0])
  if (links.length !== imgs.length || links.some((a) => !a.includes('href="/create/image?engine=nanobanana"'))) p.push('foto sem destino no editor Nano Banana')
  if (/\b(client|customer|cliente)s?\b/i.test(block.replace(/<style>[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' '))) p.push('galeria fala em cliente (alegação falsa)')
  return p
}

// ─── execução sobre a árvore real ────────────────────────────────────────────
console.log('KINEO-HOME-LIMPA-1410')
const LAND = rd('app/KineoLanding.tsx')
const COMP = rd('components/home/HomeImageGallery.tsx')
const LIST = galleryList(COMP)
const fsRead = (f) => readFileSync(join(RAIZ, GALLERY_DIR_FS, f))
const fsList = () => (existsSync(join(RAIZ, GALLERY_DIR_FS)) ? readdirSync(join(RAIZ, GALLERY_DIR_FS)) : [])
const fsSize = (f) => (existsSync(join(RAIZ, GALLERY_DIR_FS, f)) ? statSync(join(RAIZ, GALLERY_DIR_FS, f)).size : null)

let sp = sourceProblems(LAND); checa(`(1) fonte: 3 blocos fora, galeria dentro de More tools, modal de login intacto (${sp.join('; ') || 'ok'})`, sp.length === 0)
let cp = componentProblems(COMP); checa(`(3) componente: só a pasta /home-images/, sem URL externa (${cp.join('; ') || 'ok'})`, cp.length === 0)
let fp = fileProblems(LIST, fsRead, fsList, fsSize); checa(`(2)(3) arquivos: ${LIST.length} imagens locais, WebP ≤ 150 KB, dimensões batem, procedência da casa (${fp.join('; ') || 'ok'})`, fp.length === 0)

// O renderer genérico oculta filhos de cliente. Expor o data-nav-item recebido
// pelo filho UGC torna observável a decisão real da home de montá-lo em cada menu.
function renderHome(props, change = source => source, editorOpen = true) {
  setCurrentFilter((source, file) => {
    if (file === 'lib/create/publicEditorRelease.ts') return source.replace(/(PUBLIC_CREATE_EDITORS = )(?:true|false)/, '$1' + String(editorOpen))
    if (file !== 'app/KineoLanding.tsx') return source
    return change(source).replace("import NavUgcAdsLink from '@/components/NavUgcAdsLink'",
      "const NavUgcAdsLink = props => <span data-nav-item={props['data-nav-item']} />")
  })
  try {
    return renderPage('app/KineoLanding.tsx', false, {}, props)
  } finally {
    setCurrentFilter(source => source)
  }
}
const HTML = {}
const publicPlans = /CAMINHO_DA_COMPRA_0312[^\n]*= 'on'/.test(rd('lib/growth/purchasePath0312.ts'))
for (const signedIn of [false, true]) for (const clipsFirst of [false, true]) {
  const html = renderHome({ initialUser: signedIn ? { id: 'fixture' } : null, clipsFirst })
  HTML[`${signedIn}/${clipsFirst}`] = html
  const plans = [...html.matchAll(/<a\b[^>]*\bdata-home-plans\b[^>]*>/g)].map(match => match[0])
  if (publicPlans && !signedIn) {
    checa('Pricing da primeira dobra: dois links reais para a entrada de planos, um por tamanho',
      plans.length === 2 && plans.every(link => link.includes('href="/pricing?from=home_plans"')) &&
      plans.filter(link => link.includes('data-nav-item="pricing"')).length === 1 &&
      plans.some(link => link.includes('class="home-plans-mobile"') && !link.includes('data-nav-item=')))
  } else {
    checa('a entrada do visitante não aparece para conta logada ou com a chave desligada', plans.length === 0)
  }
  const rp = homeRenderProblems(html, signedIn)
  checa(`(1)(4)(5) render da home signedIn=${signedIn} clipsFirst=${clipsFirst}: blocos fora, More tools antes da prova, menu igual, login em modal (${rp.join('; ') || 'ok'})`, rp.length === 0)
}
for (const editorOpen of [true, false]) for (const referral of [true, false]) {
  const html = renderHome({ initialUser: null, initialAcquisitionSource: referral ? 'chatgpt' : null }, s => s, editorOpen)
  const problems = homeRenderProblems(html, false, editorOpen, referral)
  checa(`CTA anônimo: editor=${editorOpen}, origem ChatGPT=${referral} · ${problems.join('; ') || 'ok'}`, !problems.length)
}
const GHTML = renderPage('components/home/HomeImageGallery.tsx', false, {}, {})
const gp = galleryRenderProblems(GHTML)
checa(`(2)(3) render da galeria: 10–15 <img> da pasta permitida, lazy, com width/height, todas para /images, selo honesto (${gp.join('; ') || 'ok'})`, gp.length === 0)

// ─── mutantes (cada um mostra o motivo do vermelho) ──────────────────────────
const H = HTML['false/false']
const mut = (label, problems) => checa(`(M) ${label} → vermelho [${problems.join('; ')}]`, problems.length > 0)
mut('M1 banner Business volta à home', sourceProblems(LAND.replace('<HomeAuthModal signedIn', '<AgencyVolumeBridge entry="home" />\n<HomeAuthModal signedIn')))
mut('M2 bloco "full toolkit" volta', sourceProblems(LAND.replace('<HomeImageGallery />', '<HomeImageGallery /><section className="home-create"><h2>Start with the full toolkit</h2></section>')))
mut('M3 seção de empresas volta (fonte)', sourceProblems(LAND.replace('<HomeImageGallery />', '<HomeImageGallery />{businessShowcase}')))
mut('M3b seção de empresas volta (render)', homeRenderProblems(H + '<section class="home-business-showcase"><h2>Videos for your business.</h2></section>', false))
mut('M4 imagem de fora da pasta permitida', galleryRenderProblems(GHTML.replace('src="/home-images/apple.webp"', 'src="https://example.com/x.webp"')))
mut('M5 galeria com 19 imagens', fileProblems(LIST.slice(0, 19), fsRead, () => LIST.slice(0, 19).map((i) => i.file), fsSize)) // KINEO-HOME-REMODELA-2010
mut('M6 arquivo acima de 150 KB', fileProblems(LIST, fsRead, fsList, (f) => (f === 'apple.webp' ? 200 * 1024 : fsSize(f))))
// KINEO-ESCONDE-ADS-3011 [dono 30/11 15:30] — reancorado: o Product Ads tem agora duas travas (menu focado e ADS_VISIVEL) e o UGC Ads se
// esconde dentro do próprio componente; o mutante abre as duas travas do Product Ads e põe no lugar do UGC um link de verdade ao /ai-ugc-ads.
for (const [label, gate, open] of [
  ['Product Ads', "!FOCUSED_PRODUCT_NAV_2511 && ADS_VISIVEL && <Link href={createEntryHref('ads'", "true && <Link href={createEntryHref('ads'"],
  ['UGC Ads', '!FOCUSED_PRODUCT_NAV_2511 && <NavUgcAdsLink ', 'true && <Link href="/ai-ugc-ads" '],
]) {
  checa(`(M7) âncora do mutante ${label} existe no fonte`, rd('app/KineoLanding.tsx').includes(gate))
  const mutant = renderHome({}, source => source.replaceAll(gate, open))
  const problems = homeRenderProblems(mutant, false)
  for (const surface of ['desktop', 'celular']) {
    checa(`(M7) ${label} volta ao menu ${surface}`, problems.some(p => p.startsWith(`menu do topo mudou (${surface})`)))
  }
}
// A remoção ou troca de ordem em apenas um menu tem de reprovar exatamente aquele menu.
const mobileStart = H.indexOf('id="mobile-nav-menu"')
for (const [surface, start, end] of [['desktop', 0, mobileStart], ['celular', mobileStart, H.length]]) {
  const markup = H.slice(start, end)
  for (const [label, changed] of [
    ['retirar Pricing', markup.replace('data-nav-item="pricing"', '')],
    ['trocar Cartoon e Recreate', markup.replace(/data-nav-item="more:(cartoon|recreate)"/g, (_, item) =>
      item === 'cartoon' ? 'data-nav-item="more:recreate"' : 'data-nav-item="more:cartoon"')],
  ]) {
    const problems = homeRenderProblems(H.slice(0, start) + changed + H.slice(end), false)
    checa(`(M7) ${surface}: ${label}`, problems.length === 1 && problems[0].startsWith(`menu do topo mudou (${surface})`))
  }
}
{ // KINEO-ESCONDE-CLIP-RECREATE-3011 — religando o Recreate (o que o interruptor faz), o menu volta à ordem aprovada, nos dois menus
  const GUARDA = '{RECREATE_VISIVEL && <Link href={RECREATE_MENU_HREF}'
  const trocas = rd('app/KineoLanding.tsx').split(GUARDA).length - 1 // o render lê o arquivo mais de uma vez: conta no fonte
  const religado = renderHome({ initialUser: null }, source => source.replaceAll(GUARDA, '{true && <Link href={RECREATE_MENU_HREF}'))
  const problems = homeRenderProblems(religado, false, true, false, NAV_ITEMS_LIGADO)
  checa(`(M7r) Recreate religado volta ao lugar aprovado no desktop e no celular (${trocas} trocas; ${problems.join('; ') || 'ok'})`, trocas === 2 && problems.length === 0)
}
mut('M8 Log in perde o modal', homeRenderProblems(H.split('data-auth-modal="login"').join(''), false))
for (const [surface, source] of [['desktop', 'nav'], ['celular', 'nav-mobile']]) {
  const href = `href="/create/film?utm_source=${source}&amp;intent_campaign=studio_simple"`
  for (const [label, replacement] of [['cadastro cedo', `href="/signup?utm_source=${source}"`], ['modal no editor', 'data-auth-modal="signup" ' + href]]) {
    const changed = H.replace(href, replacement)
    const problems = homeRenderProblems(changed, false)
    checa(`(M14) ${surface}: ${label}`, changed !== H && problems.length === 1 && problems[0] === `destino ou modal do CTA mudou (${surface})`)
  }
}
mut('M9 foto da galeria volta ao endereço antigo', galleryRenderProblems(GHTML.split('href="/create/image?engine=nanobanana"').join('href="/images"')))
mut('M10 imagem sem procedência da casa', fileProblems([...LIST.slice(0, 13), { file: 'cliente.webp', w: 640, h: 1146, alt: 'customer upload photo' }], fsRead, fsList, fsSize))
mut('M11 galeria passa a alegar cliente', galleryRenderProblems(GHTML.replace('Made with Kineo Images', 'Our clients made this · Made with Kineo Images')))
mut('M12 galeria sai de More tools (fonte)', sourceProblems(LAND.replace('        <HomeImageGallery />', '').replace('<HomeAuthModal signedIn', '<HomeImageGallery />\n<HomeAuthModal signedIn')))
mut('M13 modal de login desmontado (fonte)', sourceProblems(LAND.replace('<HomeAuthModal signedIn={isSignedIn} />', '')))

console.log(`\n${okc} verificações ok, ${fail} falhas`)
process.exit(fail ? 1 : 0)
