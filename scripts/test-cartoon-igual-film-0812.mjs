#!/usr/bin/env node
// KINEO-CARTOON-IGUAL-FILM-0812 · KINEO-FILEIRA-VITRINE-0812 — guardião (dono 08/12 23:41: "Ou a gente traz um modelo mais sofisticado… só não
// gostei desses 4 vídeos" e "eu quero o fluxo dos cartoons igual ao fluxo dos vídeos normais").
//   V · a fileira "Try one" do Film: os 4 virais primeiro, depois os outros filmes da lista canônica, sem repetir; vira vitrine (trilho com encaixe
//       e setas) e o número de views/curtidas só aparece no cartão que tem post REAL em lib/home/cardSocialStats.ts.
//   U · "Use idea" só PREENCHE: no Film o clique no cartão não chama o Generate; no Cartoon não chama rede nenhuma (nem história, nem filme).
//   P · o Cartoon na caixa nova manda o MESMO pedido que a tela de sempre: mesmo corpo para /api/kids-cartoon/story e para
//       /api/generate-video-cinematic, pelos dois caminhos (ideia pronta e ideia escrita), com personagem, duração, língua e legenda trocados.
//   E · a casca é a do Film: mesmo título, mesma caixa (data-caixa-nova), mesmo botão com o custo da régua do servidor (kidsCartoonCost) e a
//       página leva o /create/cartoon a ela com as mesmas props de antes (regra da Cora, visitante, painel de venda, personagem e ideia de chegada).
//   C · [CEO 09/12] a fileira do Cartoon tem 4 cartões (os três de sempre + o lobinho aprovado da home, sem vídeo novo), cada um com o título
//       escrito sobre a imagem no estilo do Film, número só com post real e o MESMO botão "Use idea" em todos (também no escolhido).
//   M · mutantes: contador inventado, exemplo que gera, ideia pronta que vira texto, duração/legenda que não chegam ao pedido, custo fora da régua,
//       página sem a regra da Cora.
// Offline (docs/studio-na-moldura-1011/runtime.cjs: módulos reais transpilados, hooks emulados, rede como dublê). Rodar: npx tsx scripts/test-cartoon-igual-film-0812.mjs
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const R = require('../docs/studio-na-moldura-1011/runtime.cjs')
const { aba, React, read } = R
const lf = s => s.replace(/\r\n/g, '\n')
const src = (o, p) => lf(o[p] ?? read(p))
const VIRAIS = ['filme-veteranos', 'filme-navio-mais-rapido', 'filme-viking-america', 'filme-escudo-da-siberia']
const CASCA = 'components/create/CaixaNovaDoCartoon.tsx', CAIXA = 'components/create/CaixaDeCriar.tsx', TPL = 'components/kidsCartoon/KidsCartoonTemplate.tsx'
const PAGE = 'app/create/[tab]/page.tsx', STATS = 'lib/home/cardSocialStats.ts', CONTAGEM = 'components/create/ContagemSocial.tsx'
const GERA = ['/api/kids-cartoon/story', '/api/generate-video-cinematic', '/api/compose'] // o que escreve, cobra ou monta (a leitura do saldo é GET e não conta)
const UUID = '00000000-0000-4000-8000-000000000812'

// O navegador de bolso não traz location/localStorage; o editor do desenho lê os dois. generationId fixo para comparar os corpos.
function preparar(t, respostas) {
  const g = globalThis
  g.window.location = { search: '', pathname: '/create/cartoon', href: 'https://fixture.invalid/create/cartoon', assign: u => t.log.pushes.push(u) }
  g.window.history = { state: null, replaceState() {} }
  g.document.documentElement = { dataset: {} } // useProductStage (a tela de sempre) marca o html
  g.window.dispatchEvent = () => true
  g.window.scrollTo = () => {}
  g.Event = class { constructor(n) { this.type = n } }
  g.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }
  try { Object.defineProperty(g.crypto, 'randomUUID', { value: () => UUID, configurable: true }) } catch { /* sem crypto: o editor usa o id local */ }
  const pedidos = []
  g.fetch = async (url, init) => {
    const u = String(url)
    pedidos.push([u, init?.body ? JSON.parse(init.body) : null])
    const r = respostas[u]
    return r ? { ok: r.status < 400, status: r.status, json: async () => r.body } : { ok: false, status: 404, json: async () => ({}) }
  }
  return pedidos
}
const RESPOSTAS = {
  '/api/kids-cartoon/story': { status: 200, body: { script: 'Mia looks at the dark sky. The friendly stars come down and light her room. She smiles and falls asleep.', caption: 'A Mia story' } },
  // O filme para aqui (500): o que importa é o corpo que saiu. Nada é cobrado num dublê.
  '/api/generate-video-cinematic': { status: 500, body: { error: 'fixture stop' } },
}
const filhoDeTexto = (p, texto) => [].concat(p.children ?? []).join('') === texto

/** Um desenho do começo ao "Make my cartoon", pela tela de sempre (nova=false) ou pela caixa nova (nova=true). */
async function desenho(o, nova, { ideia, personagem = 'mia', duracao = 15, lingua = 'pt', legenda = false }) {
  const t = aba(o)
  const pedidos = preparar(t, RESPOSTAS)
  const Tpl = t.m('components/kidsCartoon/KidsCartoonTemplate').default
  const props = { accountId: null, planSeries: false, coraAllowed: false }
  if (nova) {
    const Casca = t.m('components/create/CaixaNovaDoCartoon').default
    t.mount(React.createElement(Tpl, { ...props, moldura: k => React.createElement(Casca, { k, showRecreate: true, showClip: false }) }))
  } else t.mount(React.createElement(Tpl, props))
  await t.settle()
  if (nova) {
    t.click(p => p['data-cx-chip'] === 'personagem', 'chip personagem'); t.click(p => p['data-kids-character'] === personagem, 'personagem')
    t.click(p => p['data-cx-chip'] === 'duracao', 'chip duração'); t.click(p => p['data-kids-duration'] === String(duracao), 'duração')
    t.click(p => p['data-cx-chip'] === 'narracao', 'chip narração'); t.select(p => p.id === 'cx-lingua-desenho', lingua, 'língua')
    if (ideia.pronta) t.click(p => p['data-kids-idea'] === ideia.pronta, 'ideia pronta')
    else t.type(p => p.id === 'cx-ideia', ideia.texto, 'ideia escrita')
    t.click(p => p['data-testid'] === 'cartoon-caixa-generate', 'Write my story')
  } else {
    t.type(p => p.name === 'kkc-character' && p.value === personagem, true, 'personagem')
    t.click(p => p['aria-pressed'] !== undefined && Array.isArray(p.children) && p.children[0] === duracao && p.children[1] === ' s', 'duração')
    t.select(p => p['aria-label'] === 'Narration language' && p.value !== undefined && p.onChange, lingua, 'língua')
    if (ideia.pronta) t.click(p => p['data-kids-idea'] === ideia.pronta, 'ideia pronta')
    else t.type(p => p['aria-label'] === 'Story idea' && p.maxLength === 300, ideia.texto, 'ideia escrita')
    t.click(p => p.className === 'kkc-go kkc-big' && typeof p.onClick === 'function' && !p.disabled, 'Write my story')
  }
  await t.settle()
  const antesDoFilme = pedidos.length
  if (nova) {
    if (!legenda) { t.click(p => p['data-cx-chip'] === 'legenda', 'chip legenda'); t.type(p => p.type === 'checkbox' && p.checked === true, false, 'legenda') }
    t.click(p => p['data-testid'] === 'cartoon-caixa-generate', 'Make my cartoon')
  } else {
    if (!legenda) t.type(p => p.type === 'checkbox' && p.checked === true, false, 'legenda')
    t.click(p => p.className === 'kkc-go kkc-big' && [].concat(p.children ?? []).filter(x => typeof x === 'string').join('').trim() === 'Make my cartoon' && !p.disabled, 'Make my cartoon')
  }
  await t.settle()
  return { pedidos, antesDoFilme, html: t.html() }
}

const CASOS = [
  ['ideia pronta · Mia · 15 s · português · sem legenda', { ideia: { pronta: 'dark' } }],
  ['ideia escrita · Dino · 35 s · inglês · com legenda', { ideia: { texto: 'learns to say sorry to a friend at school' }, personagem: 'dino', duracao: 35, lingua: 'en', legenda: true }],
]

async function casosP(o) {
  const out = []
  for (const [nome, op] of CASOS) {
    const a = await desenho(o, false, op), b = await desenho(o, true, op)
    const corpo = (r, u) => r.pedidos.filter(([url]) => url === u).map(([, body]) => body)
    const hist = [corpo(a, '/api/kids-cartoon/story'), corpo(b, '/api/kids-cartoon/story')]
    const filme = [corpo(a, '/api/generate-video-cinematic'), corpo(b, '/api/generate-video-cinematic')]
    out.push([`P1 ${nome}: o MESMO corpo para /api/kids-cartoon/story`, hist[0].length === 1 && JSON.stringify(hist[0]) === JSON.stringify(hist[1])])
    out.push([`P2 ${nome}: o MESMO corpo para /api/generate-video-cinematic`, filme[0].length === 1 && JSON.stringify(filme[0]) === JSON.stringify(filme[1])])
    const h = hist[1][0] ?? {}, f = filme[1][0] ?? {}
    out.push([`P3 ${nome}: o pedido leva o que foi escolhido na caixa`, h.character === (op.personagem ?? 'mia') && h.duration === (op.duracao ?? 15) && h.language === (op.lingua ?? 'pt') &&
      (op.ideia.pronta ? h.ideaId === op.ideia.pronta && h.idea === '' : h.ideaId === null && h.idea === op.ideia.texto) && f.kids_cartoon !== undefined && f.generationId === UUID])
    out.push([`P4 ${nome}: nada de filme antes do "Make my cartoon"`, b.pedidos.slice(0, b.antesDoFilme).filter(([u]) => u === '/api/kids-cartoon/story').length === 1 && !b.pedidos.slice(0, b.antesDoFilme).some(([u]) => u === '/api/generate-video-cinematic')])
  }
  return out
}

function casosV(o) {
  const t = aba(o)
  const tabs = t.m('lib/create/tabs'), clipes = t.m('lib/clipesNos2Lugares'), stats = t.m(STATS)
  const ids = tabs.CREATE_EXAMPLES.film.map(e => e.id)
  const filmes = clipes.CLIPES_NOVOS.filter(c => c.produto === 'film').map(c => c.id)
  const out = [
    ['V1 os 4 virais abrem a fileira, nesta ordem', JSON.stringify(ids.slice(0, 4)) === JSON.stringify(VIRAIS)],
    ['V2 depois, os outros filmes da lista canônica, na ordem dela, sem repetir', JSON.stringify(ids.slice(4)) === JSON.stringify(filmes.filter(id => !VIRAIS.includes(id))) && new Set(ids).size === ids.length && ids.length === filmes.length],
  ]
  const Caixa = t.m(CAIXA).default
  let gerou = 0
  const escolhidos = []
  t.mount(React.createElement(Caixa, { titulo: 'What do you want to make?', texto: '', aoEscrever() {}, caixaRef: { current: null }, placeholder: '', aviso: null, limiteMax: 2000, foto: null, chips: [],
    gerar: { aoClicar: () => { gerou++ }, custo: 21, testId: 'x' }, confianca: [], exemplos: tabs.CREATE_EXAMPLES.film, exemplosTitulo: 'Try one', exemplosDica: '', exemploAtivo: null, aoEscolherExemplo: e => escolhidos.push(e.id) }))
  const html = t.html()
  const cartoes = [...html.matchAll(/<button[^>]*data-cx-exemplo="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)].map(([, id, corpo]) => ({ id, corpo }))
  const comNumero = cartoes.filter(c => c.corpo.includes('data-contagem-social'))
  const real = id => stats.cardStatFor(tabs.CREATE_EXAMPLES.film.find(e => e.id === id)?.video)
  out.push(['V3 a fileira é vitrine: trilho com encaixe dentro de .cx-vitrine e as duas setas', /class="cx-vitrine"[\s\S]*class="cx-fileira"/.test(html) && /data-cx-seta="antes"/.test(html) && /data-cx-seta="depois"/.test(html) && cartoes.length === ids.length])
  out.push(['V4 contador SÓ onde há post real (e com o número do post)', cartoes.length > 4 && cartoes.every(c => Boolean(real(c.id)) === c.corpo.includes('data-contagem-social')) &&
    comNumero.every(c => c.corpo.includes(stats.compactCount(real(c.id).views)))])
  out.push(['V5 os 4 virais têm número; os outros filmes, nenhum', JSON.stringify(comNumero.map(c => c.id)) === JSON.stringify(VIRAIS)])
  out.push(['V6 cada cartão guarda o título para o leitor de tela e mostra "Use idea"', cartoes.every(c => /<span class="sr-only">[^<]+<\/span>/.test(c.corpo) && c.corpo.includes('Use idea'))])
  for (const id of [ids[0], ids[ids.length - 1]]) t.click(p => p['data-cx-exemplo'] === id, 'cartão ' + id)
  out.push(['U1 Film: "Use idea" só escolhe o exemplo; o Generate não é chamado', gerou === 0 && JSON.stringify(escolhidos) === JSON.stringify([ids[0], ids[ids.length - 1]])])
  const css = src(o, 'components/create/caixa-nova.css')
  out.push(['V7 CSS da vitrine: scroll-snap, cartão de largura fixa (o próximo fica cortado) e setas só com mouse', /\.cx-fileira\{[^}]*scroll-snap-type:x mandatory/.test(css) && /\.cx-fileira>\.cx-exemplo\{flex:0 0 var\(--cx-cartao\);scroll-snap-align:start\}/.test(css) && /@media \(hover:none\),\(max-width:860px\)\{\.cx-seta\{display:none\}\}/.test(css)])
  // KINEO-TRES-CARTOES-0912 [dono 09/12]: no computador, 3 cartões inteiros (grade de 3, o 4º em diante some, sem setas); o celular segue o deslize
  out.push(['V8 computador mostra 3 cartões inteiros, sem corte', css.includes('@media(min-width:861px) and (hover:hover){.cx-fileira{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));overflow:visible;scroll-snap-type:none}.cx-fileira>.cx-exemplo:nth-child(n+4){display:none}.cx-vitrine .cx-seta,.cx-vitrine[data-depois]::after{display:none}}')])
  return out
}

async function casosU(o) {
  const t = aba(o)
  const pedidos = preparar(t, RESPOSTAS)
  const Tpl = t.m('components/kidsCartoon/KidsCartoonTemplate').default, Casca = t.m(CASCA).default
  const tabs = t.m('lib/create/tabs')
  // Guest writes can now save a draft without a network call. Observe the action too.
  let writes = 0
  t.mount(React.createElement(Tpl, { accountId: null, moldura: k => React.createElement(Casca, {
    k: { ...k, write: (...args) => { writes++; return k.write(...args) } }, showRecreate: true, showClip: false,
  }) }))
  await t.settle()
  const ex = tabs.CREATE_EXAMPLES.cartoon[1] ?? tabs.CREATE_EXAMPLES.cartoon[0]
  t.click(p => p['data-cx-exemplo'] === ex.id, 'exemplo do desenho')
  await t.settle()
  // An automatic write can already have unmounted the input by this point.
  if (writes) return [['U3 Cartoon: o exemplo chamou a escrita sem confirmação', false]]
  const world = t.m('lib/create/cartoonWorld').CARTOON_WORLDS.find(w => w.example === ex.id)
  const caixa = t.one(p => p.id === 'cx-ideia', 'caixa')
  const html = t.html()
  return [
    ['U2 Cartoon: "Use idea" abre o protagonista e a primeira aventura do exemplo', world && caixa.props.value === world.paths[0].idea && caixa.props.value !== ex.title && html.includes(`data-cartoon-world="${world.id}"`)],
    [`U3 Cartoon: "Use idea" não chama rede (nem história, nem filme) e o desenho segue parado`, !pedidos.some(([u, body]) => body !== null || GERA.includes(u)) && /data-stage="idle"/.test(html)],
    ['U4 o evento do exemplo é o de sempre da aba (create_example_clicked, tab cartoon)', t.log.events.some(([n, m]) => n === 'create_example_clicked' && m.tab === 'cartoon' && m.example === ex.id)],
  ]
}

async function casosE(o) {
  const t = aba(o)
  preparar(t, RESPOSTAS)
  const Tpl = t.m('components/kidsCartoon/KidsCartoonTemplate').default, Casca = t.m(CASCA).default
  const custo = t.m(TPL).kidsCartoonCost
  t.mount(React.createElement(Tpl, { accountId: null, moldura: k => React.createElement(Casca, { k, showRecreate: true, showClip: false }) }))
  await t.settle()
  const html = t.html()
  const botao = t.one(p => p['data-testid'] === 'cartoon-caixa-generate', 'botão')
  const page = src(o, PAGE)
  const ramo = page.split('\n').find(l => l.includes("if (params.tab === 'cartoon') return wrapSiteNovo(")) ?? ''
  return [
    ['E1 mesmo esqueleto do Film: título, caixa nova, "Try:", chips, botão, confiança e "Try one"', html.includes('<h1 id="cx-titulo" class="cx-titulo">What do you want to make?</h1>') && html.includes('data-caixa-nova') && html.includes('data-cx-ideias') &&
      ['personagem', 'duracao', 'narracao', 'legenda'].every(c => html.includes(`data-cx-chip="${c}"`)) && html.includes('id="cx-confianca"') && html.includes('data-cx-vitrine="4"') && html.includes('data-create-shell="cartoon"')],
    ['E2 o custo do botão é o da régua do servidor (kidsCartoonCost da duração escolhida)', [].concat(botao.props.children).some(c => c && c.props && [].concat(c.props.children).join('').includes(String(custo(35))))],
    ['E3 a página leva o /create/cartoon à caixa nova com as MESMAS props de antes', ramo.includes('<KidsCartoonNaCaixa ') && ramo.includes('coraAllowed={loggedIn && isConfirmedFounder(user)}') && ramo.includes('visitante={!loggedIn}') &&
      ramo.includes('accountId={loggedIn ? user?.id : null}') && ramo.includes("ideiaInicial={watchExampleIdea(searchParams.example, 'cartoon')}") && ramo.includes('episodios={loggedIn ? <KidsVendaPanel /> : null}') && ramo.includes('planSeries')],
    ['E4 a casca não chama rede nem monta pedido (só desenha)', !/fetch\(|\/api\//.test(src(o, CASCA))],
  ]
}

async function casosC(o) {
  const t = aba(o)
  preparar(t, RESPOSTAS)
  const Tpl = t.m('components/kidsCartoon/KidsCartoonTemplate').default, Casca = t.m(CASCA).default
  const tabs = t.m('lib/create/tabs'), stats = t.m(STATS), lobo = t.m('lib/ui/homeFocusedShowcase2511').WOLF_CARTOON_PREVIEW
  t.mount(React.createElement(Tpl, { accountId: null, moldura: k => React.createElement(Casca, { k, showRecreate: true, showClip: false }) }))
  await t.settle()
  const cartoes = () => [...t.html().matchAll(/<button[^>]*data-cx-exemplo="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)].map(([, id, corpo]) => ({ id, corpo }))
  const antes = cartoes(), fila = tabs.CARTOONS_DA_FILEIRA
  const fs = await import('node:fs'), existe = u => fs.existsSync(R.ROOT + '/public' + u)
  const usar = c => (c.corpo.match(/<span class="cx-exemplo-usar"[^>]*>([^<]*)<\/span>/) ?? [])[1]
  const out = [
    ['C1 4 cartões: os três desenhos de sempre e o lobinho aprovado da home (mesmo vídeo e pôster, arquivos que já existem)', antes.length === 4 &&
      JSON.stringify(antes.map(c => c.id)) === JSON.stringify([...tabs.CREATE_EXAMPLES.cartoon.map(e => e.id), 'wolf']) && fila[3]?.video === lobo.src && fila[3]?.poster === lobo.poster &&
      fila.every(e => existe(e.poster) && (e.video.startsWith('http') || existe(e.video))) && new Set(fila.map(e => e.video)).size === 4 && tabs.CREATE_EXAMPLES.cartoon.length === 3],
    ['C2 cada cartão do desenho mostra o título curto sobre a imagem (a ideia de entrada vem do personagem)', antes.every(c => { const e = fila.find(x => x.id === c.id); return e && e.title.length <= 40 && c.corpo.includes(`<span class="cx-exemplo-titulo" aria-hidden="true"><span>${e.title}</span></span>`) && e.idea === e.title })],
    ['C3 número de views só com post real (nenhum desenho tem post hoje: nenhum número)', antes.every(c => Boolean(stats.cardStatFor(fila.find(x => x.id === c.id)?.video)) === c.corpo.includes('data-contagem-social'))],
  ]
  if (!antes.some(c => c.id === 'wolf')) return [...out, ['C4 o botão é "Use idea" em todos os cartões, também no escolhido (sem o lobinho não há o que escolher)', false]]
  t.click(p => p['data-cx-exemplo'] === 'wolf', 'lobinho')
  await t.settle()
  const depois = cartoes()
  const nori = t.m('lib/create/cartoonWorld').CARTOON_WORLDS.find(w => w.id === 'nori')
  out.push(['C4 o botão é "Use idea" em todos os cartões, também no escolhido', [...antes, ...depois].every(c => usar(c) === 'Use idea') && depois.length === 4 && /class="cx-exemplo cx-exemplo-ativo"[^>]*data-cx-exemplo="wolf"/.test(t.html()) && fila[3].title === 'The little wolf pup' && t.html().includes('data-cartoon-world="nori"') && t.one(p => p.id === 'cx-ideia', 'caixa').props.value === nori.paths[0].idea])
  return out
}

async function checar(o = {}) {
  const out = []
  const safe = async (nome, f) => { try { out.push(...await f(o)) } catch (e) { out.push([`${nome} (erro: ${String(e?.message ?? e).slice(0, 160)})`, false]) } }
  await safe('V', casosV); await safe('U', casosU); await safe('P', casosP); await safe('E', casosE); await safe('C', casosC)
  return out
}

let falhas = 0
const base = await checar()
for (const [n, ok] of base) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}`); if (!ok) falhas++ }

const casca = src({}, CASCA), contagem = src({}, CONTAGEM), stats = src({}, STATS), page = src({}, PAGE), tpl = src({}, TPL)
const troca = (texto, de, para) => { if (!texto.includes(de)) throw new Error('mutante sem âncora: ' + de.slice(0, 60)); return texto.replace(de, para) }
const tabsSrc = src({}, 'lib/create/tabs.ts')
const MUTANTES = [
  ['X16 o título substitui a aventura', { [CASCA]: troca(casca, 'choosePath(source.paths[0].idea)', 'choosePath(ideia)') }, 'U2'],
  ['X15 computador volta a cortar o 4º cartão', { 'components/create/caixa-nova.css': troca(src({}, 'components/create/caixa-nova.css'), '.cx-fileira>.cx-exemplo:nth-child(n+4){display:none}', '') }, 'V8'],
  ['X10 fileira do desenho sem o lobinho', { 'lib/create/tabs.ts': troca(tabsSrc, '[...CREATE_EXAMPLES.cartoon, CARTOON_LOBINHO]', '[...CREATE_EXAMPLES.cartoon]') }, 'C1'],
  ['X11 lobinho com vídeo novo, fora do aprovado', { 'lib/create/tabs.ts': troca(tabsSrc, 'video: WOLF_CARTOON_PREVIEW.src', "video: '/previews/lobinho-novo.mp4'") }, 'C1'],
  ['X12 cartão do desenho sem título', { [CASCA]: troca(casca, ' exemplosComTitulo exemplosTitulo=', ' exemplosTitulo=') }, 'C2'],
  ['X13 número inventado no desenho', { [CONTAGEM]: troca(contagem, 'if (!s) return null', "if (!s) return video?.includes('werewolf') ? <span data-contagem-social=\"x\">9K</span> : null") }, 'C3'],
  ['X14 botão que muda no cartão escolhido', { [CAIXA]: troca(src({}, CAIXA), "aria-hidden=\"true\">{t('Use idea')}</span>", "aria-hidden=\"true\">{ativo ? 'Selected ✓' : t('Use idea')}</span>") }, 'C4'],
  ['X1 contador que inventa número sem post', { [CONTAGEM]: troca(contagem, 'if (!s) return null', "if (!s) return <span data-contagem-social=\"inventado\">1.2K</span>") }, 'V4'],
  ['X2 número em filme sem post real', { [STATS]: troca(stats, "  'filme-veteranos':", "  'filme-mary-celeste': { views: 5_000, likes: 100, source: 'Instagram', url: 'https://www.instagram.com/usekineo/reel/x/', checked: '2026-12-08' },\n  'filme-veteranos':") }, 'V5'],
  ['X3 exemplo do desenho que já escreve a história', { [CASCA]: troca(casca, "void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'cartoon', example: e.id, box: 'caixa_nova' })", "void trackClosedEvent(CREATE_EVENTS.exampleClicked, { tab: 'cartoon', example: e.id, box: 'caixa_nova' }); void k.write()") }, 'U3'],
  ['X4 ideia pronta que vira texto no pedido', { [CASCA]: troca(casca, "k.setIdeaId(id); k.setIdea('')", 'k.setIdeaId(id); k.setIdea(IDEIA_CURTA[id])') }, 'P1'],
  ['X5 duração da caixa que não chega ao pedido', { [CASCA]: troca(casca, '() => { k.setDuration(d); f() }', '() => { f() }') }, 'P1'],
  ['X6 legenda da caixa que não chega ao filme', { [CASCA]: troca(casca, 'onChange={e => k.setCaptions(e.target.checked)}', 'onChange={() => {}}') }, 'P2'],
  ['X7 custo do botão fora da régua', { [CASCA]: troca(casca, "custo: k.cost, label: k.stage === 'writing'", "custo: k.cost - 1, label: k.stage === 'writing'") }, 'E2'],
  ['X8 página sem a regra da Cora', { [PAGE]: troca(page, '<KidsCartoonNaCaixa espera3112={!!user && esperaAtiva3112(contaDaCasaExata(user.email))} fluxoA={fluxoAVisivel(user?.email)} showRecreate={abaRecreateVisivel(user?.email)} showClip={publicEditor(\'clip\') || clipNaMolduraVisivel(user?.email)} planSeries coraAllowed={loggedIn && isConfirmedFounder(user)}', '<KidsCartoonNaCaixa espera3112={!!user && esperaAtiva3112(contaDaCasaExata(user.email))} fluxoA={fluxoAVisivel(user?.email)} showRecreate={abaRecreateVisivel(user?.email)} showClip={publicEditor(\'clip\') || clipNaMolduraVisivel(user?.email)} planSeries coraAllowed={loggedIn}') }, 'E3'],
  ['X9 Film: cartão que também aperta o Generate', { [CAIXA]: troca(src({}, CAIXA), 'ativo={p.exemploAtivo} aoEscolher={p.aoEscolherExemplo} />', 'ativo={p.exemploAtivo} aoEscolher={e => { p.aoEscolherExemplo(e); p.gerar.aoClicar() }} />') }, 'U1'],
]
for (const [nome, fontes, alvo] of MUTANTES) {
  const todos = await checar(fontes); const r = todos.find(([n]) => n.startsWith(alvo)); if (process.env.DEPURA && !(r && !r[1])) console.log(todos.filter(([n]) => n.startsWith(alvo[0])))
  const pego = r && !r[1]
  console.log(`  ${pego ? 'ok  ' : 'FAIL'} ${nome} é pego por ${alvo}`)
  if (!pego) falhas++
}
const total = base.length + MUTANTES.length
console.log(`${total - falhas} ok, ${falhas} falha(s)`)
process.exit(falhas ? 1 : 0)
