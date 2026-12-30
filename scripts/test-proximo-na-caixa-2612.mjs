// EPISODIO-NA-CAIXA-2612 — quem tem um filme e abre Film sem ideia encontra a caixa com o próximo episódio já escrito. Monta a tela REAL e roda a leitura REAL do servidor
// com um banco de mentira, sem navegador e sem rede, e quebra cada regra de propósito.
// Uso: node scripts/test-proximo-na-caixa-2612.mjs
import { pedidoLocal } from './test-support/pedido-local-2912.mjs'
import React from 'react'
import { readFileSync } from 'node:fs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const TELA = 'components/studio/StudioSimples.tsx', FILME = 'components/fluxoA/FilmeNoFluxo.tsx', ETIQUETA = 'components/fluxoA/StudioVivo.tsx', REGRA = 'lib/create/proximoNaCaixa2612.ts', SERVIDOR = 'lib/create/proximoNaCaixaServidor2612.ts', ROTA = 'app/api/create/next-episode/route.ts', PAGINA = 'app/create/[tab]/page.tsx', DIC = 'lib/ui/fluxoACopy.json', CSS = 'components/fluxoA/studioVivo.css', PALCO = 'components/fluxoA/Palco.tsx'
const ID = '11111111-2222-4333-8444-555555555555', CONTA = 'conta-de-teste'
const NOSSO = 'The lighthouse keeper returns to the empty shore at dawn. A second lamp is burning where no tower stands. He rows toward it and hears his own voice calling from the fog. By nightfall he knows who lit it.'
const DELA = 'Two owls open a small bakery on the moon and the bread keeps floating away.'
const P = { filme: { id: ID, titulo: 'The keeper of the lamp', video: 'https://x.test/a.mp4', poster: 'https://x.test/a.jpg' }, serie: 'The keeper of the lamp', numero: 2, texto: NOSSO, ajustes: { engine: 'seedance', seconds: 15, language: 'en', aspect: '16:9', look: 'photoreal' } }
const caixa = p => p.id === 'cx-ideia', com = k => p => p[k] !== undefined, criar = p => p['data-testid'] === 'studio-simple-generate', chip = id => p => p['data-cx-chip'] === id
const pedido = t => pedidoLocal(t, 0, t.quem.atual).query

async function telas(fontes, so) {
  const erros = [], checa = (n, certo) => { if (!certo) erros.push(n) }, caso = n => !so || so === n
  const abrirFilm = async (sessao = new Map(), { conta = CONTA, q = {}, proximo = P, prop = true, dono = conta, origem, espera = null, local = new Map(), credito = { credits: 200, balance: 200, plan: 'pro', hasPaid: true, has_paid: true } } = {}) => {
    const quem = { atual: conta }, t = abrir({ fontes, sessao, local, conta: () => quem.atual }), pedidos = []
    globalThis.window.requestIdleCallback = f => { f(); return 1 }; globalThis.window.cancelIdleCallback = () => {}; globalThis.window.location.assign = u => t.log.pushes.push(u)
    globalThis.fetch = async url => { pedidos.push(String(url)); if (String(url) === '/api/create/next-episode') { if (espera) await espera; return { ok: true, status: 200, json: async () => ({ proximo, dono }) } } return { ok: String(url) === '/api/credits', status: 200, json: async () => credito } }
    const entry = t.m('lib/create/publicEditor').filmEntry(q, conta === null, true)
    if (origem) entry.origem = origem
    await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showFilmStyle: true, caixaNova: true, fluxoA: true, entry, proximoNaCaixa: prop, motor: 'seedance', campanha: 'create_film', ideiaInicial: entry.text })); await t.assentar()
    return Object.assign(t, { pedidos, quem, escrito: () => t.um(caixa, 'ideia').props.value, etiqueta: () => t.achar(com('data-proximo')).map(t.texto).join(''), ev: n => t.log.events.filter(e => e[0] === n).map(e => e[1]), tam: () => t.texto(t.um(chip('duracao'), 'duração')), perguntou: () => pedidos.includes('/api/create/next-episode') })
  }
  const legenda = t => t.achar((p, tipo) => tipo === 'figcaption').map(t.texto).join('')
  const limpar = t => t.clicar(com('data-proximo-limpar'), 'Clear')

  if (caso('abre')) {
    const s = new Map(), t = await abrirFilm(s)
    checa('a caixa abre com o nosso texto', t.escrito() === NOSSO)
    checa('a etiqueta diz qual episódio de qual história', t.etiqueta().startsWith('Episode 2 of The keeper of the lamp') && t.achar(com('data-episodio')).length === 1)
    checa('com o tamanho e o formato do filme anterior', t.tam().startsWith('15 s') && t.achar(p => p['data-formato'] === '16:9').length > 0)
    checa('o filme anterior na carta da frente', JSON.stringify(t.achar(p => p.src === P.filme.video || p.src === P.filme.poster || p.poster === P.filme.poster).length) !== '0')
    checa('no celular o nome da história cabe em duas linhas', /@media \(max-width:860px\)[\s\S]+\.fa \.sv-proximo p \{ display:-webkit-box;[^}]+-webkit-line-clamp:2;[^}]+white-space:normal;/.test(fontes[CSS] ?? ler(CSS)))
    const carta = i => t.achar(p => p.className === 'fa-carta')[i].props, frente = () => t.achar(p => p.className === 'fa-carta').findIndex(c => c.props['data-frente'])
    checa('a legenda diz de onde é a foto', frente() === 0 && legenda(t) === 'From your last film.')
    carta(1).onClick(); await t.assentar(); checa('a carta de exemplo diz que é exemplo', frente() === 1 && legenda(t) === 'Example images. Your film gets its own.')
    carta(0).onClick(); await t.assentar(); checa('voltou à foto dela, volta a legenda', frente() === 0 && legenda(t) === 'From your last film.')
    carta(2).onClick(); await t.assentar()
    const depois = await abrirFilm(); depois.achar(p => p.className === 'fa-carta')[1].props.onClick(); await depois.assentar(); await limpar(depois)
    checa('limpou com outra carta à frente: fotos e legenda de exemplo', legenda(depois) === 'Example images. Your film gets its own.')
    checa('conta uma vez que veio preenchida', t.ev('next_episode_box_filled').length === 1 && t.ev('next_episode_box_filled')[0].video_id === ID)
    checa('o texto dela não vai ao evento', !JSON.stringify(t.log.events).includes('lighthouse'))
    checa('nada é pedido sozinho', !t.log.pushes.length && !t.ev('next_episode_generate_clicked').length)
    checa('o nosso texto não vira ideia dela nesta aba', !s.has('kineo:ideia-da-aba'))
    checa('recarregar abre igual', (await abrirFilm(s)).etiqueta().startsWith('Episode 2'))
    checa('sem número, diz só que é o próximo', (await abrirFilm(new Map(), { proximo: { ...P, numero: null } })).etiqueta().startsWith('Next episode · The keeper'))
    checa('no celular o nosso texto rola dentro da caixa', t.um(caixa, 'ideia').props['data-proximo-texto'] === '' && /@media \(max-width:860px\)[\s\S]+\.fa-texto\[data-proximo-texto\] \{ max-height:7em; \}/.test(fontes[CSS] ?? ler(CSS)))
    checa('a temporada segue desligada', t.achar(com('data-proximo-temporada')).length === 0)
  }
  if (caso('cria')) {
    const s = new Map(), t = await abrirFilm(s); await t.clicar(criar, 'criar')
    const u = pedido(t)
    checa('criar leva o texto e o filme de origem', t.log.pushes.length === 1 && u.get('series_parent') === ID && u.get('prompt') === NOSSO)
    checa('conta que criou com o nosso', t.ev('next_episode_box_created')[0]?.text === 'ours')
    const volta = await abrirFilm(s)
    checa('quem volta dos planos acha o texto e a etiqueta', volta.escrito() === NOSSO && volta.etiqueta().startsWith('Episode 2') && !volta.perguntou())
    volta.m('lib/create/ideiaDaAba2512').esquecerIdeiaDaAba()
    checa('filme aceito: o mesmo episódio não volta para ser pedido de novo', (await abrirFilm(s)).escrito() === '')
    const e = await abrirFilm(); await e.escrever(caixa, NOSSO + ' He laughs.', 'ideia'); await e.clicar(criar, 'criar')
    checa('mudou um pouco: segue sendo o episódio', e.etiqueta().startsWith('Episode 2') && (pedido(e).get('series_parent') === ID) && e.ev('next_episode_box_created')[0]?.text === 'ours_edited')
  }
  if (caso('limpa')) {
    const s = new Map(), t = await abrirFilm(s); let foco = 0
    t.achar(caixa); await limpar(t)
    checa('um toque limpa a caixa e a etiqueta sai', t.escrito() === '' && t.etiqueta() === '')
    checa('voltam as fotos de exemplo e a legenda delas', legenda(t) === 'Example images. Your film gets its own.' && !t.achar(p => p.src === P.filme.video || p.src === P.filme.poster || p.poster === P.filme.poster).length)
    checa('os ajustes voltam ao que eram', t.tam().startsWith('60 s') && t.achar(p => p['data-formato'] === '16:9').length === 0)
    checa('conta que limpou no botão', t.ev('next_episode_box_cleared').length === 1 && t.ev('next_episode_box_cleared')[0].how === 'button')
    checa('recarregar não desfaz o limpar', (await abrirFilm(s)).escrito() === '')
    await t.escrever(caixa, DELA, 'ideia'); await t.clicar(criar, 'criar')
    checa('o texto dela sai sem o nosso filme de origem', pedido(t).get('prompt') === DELA && !pedido(t).has('series_parent') && t.ev('next_episode_box_created')[0]?.text === 'own' && !t.ev('next_episode_generate_clicked').length)
    const v = await abrirFilm(s)
    checa('a ideia dela volta sem etiqueta', v.escrito() === DELA && v.etiqueta() === '')
    const b = await abrirFilm(); await b.escrever(caixa, DELA, 'ideia')
    checa('trocar o texto também solta', b.etiqueta() === '' && b.escrito() === DELA && b.ev('next_episode_box_cleared')[0]?.how === 'replaced' && b.tam().startsWith('60 s'))
    const c = await abrirFilm(); c.um(caixa, 'ideia').props.onPaste({ preventDefault() {}, clipboardData: { getData: () => DELA } }); await c.assentar()
    checa('colar troca o nosso', c.escrito() === DELA && c.etiqueta() === '')
  }
  if (caso('dela')) {
    const s = new Map(), a = await abrirFilm(s, { prop: false }); await a.escrever(caixa, DELA, 'ideia')
    const b = await abrirFilm(s)
    checa('o rascunho dela sempre ganha', b.escrito() === DELA && !b.perguntou() && b.etiqueta() === '')
    let solta; const espera = new Promise(r => { solta = r }), c = await abrirFilm(new Map(), { espera })
    await c.escrever(caixa, DELA, 'ideia'); solta(); await c.assentar()
    checa('começou a escrever antes da resposta: vale o dela', c.escrito() === DELA && c.etiqueta() === '' && !c.ev('next_episode_box_filled').length)
    let solta2; const espera2 = new Promise(r => { solta2 = r }), d = await abrirFilm(new Map(), { espera: espera2 })
    await d.escrever(caixa, DELA, 'ideia'); await d.escrever(caixa, '', 'ideia'); solta2(); await d.assentar()
    checa('escreveu e apagou: não enchemos por cima', d.escrito() === '')
    let solta3; const espera3 = new Promise(r => { solta3 = r }), f = await abrirFilm(new Map(), { espera: espera3 })
    await f.clicar(chip('duracao'), 'duração'); await f.clicar(p => p.children && f.texto({ props: { children: p.children } }).startsWith('45 s') && p.onClick, '45 s'); solta3(); await f.assentar()
    checa('o tamanho que ela escolheu fica', f.escrito() === NOSSO && f.tam().startsWith('45 s'))
    checa('ideia no endereço abre como sempre', (await abrirFilm(new Map(), { q: { ideia: DELA } })).escrito() === DELA)
    let solta4; const espera4 = new Promise(r => { solta4 = r }), g = await abrirFilm(new Map(), { q: { duration: '45' }, origem: { proximoFilme: true }, espera: espera4 }); solta4(); await g.assentar()
    checa('o tamanho do endereço ganha do nosso', g.escrito() === NOSSO && g.tam().startsWith('45 s'))
  }
  if (caso('outros')) {
    const v = await abrirFilm(new Map(), { conta: null })
    checa('visitante: nada muda', v.escrito() === '' && !v.perguntou() && v.etiqueta() === '')
    const n = await abrirFilm(new Map(), { proximo: null }), sem = await abrirFilm(new Map(), { prop: false })
    checa('sem filme: a tela é a de hoje', n.escrito() === '' && n.etiqueta() === '' && legenda(n) === 'Example images. Your film gets its own.' && n.tam() === sem.tam() && !n.log.events.some(e => String(e[0]).startsWith('next_episode_box')))
    checa('endereço com ideia: a tela nem pergunta', !sem.perguntou())
    checa('resposta quebrada não derruba a tela', (await abrirFilm(new Map(), { proximo: { filme: {}, texto: 3 } })).escrito() === '')
    const s = new Map(); await abrirFilm(s); const o = await abrirFilm(s, { conta: 'outra', proximo: null })
    checa('outra conta na mesma aba não vê', o.escrito() === '' && o.etiqueta() === '')
    const pag = fontes[PAGINA] ?? ler(PAGINA)
    checa('a página só liga para conta sem ideia, roteiro do ChatGPT ou diálogo', pag.includes("loggedIn && !entry.text && !entry.draftId && searchParams.ideia === undefined && searchParams.prompt === undefined && !entry.origem?.chatgpt && voiceModeFields(searchParams.voice_mode).voice_mode !== 'characters'}") && pag.split('proximoNaCaixa').length === 2)
    const dic = JSON.parse(fontes[DIC] ?? ler(DIC))
    checa('os textos existem nas oito línguas', Object.keys(dic).length === 8 && Object.values(dic).every(d => /\{n\}/.test(d['Episode {n} of {title}']) && /\{title\}/.test(d['Episode {n} of {title}']) && d.Clear && d['From your last film.']))
  }
  if (caso('conta')) {
    const guardou = s => JSON.stringify([...s.entries()].filter(([, v]) => String(v).includes('"dono":"outra"')))
    const s = new Map(), local = new Map(), t = await abrirFilm(s, { local }), antes = t.log.events.length; t.quem.atual = 'outra'; await t.assentar()
    checa('trocou a conta com a caixa cheia: some tudo', t.escrito() === '' && t.etiqueta() === '' && t.tam().startsWith('60 s'))
    checa('nada da conta anterior é guardado para a nova', !guardou(s).includes('lighthouse') && !guardou(s).includes(ID) && !guardou(local).includes(ID))
    checa('nem contado', !t.log.events.slice(antes).some(e => String(e[0]).startsWith('next_episode_box')))
    await t.escrever(caixa, DELA, 'ideia'); await t.clicar(criar, 'criar')
    checa('o que a conta nova cria não leva o filme da outra', !pedido(t).has('series_parent') && !t.ev('next_episode_box_created').length)
    for (const [nome, texto, ligado, proximo] of [['uma frase a mais', NOSSO + ' He laughs.', true, P], ['o texto próprio', DELA, false, P], ['sem sugestão nenhuma', DELA, false, null]]) {
      const aba = new Map(), a1 = await abrirFilm(aba, { proximo }); await a1.escrever(caixa, texto, 'ideia'); a1.quem.atual = 'outra'; await a1.assentar()
      checa(nome + ': a conta nova não vê nem guarda', a1.escrito() === '' && !guardou(aba).includes(texto.slice(0, 20)))
      await a1.clicar(criar, 'criar'); checa(nome + ': nada é enviado pela conta nova', !a1.log.pushes.length)
      a1.quem.atual = CONTA; await a1.assentar()
      checa(nome + ': voltou sem recarregar e acha a edição', a1.escrito() === texto && a1.etiqueta().startsWith('Episode 2') === ligado)
      checa(nome + ': quem entrou recarrega e não vê', (await abrirFilm(aba, { conta: 'outra', proximo: null })).escrito() === '')
      const de = await abrirFilm(aba); await de.clicar(criar, 'criar')
      checa(nome + ': a primeira conta volta e acha a edição', de.escrito() === texto && de.etiqueta().startsWith('Episode 2') === ligado && (pedido(de).get('series_parent') === ID) === ligado)
    }
    // As duas contas têm sugestão própria: a de quem entra não apaga o vínculo de quem saiu, com e sem recarregar.
    const ID2 = '99999999-2222-4333-8444-555555555555', P2 = { ...P, filme: { ...P.filme, id: ID2 }, serie: 'The night bakery', texto: 'The night bakery opens again at midnight and the oven is already warm. Nobody has touched the door. The baker counts the loaves and finds one with a name on it.' }
    for (const recarrega of [true, false]) {
      const aba = new Map(), mudado = NOSSO + ' He laughs.', x = await abrirFilm(aba); await x.escrever(caixa, mudado, 'ideia')
      const y = recarrega ? await abrirFilm(aba, { conta: 'outra', proximo: P2 }) : x
      if (!recarrega) { const antes = globalThis.fetch; globalThis.fetch = async u => String(u) === '/api/create/next-episode' ? { ok: true, status: 200, json: async () => ({ proximo: P2, dono: 'outra' }) } : antes(u); x.quem.atual = 'outra'; await x.assentar(); await x.assentar() }
      checa('a segunda conta recebe a própria sugestão (' + recarrega + ')', y.escrito() === P2.texto && y.etiqueta().startsWith('Episode 2 of The night bakery'))
      if (!recarrega) { x.quem.atual = CONTA; await x.assentar() }
      const z = recarrega ? await abrirFilm(aba) : x; const achou = z.escrito() === mudado && z.etiqueta().startsWith('Episode 2 of The keeper'); await z.clicar(criar, 'criar')
      checa('a primeira volta com a edição, a etiqueta e o filme dela (' + recarrega + ')', achou && (pedido(z).get('series_parent') === ID) && !pedido(z).toString().includes(ID2))
    }
    const vis = await abrirFilm(new Map(), { conta: null }); await vis.escrever(caixa, DELA, 'ideia'); vis.quem.atual = CONTA; await vis.assentar()
    checa('visitante que entra leva o texto dele', vis.escrito() === DELA)
    const tr = await abrirFilm(new Map(), { proximo: null }); await tr.escrever(caixa, DELA, 'ideia'); const viu = []; const el = tr.achar; tr.quem.atual = 'outra'
    const guarda2 = globalThis.sessionStorage.setItem; globalThis.sessionStorage.setItem = (k, v) => { viu.push(v); guarda2(k, v) }; await tr.assentar(); globalThis.sessionStorage.setItem = guarda2
    checa('nem por um instante o texto é gravado para quem entra', el === tr.achar && !viu.some(v => String(v).includes('owls')))
    let solta; const espera = new Promise(r => { solta = r }), s2 = new Map(), p = await abrirFilm(s2, { espera }); p.quem.atual = 'outra'; await p.assentar(); solta(); await p.assentar()
    checa('trocou a conta com a resposta a caminho: ela não entra', p.escrito() === '' && !JSON.stringify([...s2]).includes(ID))
    const o = await abrirFilm(new Map(), { dono: 'outra' })
    checa('resposta de outra conta não entra', o.escrito() === '' && o.etiqueta() === '')
    const local2 = new Map(), a = await abrirFilm(new Map(), { local: local2 }); await a.clicar(criar, 'criar')
    checa('pedido há pouco: outra aba não oferece de novo', (await abrirFilm(new Map(), { local: local2 })).escrito() === '')
    local2.set('kineo:proximo-pedido:' + CONTA, local2.get('kineo:proximo-pedido:' + CONTA).replace(/"em":\d+/, '"em":' + (Date.now() - 31 * 60_000)))
    checa('sem filme depois de meia hora, volta a oferecer', (await abrirFilm(new Map(), { local: local2 })).escrito() === NOSSO)
  }
  if (caso('cartoon')) {
    const s = new Map(), t = await abrirFilm(s), mudado = NOSSO + ' He laughs.'; await t.escrever(caixa, mudado, 'ideia')
    const passar = async novo => {
      const c = abrir({ fontes: { 'components/kidsCartoon/CartoonPlanDialog.tsx': 'export default function P() { return null }', ...fontes }, sessao: s, caminho: '/create/cartoon' })
      Object.assign(globalThis.window, { requestIdleCallback: f => { f(); return 1 }, cancelIdleCallback() {} }); Object.assign(globalThis.document, { body: { style: {}, dataset: {} }, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, contains: () => false } }, visibilityState: 'visible', hidden: false })
      globalThis.window.location.pathname = '/create/cartoon'; globalThis.window.location.href = 'https://x.test/create/cartoon'; globalThis.location = globalThis.window.location
      globalThis.fetch = async url => ({ ok: true, status: 200, json: async () => String(url).startsWith('/api/kids-venda/status') ? { cartoon_plan: true, free_film: false } : { credits: 200 } })
      await c.montar(React.createElement(c.m('components/create/KidsCartoonNaCaixa').default, { fluxoA: true, showRecreate: false, showClip: false, visitante: false, accountId: CONTA })); await c.assentar()
      if (novo) await c.escrever(caixa, novo, 'ideia')
      return c.um(caixa, 'ideia').props.value
    }
    checa('o texto mudado chega a Cartoons', await passar() === mudado && JSON.parse(s.get('kineo:ideia-da-aba')).tela === 'cartoon')
    const v = await abrirFilm(s); await v.clicar(criar, 'criar')
    checa('voltou de Cartoons: segue ligado ao filme de origem', v.escrito() === mudado && v.etiqueta().startsWith('Episode 2') && v.tam().startsWith('15 s') && (pedido(v).get('series_parent') === ID))
    await passar(NOSSO + ' She writes another line in Cartoons.')
    const w = await abrirFilm(s)
    checa('mudou em Cartoons: é outro texto, sem o vínculo', w.escrito().includes('another line') && w.etiqueta() === '')
  }
  if (caso('temporada')) {
    // A oferta por dentro tem guardião próprio (test-temporada-portas-2612): aqui, que ela só aparece quando o servidor a manda, e leva a história.
    const local = new Map(), oferta = { episodios: 8, preco: { texto: '$49', centavos: 4900 }, historia: { ideia: P.texto, lingua: 'en', visual: 'animated3d', filme: null, mesmo: false } }, faz = p => p['data-temporada-porta'] === 'box'
    checa('sem oferta do servidor, a caixa é a de antes', (await abrirFilm(new Map(), { local: new Map() })).achar(faz).length === 0)
    const t = await abrirFilm(new Map(), { local, proximo: { ...P, temporada: oferta } }), porta = t.um(faz, 'porta'); await t.assentar()
    await porta.props.children[0].props.onClick(); await t.assentar()
    checa('com ela, leva a história para a temporada', t.log.pushes.join() === '/create/series' && (d => d?.ideia === P.texto && d.escolhas.visual === 'animated3d')(JSON.parse(local.get('kineo:season-draft:v1:' + CONTA) ?? 'null')))
  }
  if (caso('desligada')) {
    const f = { ...fontes, [REGRA]: (fontes[REGRA] ?? ler(REGRA)).replace("PROXIMO_NA_CAIXA_2612 = 'public'", "PROXIMO_NA_CAIXA_2612 = 'off'") }, guardada = fontes
    fontes = f; const t = await abrirFilm(); fontes = guardada
    checa('desligada, a caixa abre vazia e nada é lido', t.escrito() === '' && !t.perguntou())
  }
  return erros
}

const ROTEIRO = 'HOOK\nThe lighthouse keeper returns to the empty shore.\n\nMICRO REWARD\nA second lamp is burning where no tower stands.\n\nESCALATION\nThe keeper rows toward the lighthouse lamp.\n\nPAYOFF\nBy nightfall he knows who lit it.'
async function servidor(fontes, so) {
  const erros = [], checa = (n, certo) => { if (!certo) erros.push(n) }
  if (so && so !== 'servidor') return erros
  const AGORA = Date.parse('2026-12-26T12:00:00Z'), nasceu = '2026-12-25T12:00:00Z'
  const filme = { id: ID, title: 'The keeper of the lamp', topic: 'A lighthouse keeper sees a lamp on the shore', script: 'A lighthouse keeper watches the shore. A strange lamp answers his own.', duration: 15.4, thumbnail_url: 'https://x.test/a.jpg', video_url: 'https://x.test/a.mp4', enhanced_url: null, render_id: 'r1', created_at: nasceu }
  const escrito = { created_at: nasceu, metadata: { title: 'The second lamp', script: ROTEIRO, words: 40, episodeNumber: 2, markersVia: null } }
  const rodar = async ({ f = filme, e = escrito, pedido = [], recibo = { engine: 'seedance', seconds: 15, language: 'en', aspect: '9:16', look: 'photoreal' }, desenho = null } = {}) => {
    const consultas = [], banco = linhas => ({ from: tabela => { const c = { tabela, filtros: {} }; consultas.push(c); const q = new Proxy({}, { get: (_, k) => k === 'then' ? (ok => ok({ data: linhas(c), error: null })) : (...a) => { if (k === 'eq') c.filtros[a[0]] = a[1]; return q } }); return q } })
    globalThis.__recibo = { recibo, desenho }
    const t = abrir({ fontes: { 'lib/library/cartoonSequelServer.ts': 'export async function readCartoonMemory(db: any, u: any, r: any, s: any, c: any, f: any) { const g = (globalThis as any).__recibo; if (g.recibo) f(g.recibo); return g.desenho }', 'lib/library/episodeLookServer.ts': 'export const settingsFromDelivery = (c: any) => c', ...fontes } })
    const p = await t.m('lib/create/proximoNaCaixaServidor2612').proximoDaPessoa({ db: banco(() => f ? [f] : []), servico: banco(c => c.filtros.name === 'next_episode_written' ? (e ? [e] : []) : pedido), chave: 'k', userId: CONTA, agora: AGORA })
    return { p, consultas }
  }
  const { p, consultas } = await rodar()
  checa('devolve o texto já escrito, sem os rótulos', p?.texto.startsWith('The lighthouse keeper returns') && !/HOOK|PAYOFF/.test(p.texto))
  checa('é o episódio 2 da história', p?.numero === 2 && p.serie === 'The keeper of the lamp')
  checa('com os ajustes do filme', p?.ajustes.seconds === 15 && p.ajustes.engine === 'seedance' && p.ajustes.language === 'en')
  checa('toda leitura é só da própria pessoa', consultas.length === 3 && consultas.every(c => c.filtros.user_id === CONTA))
  checa('e só do filme dela', consultas.some(c => c.filtros.session_id === ID))
  checa('sem filme, nada', (await rodar({ f: null })).p === null)
  checa('sem episódio escrito, nada', (await rodar({ e: null })).p === null)
  checa('episódio velho não volta', (await rodar({ e: { ...escrito, created_at: '2026-12-01T12:00:00Z' } })).p === null)
  checa('desenho com personagem continua na tela dele', (await rodar({ recibo: null, desenho: { characterId: 'leo' } })).p === null)
  checa('sem o recibo do filme, nada', (await rodar({ recibo: null })).p === null)
  checa('fora do assunto, nada', (await rodar({ e: { ...escrito, metadata: { ...escrito.metadata, title: 'Bread', script: 'HOOK\nTwo owls open a bakery on the moon today.\nPAYOFF\nEvery loaf floats away before breakfast.' } } })).p === null)
  const es = 'HOOK\nEl farero vuelve a la orilla con la luz de siempre, pero no hay nadie.\nPAYOFF\nLighthouse keeper shore: la historia de los barcos que no llegan y que nadie espera en el puerto.'
  checa('noutra língua, nada', (await rodar({ f: { ...filme, script: 'The lighthouse keeper watches the shore and the lamp, and he knows that they are not alone with the sea.' }, e: { ...escrito, metadata: { ...escrito.metadata, script: es } } })).p === null)
  checa('filme que já era continuação fica sem número', (await rodar({ pedido: [{ created_at: nasceu }] })).p?.numero === null)
  const m = (await rodar({ f: { ...filme, topic: 'Episode 3 of my series "The Lamp". A lighthouse keeper on the shore' } })).p
  checa('a série que tem número segue a conta', m?.numero === 4 && m.serie === 'The Lamp')
  const nome = async title => (await rodar({ f: { ...filme, title, topic: 'A lighthouse keeper sees a lamp on the shore' } })).p?.serie
  for (const [de, para] of [
    ["A boy pedals his grandfather's bicycle, delivering letters nobody wrote to the shore", "A boy pedals his grandfather's bicycle"],
    ['The keeper of the lamp: how one night on the shore changed everything he knew', 'The keeper of the lamp'],
    ['The last lighthouse keeper — a true account of the winter without any ships', 'The last lighthouse keeper'],
    ['The keeper, the lamp, the shore and every single ship that never once came home', 'The keeper, the lamp'],
    ['The old lighthouse keeper counts 10,000 waves before the morning light comes back', 'The old lighthouse keeper counts 10,000 waves before the…'],
    ['Mia, a lighthouse keeper who watches the shore through the longest winter ever', 'Mia, a lighthouse keeper who watches the shore through the…'],
    ['The keeper of the lamp', 'The keeper of the lamp'],
  ]) checa('nome: ' + para, await nome(de) === para)
  const rota = fontes[ROTA] ?? ler(ROTA), lib = fontes[SERVIDOR] ?? ler(SERVIDOR)
  checa('nenhum modelo, nenhuma escrita, nenhum pedido pela rede', !/openai|fetch\(|\.insert\(|\.update\(|\.upsert\(|\.rpc\(/i.test(rota + lib) && rota.includes('if (!user) return responder(null, 401)') && rota.includes("'private, no-store'") && rota.includes('userId: user.id'))
  return erros
}

const soltos = []; process.on('unhandledRejection', e => soltos.push('solto: ' + e?.message))
const rodar = async (fontes = {}, so) => [...await telas(fontes, so), ...await servidor(fontes, so), ...soltos.splice(0)]
const certo = await rodar()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
const troca = (f, de, para) => { const t = ler(f); if (t.split(de).length !== 2) throw new Error('sem alvo único: ' + f + ' ' + de.slice(0, 80)); return { [f]: t.replace(de, () => para) } }
const MUTANTES = [
  ['não preenche', 'abre', troca(TELA, '      setTexto(p.texto)\n', '')],
  ['sem etiqueta', 'abre', troca(FILME, '        {destacar && c.proximo && <EtiquetaDoProximo {...c.proximo} />}\n', '')],
  ['abre em 60 s', 'abre', troca(TELA, 'if (a.seconds && !entry?.duration) setDuracao', 'if (false && a.seconds) setDuracao')],
  ['o nosso texto vira ideia dela', 'abre', troca(TELA, "texto: texto === proximo?.texto && !proximoPedido.current && !checkoutId ? '' : texto, base", 'texto, base')],
  ['não conta', 'abre', troca(TELA, 'void trackEvent(PROXIMO_EVENTOS.preencheu', 'void (PROXIMO_EVENTOS.preencheu')],
  ['empurra o botão no celular', 'abre', troca(CSS, 'max-height:7em; }', '}')],
  ['perde o filme de origem', 'cria', troca(TELA, '      setOrigem({ episodioDe: p.filme.id })\n', '')],
  ['volta dos planos vazia', 'cria', troca(TELA, "      guardarIdeiaDaAba(actor, { tela: 'film', texto, base: ideiaInicial, ajustes: { ...ajustes, vozDoLink: initialVoiceMode, checkoutId: restoredCheckout } })\n    }\n    if (origem?.episodioDe)", '    }\n    if (origem?.episodioDe)')],
  ['volta sem etiqueta', 'cria', troca(TELA, '      setSugestao({ dono: actor, p: guardado.proximo })\n', '')],
  ['o episódio pedido volta', 'cria', troca(TELA, '(mostrado?.encerrado && mostrado.proximo.filme.id === p.filme.id) || proximoPedidoHaPouco(caixaLivre, p.filme.id)', 'false')],
  ['qualquer mudança solta', 'cria', troca(REGRA, 'ficou / nossos.length >= 0.5', 'ficou / nossos.length >= 1.5')],
  ['o texto dela leva o nosso filme', 'limpa', troca(TELA, '    setOrigem(antes?.origem)\n', '')],
  ['o tamanho não volta', 'limpa', troca(TELA, 'setDuracao(antes.duracao); setFormato(antes.formato);', '')],
  ['recarregar desfaz o limpar', 'limpa', troca(TELA, "    guardarProximoDaAba(sugestao.dono, proximo, '', true)\n", '')],
  ['a etiqueta fica no texto dela', 'limpa', troca(REGRA, 'ficou / nossos.length >= 0.5', 'ficou / nossos.length >= 0')],
  ['colar soma os dois', 'limpa', troca(FILME, 'Boolean(c.proximo?.intacto || (', 'Boolean((')],
  ['enche por cima do que ela escreve', 'dela', troca(TELA, "if (typedInEditor.current || agora.current.texto.trim() || caixa.current?.value.trim() || agora.current.voiceMode === 'characters') return\n", '\n')],
  ['enche de novo o que ela apagou', 'dela', troca(TELA, 'if (typedInEditor.current || agora.current.texto.trim() ||', 'if (agora.current.texto.trim() ||')],
  ['muda o tamanho que ela escolheu', 'dela', troca(TELA, '    if (touched.current) return\n    const a = p.ajustes', '    const a = p.ajustes')],
  ['o endereço perde', 'dela', troca(TELA, 'if (a.seconds && !entry?.duration) setDuracao', 'if (a.seconds) setDuracao')],
  ['pergunta sempre', 'outros', troca(TELA, "'public' || !proximoNaCaixa || !entry", "'public' || !entry")],
  ['aceita resposta quebrada', 'outros', troca(REGRA, '|| !texto(p.filme.video) || !texto(p.texto)) return null', ') return p')],
  ['a página liga para visitante', 'outros', troca(PAGINA, 'loggedIn && !entry.text && !entry.draftId', '!entry.text && !entry.draftId')],
  ['a caixa da outra conta fica', 'conta', troca(TELA, "teveTexto.current = false; typedInEditor.current = false\n      setTexto('')\n", 'teveTexto.current = false; typedInEditor.current = false\n')],
  ['guarda para a conta nova', 'conta', troca(TELA, 'const proximo = sugestao && !deOutraConta ? sugestao.p : null', 'const proximo = sugestao ? sugestao.p : null')],
  ['a caixa vazia apaga o rascunho de outra conta', 'conta', troca('lib/create/ideiaDaAba2512.ts', 'if (minha(dono)) sessionStorage', 'sessionStorage'), troca(TELA, '      teveTexto.current = false;', '     ')],
  ['o texto que sai é guardado para quem entra', 'conta', troca(TELA, '    if (accountChanged || deOutraConta) return // o texto que está saindo', '    //')],
  ['o texto digitado não tem dono', 'conta', troca(TELA, "    if (actor && texto.trim() && texto !== ideiaInicial && homeIdeaActor.current === undefined) homeIdeaActor.current = actor", '    ')],
  ['visitante perde o texto ao entrar', 'conta', troca(TELA, 'if (actor && texto.trim() && texto !== ideiaInicial', 'if (texto.trim() && texto !== ideiaInicial')],
  ['voltou e a edição não aparece', 'conta', troca(TELA, 'teveTexto.current = false; typedInEditor.current = false', 'teveTexto.current = false')],
  ['uma gaveta só para todas as contas', 'conta', troca(REGRA, "'kineo:proximo-na-caixa:' + dono", "'kineo:proximo-na-caixa'")],
  ['a resposta não diz de quem é', 'conta', troca(REGRA, 'd?.dono === dono ? conferirProximo', 'd ? conferirProximo')],
  ['repete em outra aba', 'conta', troca(TELA, '      marcarProximoPedido(actor, proximo.filme.id)\n', '')],
  ['nunca mais oferece', 'conta', troca(REGRA, ' && Date.now() - v.em <= FAZENDO_MS }', ' }')],
  ['Cartoons corta o vínculo', 'cartoon', troca(TELA, 'setTexto(daAba.texto); religar(daAba.texto, true); return', 'setTexto(daAba.texto); return')],
  ['religa por parecido', 'cartoon', troca(TELA, 'guardado.naCaixa !== voltou', '!aindaEhOProximo(voltou, guardado.proximo.texto)')],
  ['a temporada não leva a história', 'temporada', troca('components/temporada/Oferta.tsx', 'ideia: historia.ideia,', "ideia: '',")],
  ['a chave não desliga', 'desligada', troca(TELA, "if (PROXIMO_NA_CAIXA_2612 !== 'public' || !proximoNaCaixa", 'if (!proximoNaCaixa')],
  ['o nome corta a palavra no celular', 'abre', troca(CSS, 'line-height:1.4; white-space:normal;', 'line-height:1.4;')],
  ['a legenda mente', 'abre', troca(FILME, "c.proximo ? { legenda: t('From your last film.') } : {}", '{}')],
  ['a legenda não segue a carta', 'abre', troca(PALCO, 'cartas[frente]?.legenda ?? legenda', 'cartas[0]?.legenda ?? legenda')],
  ['a legenda não volta', 'limpa', troca(PALCO, 'cartas[frente]?.legenda ?? legenda', "'From your last film.'")],
  ['o nome corta no meio da frase', 'servidor', troca(SERVIDOR, 'return ultima ? t.slice(0, ultima.index).trimEnd() : ', 'return ')],
  ['sem reticências', 'servidor', troca(SERVIDOR, "cortarNaPalavra(t, max - 1) + '…'", 'cortarNaPalavra(t, max)')],
  ['número vira pausa', 'servidor', troca(SERVIDOR, '[,;:](?=\\s)', '[,;:]')],
  ['sobra um nome curto demais', 'servidor', troca(SERVIDOR, 'm.index >= NOME_MIN', 'm.index > 0')],
  ['os rótulos aparecem', 'servidor', troca(SERVIDOR, 'const texto = stripScriptMarkersForPreview(escrito.script)', 'const texto = escrito.script')],
  ['lê evento de qualquer um', 'servidor', troca(SERVIDOR, ".select('metadata,created_at').eq('user_id', userId)", ".select('metadata,created_at')")],
  ['episódio velho', 'servidor', troca(SERVIDOR, 'linha && memoriaAindaVale(linha.created_at as string, agora) ?', 'linha ?')],
  ['desenho entra', 'servidor', troca(SERVIDOR, 'if (!escrito || !conferido) return null', 'if (!escrito) return null')],
  ['fora do assunto entra', 'servidor', troca(SERVIDOR, 'if (!episodioFicaNoAssunto(', 'if (false && !episodioFicaNoAssunto(')],
  ['outra língua entra', 'servidor', troca(SERVIDOR, 'if (doFilme && doTexto && doFilme !== doTexto) return null', '')],
  ['repete o número 2', 'servidor', troca(SERVIDOR, 'pedido.error || pedido.data?.length ? null : 2', '2')],
  ['a conta da série se perde', 'servidor', troca(SERVIDOR, 'naMoldura > 2 ? naMoldura : ', '')],
]
let pegos = 0
for (const [nome, caso, ...f] of MUTANTES) { const e = await rodar(Object.assign({}, ...f), caso).catch(x => ['quebrou: ' + x.message]); if (e.length) pegos++; else console.error('NÃO PEGO: ' + nome) }
console.log(`EPISODIO-NA-CAIXA-2612: certo · ${pegos}/${MUTANTES.length} defeitos pegos`)
if (pegos !== MUTANTES.length) process.exit(1)
