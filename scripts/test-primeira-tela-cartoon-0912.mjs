// Guardião offline VOLTA PRIMEIRA-TELA-CARTOON-0912 (#8 da auditoria 09/12, molde Salvia 75ef6df68):
// Prova via render real + página completa + handoff + 6 mutantes:
//   R1: No molde da home (75ef6df68), a 1ª tela (`.nc-hero`) vem logo no topo da página `/free-ai-shorts/cartoon`
//       (ANTES de `ChatgptCitaAnswer0712` e de `.nc-below`) e contém:
//       - filme 3D ao fundo (`niche-cartoon-bg` com `raposa-lanterna.mp4`),
//       - `<h1>AI 3D Cartoon Shorts Generator</h1>` + promessa em 1 linha (`data-cartoon-opening-promise`),
//       - caixa de ideia (`#niche-cartoon-idea`) + botão grátis `Make my free cartoon-style film →` (país elegível).
//   R2: Planos e editor pago ("See Cartoon plans →", "Open the paid Cartoon editor →") ficam abaixo (`.nc-below`),
//       NÃO substituem o botão grátis dentro de `.nc-hero` para país elegível.
//   R3: Clique abre `/create/film` com `look=animated3d` na URL e no `saveGuestFilmDraft` (`restoreFilm(...).look === 'animated3d'`).
//   R4: SSR neutro e país pago não prometem grátis; texto citado/FAQ/JSON-LD da página preservados; zero preço literal e zero H3.
//   R5: 6 mutantes mortos. Zero rede, zero banco, zero gasto.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { setImmediate } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader, read } = require('../docs/recreate-0911/test-recreate.cjs')

const OFFER = 'app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx'
const PAGE = 'app/free-ai-shorts/[niche]/page.tsx'
const example = { id: 'raposa-lanterna', title: 'Fox and the lantern', poster: '/posters/galeria/raposa-lanterna.webp', video: '/previews/galeria/raposa-lanterna.mp4' }
const ideas = ['3D animated short: A tiny dinosaur hears music at bedtime.']

function storage() {
  const m = new Map()
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
}

function descend(node, pred) {
  if (!React.isValidElement(node)) return undefined
  if (pred(node)) return node
  return React.Children.toArray(node.props.children).map(c => descend(c, pred)).find(Boolean)
}

async function mount(geoResponse, overrides = {}) {
  let idx = 0
  const states = []
  const actions = []
  let didMount = false
  const effects = []
  globalThis.sessionStorage = storage()
  globalThis.localStorage = storage()
  globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { assign: href => actions.push(new URL(href, 'https://example.invalid')) } }
  globalThis.fetch = async () => ({ ok: geoResponse !== null, json: async () => geoResponse })
  const load = loader({
    react: {
      ...React,
      useRef: init => states[idx++] ??= { current: init },
      useState: init => {
        const i = idx++
        if (!Object.hasOwn(states, i)) states[i] = init
        return [states[i], v => { states[i] = v }]
      },
      useLayoutEffect: fn => { if (!didMount) effects.push(fn) }, useEffect: fn => { if (!didMount) effects.push(fn) },
    },
    '@/lib/analytics': { editorSignupAttribution: () => new URLSearchParams('utm_source=chatgpt'), trackEvent() {} },
    '@/components/AccountActorContext': { useAccountActor: () => null },
  }, overrides)
  const draw = () => {
    idx = 0
    return load(OFFER).default({
      ideas,
      example,
      heading: React.createElement('h1', { id: 'cartoon-hero-title' }, 'AI 3D Cartoon Shorts Generator'),
    })
  }
  const ssr = renderToStaticMarkup(draw())
  didMount = true
  effects.forEach(fn => fn())
  await setImmediate()
  return { load, draw, ssr, html: () => renderToStaticMarkup(draw()), actions }
}

function renderFullPage(overrides = {}) {
  const plain = ({ children }) => React.createElement('div', null, children)
  const load = loader({
    '@/lib/analytics': {},
    '@/components/AccountActorContext': { useAccountActor: () => null },
    'next/link': ({ children, ...props }) => React.createElement('a', props, children),
    'next/navigation': { notFound: () => { throw new Error('404') } },
    '@/components/Footer': plain,
    '@/components/seo/BuyerQuestions2111': { BuyerBatch2Lead: plain, BuyerBatch2Details: plain },
    '@/components/seo/TrafficCitation2310': { CitationDirectAnswer: plain, CitationDetails: plain },
    '@/components/NicheHouseFilm': plain,
    '@/components/BuyCreatorCta': plain,
    '@/components/OrganicCtaLink': ({ children, href }) => React.createElement('a', { href }, children),
    '@/components/seo/PaginaClara': {
      PaginaClaraTopo: () => React.createElement('nav', { 'data-pagina-clara': 'topo' }, 'Nav'),
      PaginaClaraCards: plain,
      PaginaClaraVitrine: plain,
    },
    '@/app/youtube-shorts-from-topic/TopicGeneratorForm': plain,
  }, overrides)
  return renderToStaticMarkup(load(PAGE).default({ params: { niche: 'cartoon' } }))
}

async function verify(overrides = {}) {
  const src = overrides[OFFER] ?? read(OFFER)
  const codeNoComments = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

  // R4: Zero preço literal, zero H3
  assert.doesNotMatch(codeNoComments, /\$\d|\bR\$\s*\d/, 'R4 sem preço literal')
  assert.doesNotMatch(codeNoComments, /MiniMax|H3\b/i, 'R4 sem promessa de MiniMax H3')

  // R1 (página inteira): topo -> .nc-hero com <h1> e caixa -> .nc-below -> ChatgptCitaAnswer0712 -> FAQ/JSON-LD
  const pageHtml = renderFullPage(overrides)
  const topoIdx = pageHtml.indexOf('data-pagina-clara="topo"')
  // A página abre com a primeira tela da home (AberturaDaPagina); o `.nc-hero` sem `cenas` continua sendo o do componente sozinho.
  const heroIdx = pageHtml.indexOf('data-cena="home"')
  const h1Idx = pageHtml.indexOf('<h1 id="cartoon-hero-title">AI 3D Cartoon Shorts Generator</h1>')
  const composerIdx = pageHtml.indexOf('id="niche-cartoon-idea"')
  const belowIdx = pageHtml.indexOf('class="nc-below"')
  const citaIdx = pageHtml.indexOf('data-kineo="chatgpt-cita-0712"')
  assert.ok(topoIdx > 0 && heroIdx > topoIdx, 'R1 a abertura vem logo após o topo da página')
  assert.ok(h1Idx > heroIdx && composerIdx > h1Idx && belowIdx > composerIdx, 'R1 ordem: H1 -> caixa acima da dobra -> planos abaixo')
  assert.ok(citaIdx > heroIdx && citaIdx > belowIdx, 'R1 ChatgptCitaAnswer0712 preservado depois da dobra')
  assert.ok(pageHtml.includes('"@type":"FAQPage"'), 'R4 JSON-LD FAQPage preservado')
  assert.ok(pageHtml.includes('Generating in the Cartoon editor uses paid plan credits.'), 'R4 texto citado preservado')

  // R1 + R2 + R3: País elegível
  const eligible = await mount({ first_film_country_eligible: true, settlement_currency: 'usd' }, overrides)
  const html = eligible.html()
  const heroHtml = html.slice(html.indexOf('<section class="niche-cartoon nc-hero"'), html.indexOf('<div class="nc-below"'))
  const belowHtml = html.slice(html.indexOf('<div class="nc-below"'))

  assert.ok(heroHtml.includes('<h1 id="cartoon-hero-title">AI 3D Cartoon Shorts Generator</h1>'), 'R1 H1 dentro de .nc-hero')
  assert.ok(heroHtml.includes('data-cartoon-opening-promise='), 'R1 promessa em 1 linha dentro de .nc-hero')
  assert.ok(heroHtml.includes('class="niche-cartoon-bg"') && heroHtml.includes(example.video), 'R1 vídeo 3D ao fundo dentro de .nc-hero')
  assert.ok(heroHtml.includes('id="niche-cartoon-idea"'), 'R1 caixa de ideia dentro de .nc-hero')
  assert.ok(heroHtml.includes('Your first 15 s is free as a cartoon-style film; the full Cartoon editor is on paid plans.'), 'R1 frase honesta dentro de .nc-hero')
  assert.ok(heroHtml.includes('Make my free cartoon-style film'), 'R1 botão grátis dentro de .nc-hero')
  assert.equal(heroHtml.includes('See Cartoon plans'), false, 'R2 See Cartoon plans fora de .nc-hero em país elegível')
  assert.equal(heroHtml.includes('Open the paid Cartoon editor'), false, 'R2 Open the paid Cartoon editor fora de .nc-hero')
  assert.ok(belowHtml.includes('See Cartoon plans') && belowHtml.includes('Open the paid Cartoon editor'), 'R2 planos e editor pago na dobra abaixo')

  const textarea = descend(eligible.draw(), n => n.type === 'textarea')
  textarea.props.onChange({ currentTarget: { value: 'A fox finds a glowing lantern in a snowy forest.' } })
  const cta = descend(eligible.draw(), n => n.type === 'a' && n.props['data-cartoon-film-cta'] !== undefined)
  assert.ok(cta, 'R3 CTA de Film presente')
  const staticUrl = new URL(cta.props.href, 'https://example.invalid')
  assert.equal(staticUrl.pathname, '/create/film')
  assert.equal(staticUrl.searchParams.get('look'), 'animated3d', 'R3 href leva look=animated3d')
  assert.equal(staticUrl.searchParams.get('duration'), '15', 'R3 href leva duration=15')

  let prevented = false
  cta.props.onClick({ preventDefault() { prevented = true } })
  assert.equal(prevented, true)
  const navUrl = eligible.actions.at(-1)
  assert.ok(navUrl, 'R3 navegação acionada')
  assert.equal(navUrl.pathname, '/create/film')
  assert.equal(navUrl.searchParams.get('look'), 'animated3d', 'R3 destino leva look=animated3d')

  const pub = eligible.load('lib/create/publicEditor')
  const restored = pub.restoreFilm(navUrl.searchParams.get('draft'))
  assert.ok(restored, 'R3 rascunho restaurado')
  assert.equal(restored.look, 'animated3d', 'R3 rascunho preserva look=animated3d')
  assert.equal(pub.filmEntry(Object.fromEntries(navUrl.searchParams), true, true).look, 'animated3d', 'R3 filmEntry lê look=animated3d')

  // R4: SSR neutro e país pago não prometem grátis
  assert.equal(eligible.ssr.includes('Make my free cartoon-style film'), false, 'R4 SSR não promete grátis')
  assert.match(eligible.ssr, /Free first film, no card: a complete narrated Short with AI scenes, voiceover, captions and music \(\d+-second, watermarked\) in supported countries\./, 'R4 oferta regional no primeiro parágrafo SSR')
  assert.equal(eligible.ssr.includes('is free as a cartoon-style film'), false, 'R4 SSR não mostra frase grátis')
  assert.ok(eligible.ssr.includes('id="niche-cartoon-idea"'), 'R1 SSR já traz a caixa de ideia no HTML inicial')

  const paid = await mount({ first_film_country_eligible: false, settlement_currency: 'usd' }, overrides)
  const paidHtml = paid.html()
  assert.equal(paidHtml.includes('Make my free cartoon-style film'), false, 'R4 país pago não exibe CTA grátis')
  assert.equal(paidHtml.includes('is free as a cartoon-style film'), false, 'R4 país pago não exibe frase grátis')
}

await verify()

function sub(file, from, to) {
  const s = read(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `anchor único em ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const MUTANTS = [
  ['M1 remove look=animated3d do href -> falha R3', sub(OFFER, "q.set('look', 'animated3d')", '')],
  ['M2 remove look: animated3d do rascunho -> falha R3', sub(OFFER, "{ look: 'animated3d' as const }", '{}')],
  ['M3 volta rótulo para Try my first film -> falha R1', sub(OFFER, "'Make my free cartoon-style film →'", "'Try my first film →'")],
  ['M4 põe See Cartoon plans dentro de .nc-hero em país elegível -> falha R2', sub(OFFER, '<div className="nc-composer-row">', '<div className="nc-composer-row"><a href="#plans">See Cartoon plans</a>')],
  ['M5 vaza preço literal $9 -> falha R4', sub(OFFER, 'Open the paid Cartoon editor →', 'Open the paid Cartoon editor ($9) →')],
  ['M6 suprime a resposta citável após a dobra -> falha R1', sub(PAGE, '{isCartoon && <ChatgptCitaAnswer0712', '{false && <ChatgptCitaAnswer0712')],
]

for (const [label, rep] of MUTANTS) {
  let caught = false
  try {
    await verify(rep)
  } catch {
    caught = true
  }
  assert.equal(caught, true, `mutante deveria falhar: ${label}`)
  console.log('PASS mutante · ' + label)
}

console.log(`PASS test-primeira-tela-cartoon-0912 · R1–R4 + ${MUTANTS.length}/${MUTANTS.length} mutantes mortos`)
