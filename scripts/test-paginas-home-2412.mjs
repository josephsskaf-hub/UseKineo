// Páginas de busca no desenho da home: a moldura, a de desenho, a de quanto pagam os Shorts,
// a do jeito mais barato e a de texto para vídeo.
// Sem rede e sem navegador: monta as páginas como o servidor e lê o HTML.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import { createRequire } from 'node:module'
const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')

const CARTOON = 'app/free-ai-shorts/[niche]/page.tsx'
const PAY = 'app/how-much-do-youtube-shorts-pay/page.tsx'
const CHEAP = 'app/cheapest-ai-shorts-maker/page.tsx'
const TEXT = 'app/ai-video-generator/for/[slug]/page.tsx'
const TRECHOS = 'components/seo/TrechosDaCasa.tsx'
const plain = ({ children }) => React.createElement('div', null, children)
const mocks = {
  'components/Footer.tsx': { __esModule: true, default: plain },
  'components/OrganicCtaLink.tsx': { __esModule: true, default: ({ children, ...rest }) => React.createElement('a', rest, children) },
  'app/shorts-money-calculator/CalculatorClient.tsx': { __esModule: true, default: () => React.createElement('div', null, 'calc') },
  'components/homeZero/TopoZero.tsx': { __esModule: true, default: ({ acao }) => React.createElement('nav', null, acao ? React.createElement('a', { href: acao.href }, acao.label) : 'Create') },
  'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: ['horror'] },
  'components/home/HomePortasCelular.tsx': { __esModule: true, default: () => null },
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} },
  'lib/supabase/client.ts': { createClient() { throw new Error('SSR must not request auth') } },
}
const load = offlineModules({
  mocks,
  replacements: { 'lib/gptHandoff.ts': source('lib/gptHandoff.ts').replace("import { createHash } from 'node:crypto'", "const createHash = () => { throw new Error('Hash outside SSR') }") },
})
const mount = (file, props) => renderToStaticMarkup(React.createElement(load(file).default, props))
const cartoon = mount(CARTOON, { params: { niche: 'cartoon' } })
const pay = mount(PAY)
const cheap = mount(CHEAP)
const text = mount(TEXT, { params: { slug: 'text-to-video' } })
const story = mount(TEXT, { params: { slug: 'story-videos' } })

for (const [name, html, folds] of [['cartoon', cartoon, 8], ['pay', pay, 8], ['cheap', cheap, 6], ['text', text, 5]]) {
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${name}: um H1`)
  assert.ok(html.includes('data-pagina-clara="topo"'), `${name}: barra da home`)
  assert.equal((html.match(/class="hz-abre"/g) || []).length, 1, `${name}: a primeira tela da home`)
  assert.ok(html.includes('class="cena-fim"'), `${name}: cena de fecho`)
  // A pergunta fecha na tela, nunca no HTML: buscador e leitor de tela recebem o texto inteiro.
  assert.ok((html.match(/<details class="cena-dobra"><summary>/g) || []).length >= folds, `${name}: perguntas em details`)
  for (const faq of [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).filter(x => x['@type'] === 'FAQPage')) {
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, '').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('’', "'")
    for (const q of faq.mainEntity) assert.ok(text.includes(q.acceptedAnswer.text.replaceAll('’', "'")), `${name}: resposta visível ${q.name}`)
  }
  // Todo arquivo de mídia da casa citado pela página existe.
  for (const [, file] of html.matchAll(/(?:src|poster|srcSet)="(\/home-zero\/[^"]+)"/g)) assert.ok(fs.existsSync('public' + file), `${name}: falta ${file}`)
}
for (const id of ['cartoon-idea', 'cartoon-plans', 'why-cartoon-shorts', 'lumi-series']) assert.equal(cartoon.split(`id="${id}"`).length, 2, `âncora única #${id}`)
assert.ok(cartoon.includes('href="#cartoon-idea"') && pay.includes('href="#payout-start-a-short-input"') && pay.includes('id="payout-start-a-short"'))

// Primeira tela: a da home. Título pequeno e uma frase no vidro, a frase da cena na caixa vazia, um botão, as abas e as quatro
// miniaturas. Oferta com preço, planos e textos longos ficam depois da dobra, no mesmo HTML para todo mundo.
const palavras = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript>[\s\S]*?<\/noscript>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const abertura = html => html.slice(html.indexOf('<div class="cena-home'), Math.min(...['class="cena-bloco', 'class="nc-below"'].map(c => html.indexOf(c)).filter(n => n > 0)))
const { CENAS_ZERO, cenaZero } = load('lib/home/homeZeroCenas.ts')
const FREE = load('lib/home/twoDoorsShowcase.ts').SHOWCASE_FREE_FILM_LINE
const cost = s => load('lib/credits/vitrine2701.ts').creditCostForDuration('cinematic_ai', true, s) // KINEO-CREDITO-POR-SEGUNDO-2612 — o preço de quem chega no dia em que o teste roda
const { SERIES_DA_ABERTURA, custoDaSerie } = load('lib/seo/serieDaAbertura.ts')
// Cada página abre com uma cena só dela; as outras da aba seguem na ordem da home.
const ABRE = { cartoon: 'raposinha', pay: 'baleia', cheap: 'cao', text: 'carro' }
assert.equal(new Set(Object.values(ABRE)).size, 4)
const SERIE = { cartoon: SERIES_DA_ABERTURA.raposinha, pay: SERIES_DA_ABERTURA.dinheiro }
for (const [name, html, tipo, ancora, campanha] of [['cartoon', cartoon, 'cartoon', null, null], ['pay', pay, 'film', 'payout-start-a-short', 'conv3012_how-much-do-youtube-shorts-pay'], ['cheap', cheap, 'film', 'try-costed-workflow', 'push77_short_cost_calculator'], ['text', text, 'film', null, null]]) {
  const hero = abertura(html), daAba = CENAS_ZERO.filter(c => c.tipo === tipo), abre = daAba.findIndex(c => c.nome === ABRE[name]), cenas = [...daAba.slice(abre), ...daAba.slice(0, abre)], serie = SERIE[name]
  assert.ok(hero.length > 1500 && html.indexOf('<div class="cena-home') < html.indexOf('<h1'), `${name}: a abertura vem primeiro`)
  const [, titulo] = hero.match(/aria-labelledby="([\w-]+)"/)
  assert.ok(hero.includes(`<h1 id="${titulo}">`) && !/<h1[^>]*hz-leitor/.test(hero), `${name}: título visível`)
  assert.equal((hero.match(/class="[^"]*cena-lead"/g) || []).length, 1, `${name}: uma frase`)
  assert.equal((html.match(/<form\b/g) || []).length, 1, `${name}: uma caixa só`)
  if (name === 'pay') assert.match(hero, /<textarea [^>]*required=""[^>]*>The small bank fee most people never notice\.<\/textarea>/)
  else assert.match(hero, /<textarea [^>]*required=""[^>]*><\/textarea>/, `${name}: caixa vazia, e sem o navegador pronto ela não envia vazia`)
  assert.ok(hero.includes((serie ?? cenas)[0].frase) && hero.includes(`data-id="${ABRE[name]}"`), `${name}: abre na cena dela`)
  assert.equal([...hero.matchAll(/<button type="button" data-id="(\w+)"/g)].map(m => m[1]).join(), serie ? '' : cenas.map(c => c.nome).join(), `${name}: as miniaturas da home`)
  assert.ok(hero.includes(`data-kind="${tipo}" aria-pressed="true"`), `${name}: aba certa`)
  assert.ok(palavras(hero).includes(name === 'pay' ? 'Start my Short' : 'Generate video') && palavras(hero).includes('Watch') === (name !== 'pay') && hero.includes(FREE), `${name}: botão, prévia e a linha do filme grátis`)
  // A série: três cartas com o número e a frase; a primeira é a que abre a página, e o custo sai do código.
  assert.deepEqual([...hero.matchAll(/<button type="button" data-episode="(\d)" aria-pressed="(\w+)">.*?<span><small>(.*?)<\/small>(.*?)<\/span>/g)].map(m => m.slice(1).join('|')).join(),
    (serie ?? []).map((e, i) => `${i + 1}|${name !== 'pay' && i === 0}|${name === 'pay' ? 'Idea' : 'Episode'} ${i + 1}|${e.frase}`).join(), `${name}: episódios`)
  assert.equal(hero.includes(custoDaSerie(true)) && custoDaSerie(true).includes(` ${cost(15)} credits`), Boolean(serie) && name !== 'pay', `${name}: custo dos outros episódios`)
  assert.doesNotMatch(palavras(hero), /\$\s?\d+(?!\.0|\.1)|See plans|pricing|watermark/i, `${name}: oferta fora da abertura`)
  assert.ok(palavras(hero.replace(/<select[^>]*>[\s\S]*?<\/select>/g, '')).length < (serie ? 640 : 420), `${name}: pouca palavra na primeira tela (${palavras(hero).length})`)
  assert.equal(hero.includes('>Use my script<'), ['cartoon', 'cheap', 'text'].includes(name), `${name}: a porta do roteiro pronto`)
  if (ancora) assert.ok(hero.includes(`class="hz-ideia" id="${ancora}"`) && hero.includes('action="/api/citations/film-entry"') && hero.includes(`name="intent_campaign" value="${campanha}"`), `${name}: âncora, destino e origem de antes`)
}
// Toque antes da hidratação. A ideia só pode viajar no corpo do formulário.
{
  const form = abertura(cartoon).match(/<form\b[\s\S]*?<\/form>/)?.[0] ?? ''
  assert.match(form, /^<form(?=[^>]* action="\/create\/film")(?=[^>]* method="post")(?=[^>]* enctype="multipart\/form-data")/i)
  const field = form.match(/<textarea\b[^>]* name="([^"]+)"/)?.[1]
  assert.equal(field, 'prompt')
  const typed = 'Lumi finds a blue key.\nA ponte se abre 🌙'
  const data = new FormData()
  data.set(field, typed)
  for (const [, name, value] of form.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)) data.append(name, value)
  const { acceptFilmPost, postedFilm } = loader()('lib/create/filmForm')
  const req = new Request('https://kineo.test/create/film', {
    method: 'POST', headers: { origin: 'https://kineo.test', host: 'kineo.test' }, body: data,
  })
  assert.equal(await acceptFilmPost(req), null)
  const posted = postedFilm(req.headers)
  assert.equal(posted.intent_campaign, 'push63_niche_cartoon')
  const entry = load('lib/create/publicEditor.ts').filmEntry(posted, true, false)
  assert.deepEqual([entry.text, entry.look, entry.duration, entry.verbatim], [typed, 'animated3d', load('lib/freeTierOffer.ts').TRIAL_FREE_FILM_SECONDS, false])
}
// Cada episódio é uma ideia inteira, com imagem nossa ou só texto, e sem promessa de ganho nem de série automática.
for (const [nome, serie] of Object.entries(SERIES_DA_ABERTURA)) {
  assert.equal(new Set(serie.map(e => e.frase)).size, 3, nome)
  for (const e of serie) {
    assert.ok(e.frase.length <= 56 && (CENAS_ZERO.includes(e.cena) || (e === SERIE.pay[0] && e.cena === cenaZero('baleia'))) && e.cena.pronto, e.frase)
    assert.doesNotMatch(e.frase, /\$|\d|earn (?:money|more)|make money|income|profit|views|auto|schedul|every day/i)
    if (e.imagem) assert.ok(fs.existsSync('public' + e.imagem), e.imagem)
  }
}
assert.ok(SERIES_DA_ABERTURA.raposinha.every(e => e.imagem && e.cena.nome === 'raposinha' && /little fox/.test(e.frase)), 'mesmo personagem nos três')
assert.match(custoDaSerie(false, 35), new RegExp(`^Each 35-second episode uses ${cost(35)} credits\\.$`))
// A home usa o mesmo palco e não recebe nada das páginas.
{
  const casa = renderToStaticMarkup(React.createElement(load('components/homeZero/Abertura.tsx').default, { signedIn: false, play() {} }))
  assert.ok(casa.includes('<h1 class="hz-leitor" id="hz-titulo">') && casa.includes('class="hz-ideia" data-home-idea-box=""') && /<form(?=[^>]* action="\/create\/film")(?=[^>]* method="post")(?=[^>]* enctype="multipart\/form-data")[^>]*><label class="hz-leitor" for="edition-idea">/i.test(casa))
  // Os dois campos com nome são da própria home: o texto e a origem, para quem aperta antes de a página carregar.
  assert.deepEqual([...casa.matchAll(/ name="([^"]+)"/g)].map(m => m[1]), ['prompt', 'intent_campaign'])
  assert.ok(/<textarea id="edition-idea"[^>]* placeholder=/.test(casa) && casa.includes('value="home_card"') && !/cena-(?!roteiro)/.test(casa) && casa.includes('>Use my script<'), 'home sem nada das páginas')
  assert.ok(!/data-episode|hz-serie|hz-custo/.test(casa), 'home sem a série')
}

// O envio de cada caixa: vazia, segue a frase da cena; escrita, segue o texto; na aba Cartoon, o editor abre com o visual de desenho.
const naTela = (nome, pronto = true) => { const cena = CENAS_ZERO.find(c => c.nome === nome); return { cena, frase: cena.frase, indice: 1, pronto } }
function monta(arquivo, props, { ligado = true } = {}) {
  const estados = [], efeitos = [], eventos = [], idas = [], guarda = new Map()
  let n = 0, montou = false
  const react = { ...React, useContext: context => context._currentValue, useRef: v => ({ current: v }), useEffect: f => { if (!montou) efeitos.push(f) },
    useState: v => { const k = n++; if (!(k in estados)) estados[k] = v; return [estados[k], x => { estados[k] = typeof x === 'function' ? x(estados[k]) : x }] } }
  globalThis.sessionStorage = globalThis.localStorage = { getItem: k => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, v), removeItem: k => guarda.delete(k) }
  globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { pathname: '/tool', assign: u => idas.push(new URL(u, 'https://example.invalid')) } }
  globalThis.fetch = async () => ({ ok: true, json: async () => props.geo ?? null })
  const local = loader({ react, '@/components/AccountActorContext': { useAccountActor: () => null },
    '@/lib/analytics': { trackEvent: (nome, d) => eventos.push([nome, d]), trackClosedEvent() {}, rememberSignupCampaign() {}, editorSignupAttribution: () => new URLSearchParams('utm_source=chatgpt.com') } })
  const desenha = () => { n = 0; return local(arquivo).default(props) }
  desenha(); montou = true
  if (ligado) efeitos.forEach(f => f())
  return { desenha, eventos, idas, rascunho: () => local('lib/create/publicEditor').restoreFilm(idas.at(-1).searchParams.get('draft'), false, null), local }
}
const toque = () => { const e = { parado: false, preventDefault() { e.parado = true } }; return e }
{
  const tela = monta('app/youtube-shorts-from-topic/TopicGeneratorForm.tsx', { reviewInStudio: true, scriptMode: 'ai', campaign: 'starter_shorts_pay', source: 'starter_shorts_pay', placement: 'article_intro_2411', examples: [], desenha: caixa => caixa })
  const campos = c => [...renderToStaticMarkup(React.createElement('form', null, c.escondidos)).matchAll(/name="(\w+)" value="([^"]*)"/g)].map(m => m.slice(1).join('='))
  let c = tela.desenha()(naTela('capitao'))
  assert.ok(c.nome === undefined && campos(c).includes('prompt=' + naTela('capitao').frase) && !campos(c).some(x => x.startsWith('look=')), 'vazia: a frase da cena')
  c.aoEnviar(toque())
  assert.deepEqual(tela.eventos.map(e => [e[0], e[1].source, e[1].placement, e[1].example_index]), [['organic_topic_submitted', 'starter_shorts_pay', 'article_intro_2411', 1], ['organic_cta_clicked', 'starter_shorts_pay', 'article_intro_2411', 1]], 'mesma origem e mesmo lugar de medição')
  c = tela.desenha()({ ...naTela('capitao'), frase: SERIE.pay[1].frase, episodio: 2 })
  assert.ok(campos(c).includes('prompt=' + SERIE.pay[1].frase)); c.aoEnviar(toque()); assert.equal(tela.eventos.at(-1)[1].episode, 2, 'o episódio escolhido entra na medição')
  assert.ok(campos(tela.desenha()(naTela('robo'))).includes('look=animated3d'), 'aba Cartoon leva o visual de desenho')
  c.muda('A baker finds a door behind the oven')
  c = tela.desenha()(naTela('capitao'))
  assert.ok(c.nome === 'prompt' && !campos(c).some(x => x.startsWith('prompt=')), 'escrita: vai o que a pessoa escreveu')
  c.aoEnviar(toque()); assert.equal('example_index' in tela.eventos.at(-1)[1], false)
  c.muda('')
  assert.equal(tela.desenha()(naTela('capitao'), true).nome, 'prompt', 'roteiro pronto: a frase da cena não vale')
  assert.equal(tela.desenha()(naTela('capitao', false)).nome, 'prompt', 'antes de a página acordar, vai o campo')
}
{
  const tela = monta('components/seo/ArrivalIdeaForm.tsx', { signupHref: '/signup', campaign: 'intent_text-to-video', example: 'Um', scriptExample: 'Dois', scriptShortcut: true, desenha: (caixa, modo) => ({ caixa, modo }) })
  tela.desenha().caixa(naTela('capitao')).aoEnviar(toque())
  assert.equal(tela.idas[0].pathname, '/create/film'); assert.equal(tela.idas[0].searchParams.get('intent_campaign'), 'intent_text-to-video'); assert.equal(tela.idas[0].searchParams.get('utm_source'), 'chatgpt.com')
  assert.deepEqual([tela.rascunho().text, tela.rascunho().look, tela.idas[0].searchParams.get('look')], [naTela('capitao').frase, undefined, null])
  tela.desenha().caixa(naTela('robo')).aoEnviar(toque())
  assert.deepEqual([tela.rascunho().text, tela.rascunho().look, tela.idas[1].searchParams.get('look')], [naTela('robo').frase, 'animated3d', 'animated3d'])
  tela.desenha().modo.troca()
  const roteiro = tela.desenha().caixa(naTela('capitao'))
  assert.ok(roteiro.exige && roteiro.dica); roteiro.aoEnviar(toque()); assert.equal(tela.idas.length, 2, 'roteiro vazio não segue')
  roteiro.muda('The lighthouse blinked twice.'); tela.desenha().caixa(naTela('capitao')).aoEnviar(toque())
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual([tela.rascunho().text, tela.rascunho().verbatim], ['The lighthouse blinked twice.', true])
}
for (const [geo, nome, caminho, look] of [[true, 'robo', '/create/film', 'animated3d'], [true, 'capitao', '/create/film', null], [false, 'robo', '/create/cartoon', null], [false, 'capitao', '/create/film', null]]) {
  const tela = monta('app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx', { cenas: true, ideas: ['x'], example: { id: 'raposa-lanterna', title: 't', poster: '/p.webp', video: '/v.mp4' }, geo: { first_film_country_eligible: geo, settlement_currency: 'usd' } })
  await new Promise(r => setImmediate(r))
  const caixa = React.Children.toArray(tela.desenha().props.children).find(x => x.props.caixa).props.caixa(naTela(nome))
  assert.equal(caixa.gratis, geo, 'a linha do filme grátis não aparece ao lado de um botão pago')
  caixa.aoEnviar(toque())
  const ida = tela.idas.at(-1)
  assert.deepEqual([ida.pathname, ida.searchParams.get('look'), ida.searchParams.get('intent_campaign')], [caminho, look, 'push63_niche_cartoon'])
  if (caminho === '/create/film') assert.equal(tela.rascunho().text, naTela(nome).frase)
  else assert.deepEqual((({ idea, character }) => [idea, character])(tela.local('lib/kidsCartoon/cartoonReturnDraft').readCartoonReturn(ida.searchParams.get('draft'), null)), [naTela(nome).frase, 'otto'], 'o personagem da cena segue com a frase dela')
}
{
  const rota = loader({ '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } }) },
    'next/server': { NextResponse: { json: (body, init) => ({ body, ...init, headers: new Headers() }), redirect: (url, status) => ({ url, status, headers: new Headers() }) } } })('app/api/citations/film-entry/route')
  const vai = async extra => (await rota.GET({ url: 'https://www.usekineo.com/api/citations/film-entry?prompt=A+baker&create_intent=trial_best&intent_campaign=starter_shorts_pay&script_mode=ai' + extra })).url
  assert.equal((await vai('&look=animated3d')).searchParams.get('look'), 'animated3d'); assert.equal((await vai('&look=animated3d')).pathname, '/create/film')
  assert.equal((await vai('')).searchParams.has('look'), false); assert.equal((await vai('&look=qualquer')).searchParams.has('look'), false)
}
assert.equal(cheap.split('id="try-costed-workflow"').length, 2, 'âncora única #try-costed-workflow')
assert.ok(text.indexOf('data-text-offer') > text.indexOf('type="submit"'), 'text: oferta depois do botão')
assert.ok(text.includes('data-arrival-film'), 'text: o filme do exemplo continua')
// O mesmo arquivo serve outros assuntos: eles ficam como estavam.
assert.ok(!story.includes('class="cena-filme"') && !/class="[^"]*cena-modos/.test(story) && story.includes('>Use my script<'), 'story-videos com atalho de roteiro')

// Cor: o mesmo seletor pega a cor do servidor (hex) e a do navegador (rgb).
const { CENA_STYLE_CSS: css } = load('components/seo/cenaStyle.ts')
for (const value of ['color:#0E1116', 'color: rgb(14, 17, 22)', 'background: rgb(10, 92, 255)']) assert.ok(css.includes(value), `cor ${value}`)
assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, 'chaves do CSS')
assert.doesNotMatch(css, /Georgia|--font-cinema|undefined|NaN/)

// Gancho do React atrás de `&&` muda de ordem quando a fileira entra na tela e derruba a página inteira.
const hookAfterAnd = file => /&&\s*use[A-Z]/.test(source(file))
for (const file of [TRECHOS, 'components/seo/FilmeDaCena.tsx', 'components/seo/MenuDaCena.tsx', 'components/seo/AberturaDaPagina.tsx', 'components/homeZero/Palco.tsx']) assert.equal(hookAfterAnd(file), false, `gancho condicional em ${file}`)

console.log('PASS páginas no desenho da home: moldura, H1, primeira tela da home, envio, perguntas no HTML, âncoras, mídia, cores e ganchos')
