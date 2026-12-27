// SUBIU-E-CONTINUOU-2712 — a pessoa escreveu, faltou crédito e ela subiu de plano ali mesmo. Ao fechar a janela ela continua de onde parou: o mesmo texto, as mesmas escolhas, o saldo novo já contado e o botão de
// criar aberto. Nada é gasto antes desse botão, e um clique pede um filme. As telas e a rota da troca são as de verdade; a Stripe, o banco, o escritor e o navegador são de mentira. Sem rede.
//   filme:   vem da caixa do Film, que leva ao gerador; a parede abre antes do roteiro. É o caminho de quem já assina;
//   revisao: o crédito faltou no botão de criar, com o roteiro na tela; e quem mudou o texto continua com o texto mudado;
//   desenho: o aviso na revisão do desenho, antes do clique e depois da recusa do servidor;
//   studio:  o aviso no Studio avançado;
//   comum:   quem tem crédito não passa por nada disto: o filme começa do clique dela, e a tela de opções não aparece nem por um instante.
// Rodar uma parte só: node scripts/test-subiu-e-continuou-2712.mjs <cena> [0 = sem contraprovas, ou 1/2 = a primeira metade delas]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { copia, mundo, respira } from './test-support/mundo-da-troca-2612.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const GERADOR = 'app/(dashboard)/generate/GenerateClient.tsx', STUDIO = 'app/(dashboard)/studio/StudioClient.tsx', DESENHO = 'components/create/KidsCartoonNaCaixa.tsx', EDITOR = 'components/kidsCartoon/KidsCartoonTemplate.tsx', AVISO = 'components/billing/SubscriberUpgradeNudge.tsx', CORES = 'components/siteNovo/filmEditionStyle.ts', DIA = 86_400
const le = (arquivo, troca) => { const t = fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n'); if (troca?.[1] !== arquivo) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
const LONGA = 'A lighthouse keeper named Elias finds a letter on his table. The date on it is tomorrow, and the handwriting is his own. It says that he must not light the lamp tonight. He thinks about the ships out there, climbs the stairs and lights it anyway. Then something answers from the dark sea and calls him by his name, again and again, until the morning comes.' // mais do que cabe em 15 s de fala
const IDEIA = 'A lighthouse keeper finds a letter written tomorrow', PRONTO = 'The letter was dated tomorrow. Elias read it twice. The ink was still wet. It told him not to light the lamp tonight. He lit it anyway, and a ship answered from the dark.'
const ROTEIRO = '[Pexels: A lighthouse keeper opens an old letter]\nThe letter was dated tomorrow. Elias read it twice.\n\n[Pexels: Wet ink on yellow paper]\nThe ink was still wet.\n\n[Pexels: The dark lamp room at dusk]\nIt told him not to light the lamp tonight.'
const analise = { title: 'The letter', summary: 'A keeper and a letter', niche: 'mystery', scenePlan: ['a', 'b'], hook: 'The letter was dated tomorrow.', voiceover_script: PRONTO, scenes: [{ voiceover: PRONTO }], hashtags: ['#lighthouse'] }

/** Uma pessoa no Creator, no meio do mês, com `saldo` créditos sobrando do plano. */
const pessoa = (saldo) => { const m = mundo({ conta: { plan: 'basic', video_credits: 150 } }); m.hora.agora = (m.sub.current_period_end - 20 * DIA) * 1000; if (saldo < 150) m.gasta(150 - saldo); return m }

/** Uma tela inteira no endereço dela, com a pessoa dentro. `casa(caminho, corpo)` = o que o servidor devolve além da troca e do saldo; o que ela não conhece é 404. */
async function tela(m, arquivo, props, url, casa, troca, sessaoDeAntes = []) {
  let olha = null
  const fontes = troca ? { [troca[1]]: le(troca[1], troca) } : {}, pedidos = [], idas = [], ouvintes = {}
  const elemento = (tipo) => { const el = { tipo, open: false, showModal() { el.open = true }, close() { el.open = false }, focus() {}, blur() {}, scrollTo() {}, scrollIntoView() {}, addEventListener() {}, removeEventListener() {}, play: async () => {}, pause() {}, contains: () => false, getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }), style: {}, isConnected: true }; return el }
  const aba = abrir({ fontes, elemento, caminho: url.split('?')[0], conta: () => 'u1', soQuandoMuda: true, aoDesenhar: () => olha?.() }), G = globalThis, W = G.window
  // o que o simulador de tela ainda não tinha: estes hooks, os outros eventos, a aba com endereço vivo e o armazenamento que se deixa percorrer
  Object.assign(aba.m('react'), { useSyncExternalStore: (_ouve, agora) => agora(), useTransition: () => [false, (f) => f()], useDeferredValue: (v) => v, useImperativeHandle() {} })
  const eventos = aba.m('@/lib/analytics'); for (const [, nome] of fs.readFileSync('lib/analytics.ts', 'utf8').matchAll(/^export (?:async )?function (\w+)/gm)) eventos[nome] ??= () => undefined
  let ende = new URL(url, 'https://www.usekineo.com'), busca = new URLSearchParams(ende.search), espera = null; const acorda = new Set(), nav = aba.m('next/navigation'); nav.useSearchParams = () => { acorda.add(aba.m('react').useState(0)[1]); return busca } // mudar o endereço redesenha quem o lê
  const lugar = {}, vai = (u) => { ende = new URL(u, ende); busca = new URLSearchParams(ende.search); Object.assign(lugar, { search: ende.search, pathname: ende.pathname, href: ende.href, origin: ende.origin, hash: '' }); for (const f of acorda) f((n) => n + 1) }; vai(url); Object.assign(lugar, { assign: (u) => idas.push(u), replace: (u) => idas.push(u), reload() {} })
  const historia = { state: null, replaceState: (_e, _t, u) => u && vai(u), pushState() {} }, sessao = { get length() { return aba.log.sessao.size }, key: (i) => [...aba.log.sessao.keys()][i] ?? null, getItem: (k) => aba.log.sessao.get(k) ?? null, setItem: (k, v) => aba.log.sessao.set(k, String(v)), removeItem: (k) => aba.log.sessao.delete(k) }
  Object.assign(G, { HTMLDialogElement: class { showModal() {} }, location: lugar, history: historia, History: { prototype: historia }, sessionStorage: sessao })
  Object.assign(G.document, { visibilityState: 'visible', hidden: false, body: { style: {}, dataset: {} }, head: { appendChild() {} }, getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }), documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, setAttribute() {}, getAttribute: () => null, classList: { add() {}, remove() {}, contains: () => false } } })
  Object.assign(W, { location: lugar, history: historia, sessionStorage: sessao, confirm: () => assert.fail('a caixa do navegador'), scrollTo() {}, innerWidth: 1280, innerHeight: 800, setTimeout, clearTimeout, setInterval, clearInterval, requestIdleCallback: (f) => (f(), 1), cancelIdleCallback() {}, addEventListener: (n, f) => (ouvintes[n] ??= new Set()).add(f), removeEventListener: (n, f) => ouvintes[n]?.delete(f), dispatchEvent: (e) => { for (const f of [...ouvintes[e.type] ?? []]) f(e); return true } })
  const sb = aba.m('@/lib/supabase/client'), cria = sb.createClient, conta = { id: 'u1', email: 'pessoa@exemplo.test' }; sb.createClient = () => { const c = cria(); Object.assign(c.auth, { getUser: async () => ({ data: { user: conta } }), getSession: async () => ({ data: { session: { user: conta } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }); return c }
  G.fetch = async (endereco, init = {}) => {
    const caminho = String(endereco).split('?')[0], corpo = typeof init.body === 'string' ? JSON.parse(init.body) : null, sai = (o, status = 200) => ({ ok: status < 400, status, headers: { get: () => null }, json: async () => copia(o), text: async () => JSON.stringify(o) }), p = m.perfil.plan
    if (caminho === '/api/stripe/change-plan') { const r = init.method === 'POST' ? await m.R.POST({ json: async () => corpo }) : await m.R.GET(); if (corpo) pedidos.push([caminho + (corpo.preview ? '?preview' : ''), corpo]); return sai(r.body, r.status) }
    pedidos.push([caminho, corpo]); const [resposta, status] = casa(caminho, corpo) ?? []; if (espera && /\/credits$/.test(caminho)) await espera
    if (resposta) return sai(resposta, status)
    if (caminho === '/api/credits' || caminho === '/api/me/credits') return sai({ credits: m.perfil.video_credits, plan: p, hasPaid: true, isStarter: false, isCreator: p === 'basic', isStudio: p === 'pro', entitlementsResolved: true, entitlementTier: p === 'pro' ? 'studio' : 'creator', filmsDelivered: 4, trialActive: false, seedance15: true, kineo1: false })
    if (caminho === '/api/me/plan') return sai({ plan: p })
    return sai({}, 404)
  }
  const t = {
    m, aba, pedidos, idas, sessao, de: (caminho) => pedidos.filter(([c]) => c === caminho).map(([, c]) => c), acha: aba.achar, texto: (no) => aba.texto(no).replace(/\s+/g, ' ').trim(), assenta: async (n = 6) => { for (let i = 0; i < n; i++) { await respira(); await aba.assentar() } }, classe: (c) => aba.achar((p) => p.className === c)[0],
    botao: (re) => aba.achar((p, tipo) => tipo === 'button' && re.test(t.texto({ props: p })))[0], clica: async (no, nome = 'botão') => { assert.ok(no, nome + ' na tela'); no.props.onClick({ preventDefault() {}, stopPropagation() {}, currentTarget: {}, target: {} }); await t.assenta() },
    aviso: () => aba.achar((p) => p['data-kineo'] === 'subscriber-upgrade').length, caixa: () => aba.achar((_, tipo) => tipo === 'dialog').length,
    /** Sobe para o Studio pelo aviso, e vê como acabou. A tela ainda não sabe de nada. */
    sobe: async () => { await t.clica(aba.achar((p) => p['data-kineo'] === 'subscriber-upgrade-switch')[0], 'o aviso'); assert.equal(t.caixa(), 1); await t.clica(t.classe('td-paga'), 'pagar'); assert.deepEqual(m.fim(), ['pro', m.perfil.video_credits, 'pro']); assert.deepEqual([t.texto(t.classe('td-feito')), t.texto(t.classe('td-paga')), t.classe('td-paga').type, t.classe('td-fica')], ['You’re on Studio', 'Continue my film', 'button', undefined]) },
    /** Fecha a janela. Reler o saldo demora: quem conta na hora é o que a troca respondeu. */
    continua: async () => { espera = new Promise(() => {}); await t.clica(t.classe('td-paga'), 'Continue my film'); await t.assenta(8); assert.equal(t.caixa(), 0) },
    ate: async (pronto, nome) => { for (let i = 0; i < 40 && !pronto(); i++) { await new Promise((r) => setTimeout(r, 50)); await t.assenta(2) } assert.ok(pronto(), nome) },
  }
  const calada = [console.error, console.warn]; console.error = console.warn = () => {}; t.fala = () => { [console.error, console.warn] = calada }
  for (const [k, v] of sessaoDeAntes) sessao.setItem(k, v)
  t.opcoes = 0; olha = () => { if (t.botao(/^Generate · \d+ credits$/)) t.opcoes++ }
  await aba.montar(React.createElement(aba.m(arquivo.replace(/\.tsx$/, '')).default, props)); await t.assenta(); return t
}
/** O gerador, como a caixa do Film o abre: o pedido no endereço e o clique dela guardado na aba. */
const gerador = async (m, { texto = IDEIA, modo = 'ai', segundos = 60, mais = {}, casa = () => null, troca, sessaoDeAntes }) => {
  const url = '/studio/create?' + new URLSearchParams({ engine: 'seedance', prompt: texto, duration: String(segundos), studio: '1', autoanalyze: '1', script_mode: modo, ...mais })
  const responde = (c, corpo) => casa(c, corpo) ?? (c === '/api/generate-script' ? [{ script: ROTEIRO, language: 'en' }] : c === '/api/analyze-idea' ? [analise] : c === '/api/compose/active' ? [{ state: 'none' }] : c === '/api/generate-video-cinematic' ? [{ error: 'fim do teste' }, 500] : null)
  return tela(m, GERADOR, { initialViralPrompt: '', initialUserId: 'u1', initialChipSeed: .5, refusalNotice: null, kineo1Visible: null, fluxoA: true, seedance15: true }, url, responde, troca, sessaoDeAntes)
}
const FILMES = '/api/generate-video-cinematic', ESCRITOR = '/api/generate-script', ANALISE = '/api/analyze-idea', CLIQUE = 'kineo:studio:go:v1'

const cenas = {
  filme: async (troca) => {
    // a ideia vira roteiro para revisar. O texto dela, palavra por palavra, vai direto ao botão de criar, e também a ideia que não cabe em 15 s e a que o escritor não conseguiu escrever: nenhum deles passa pela revisão
    for (const [nome, o, botao, quantas = 1] of [['ideia', { texto: IDEIA, modo: 'ai', segundos: 60 }, /^Looks right — create my film$/], ['palavra por palavra', { texto: PRONTO, modo: 'verbatim', segundos: 35 }, /^Generate · \d+ credits$/], ['palavra por palavra, 15 s', { texto: 'The letter was dated tomorrow. Elias read it twice. The ink was still wet. He lit the lamp anyway, and a ship answered from the dark.', modo: 'verbatim', segundos: 15 }, /^Generate · \d+ credits$/], ['ideia longa, 15 s', { texto: LONGA, modo: 'ai', segundos: 15 }, /^Generate · \d+ credits$/, 2], ['o escritor falhou', { texto: IDEIA, modo: 'ai', segundos: 60, casa: (c) => (c === ESCRITOR ? [{ error: 'Try again.' }, 500] : null) }, /^Generate · \d+ credits$/, 2]]) {
      const m = pessoa(5), t = await gerador(m, { ...o, troca }), escritas = () => [...t.de(ESCRITOR), ...t.de(ANALISE)]
      t.sessao.setItem(CLIQUE, JSON.stringify({ t: Date.now(), engine: 'seedance', prompt: o.texto, language: 'en' })) // o clique em "Generate video", há poucos segundos
      assert.deepEqual([t.aviso(), t.caixa(), escritas().length, t.de(FILMES).length], [1, 0, 0, 0], nome + ': a parede abre antes do roteiro')
      // na parede, o fundo azul da casa antiga vira a cor da ação: o botão da recarga, que é um link, leva a letra que se lê sobre ela
      assert.match(le(AVISO), /dark: \{[^}]*primary: '#2997ff'/); assert.match(le(CORES, troca), /\.site-film-edition a\[style\]\[style\*="background: rgb\(41, 151, 255\)"\] \{ color: var\(--sp-action-ink\)!important; \}/)
      await t.sobe(); assert.deepEqual([t.aviso(), escritas().length], [1, 0], nome + ': enquanto ela não fecha, nada anda'); const perguntas = t.de('/api/compose/active').length
      await t.continua(); await t.ate(() => escritas().length > 0, nome + ': o roteiro anda'); await t.assenta(8); assert.ok(t.botao(botao), nome + ': o botão de criar aparece, e não "Starting your film"')
      assert.deepEqual([t.aviso(), t.idas, t.botao(botao).props.disabled ?? false, t.de(FILMES).length, m.perfil.video_credits], [0, [], false, 0, 320], nome + ': o botão está aberto, e nada foi gasto'); assert.equal(t.de('/api/compose/active').length, perguntas, nome + ': o saldo novo já conta, a parede não pergunta de novo')
      // o mesmo pedido: o texto, a duração e o modo que estavam na caixa
      const [escrito] = escritas(); assert.equal(escritas().length, quantas, nome); assert.deepEqual(o.modo === 'ai' ? [escrito.topic, escrito.targetSeconds] : [escrito.prompt, escrito.duration, escrito.scriptMode], o.modo === 'ai' ? [o.texto, o.segundos] : [o.texto, o.segundos, 'verbatim'], nome)
      await t.clica(t.botao(botao), 'criar'); await t.ate(() => t.de(FILMES).length > 0, nome + ': criar pede o filme'); await t.assenta(8); const [filme] = t.de(FILMES); assert.deepEqual([t.de(FILMES).length, filme.duration, t.aviso()], [1, o.segundos, 0], nome + ': um clique, um filme, sem parede'); if (o.modo === 'verbatim') assert.ok(JSON.stringify(filme).includes(o.texto.slice(0, 60)), nome + ': o texto dela'); t.fala()
    }
  },
  revisao: async (troca) => {
    // o roteiro já está na tela e o saldo caiu noutra aba: criar abre a parede; depois de subir, o mesmo roteiro continua ali
    { const m = pessoa(60), t = await gerador(m, { troca }); await t.ate(() => t.botao(/create my/i), 'o roteiro para revisar'); const caixaDoTexto = () => t.acha((_, tipo) => tipo === 'textarea').map((n) => n.props.value), antes = caixaDoTexto(); m.gasta(55); globalThis.window.dispatchEvent(new Event('creditsChanged')); await t.assenta()
      await t.clica(t.botao(/create my/i), 'criar'); assert.deepEqual([t.aviso(), t.de(FILMES).length], [1, 0], 'sem crédito, a parede'); await t.sobe(); await t.continua(); assert.deepEqual([t.aviso(), caixaDoTexto(), t.de(ESCRITOR).length, t.de(FILMES).length, t.idas], [0, antes, 1, 0, []], 'o mesmo roteiro, sem escrever outro'); assert.ok(!t.botao(/create my/i).props.disabled)
      await t.clica(t.botao(/create my/i), 'criar'); await t.ate(() => t.de(FILMES).length > 0, 'criar pede o filme'); await t.assenta(8); assert.deepEqual([t.de(FILMES).length, t.aviso()], [1, 0]); t.fala() }
    // o escritor falhou, ela mudou o texto ali mesmo e o crédito faltou: o que continua é o texto mudado, e não o do endereço
    { const m = pessoa(60), NOVO = 'A diver hears a piano at the bottom of the lake', t = await gerador(m, { texto: PRONTO, modo: 'verbatim', segundos: 35, casa: (c) => (c === ANALISE ? [{ error: 'Try again.' }, 500] : null), troca }), campo = () => t.acha((p, tipo) => tipo === 'textarea' && p.onChange && String(p.value ?? '').length > 10)[0]
      await t.ate(campo, 'a caixa de texto com o erro'); campo().props.onChange({ target: { value: NOVO } }); await t.assenta(); assert.equal(campo().props.value, NOVO); m.gasta(55); globalThis.window.dispatchEvent(new Event('creditsChanged')); await t.assenta(); const antes = t.de(ANALISE).length
      await t.clica(t.botao(/^Create my Short$/), 'criar'); assert.equal(t.aviso(), 1); await t.sobe(); await t.continua(); assert.deepEqual([t.aviso(), campo()?.props.value, t.de(ANALISE).length, t.idas], [0, NOVO, antes, []], 'o texto dela, e nada anda sozinho'); assert.ok(!t.botao(/^Create my Short$/).props.disabled); await t.clica(t.botao(/^Create my Short$/), 'criar'); assert.deepEqual([t.aviso(), t.de(ANALISE).at(-1).prompt], [0, NOVO]); t.fala() }
  },
  desenho: async (troca) => {
    const HISTORIA = 'The cloud was shy. One drop fell. The garden smiled.', TEXTO = 'A shy cloud learns to rain on a tiny garden.'
    // `velho` = a tela ainda acha que tem saldo, e quem recusa é o servidor, no clique de criar
    for (const velho of [false, true]) {
      const m = pessoa(5); let recusa = velho, lido = velho ? 200 : null; const casa = (c) => (c === '/api/kids-venda/status' ? [{ cartoon_plan: true, free_film: false }] : c === '/api/kids-cartoon/story' ? [{ script: HISTORIA, caption: 'c' }] : c === '/api/me/credits' && lido ? [{ credits: lido, hasPaid: true }] : c === FILMES ? (recusa ? [{ error: 'You need 10 credits. You have 5.', reason: 'insufficient_credits' }, 402] : [{ error: 'fim do teste' }, 500]) : null)
      const t = await tela(m, DESENHO, { fluxoA: true, showRecreate: false, showClip: false, visitante: false, accountId: 'u1' }, '/create/cartoon', casa, troca), campo = () => t.acha((p) => p.id === 'cx-ideia')[0], criar = () => t.acha((p) => p['data-testid'] === 'cartoon-caixa-generate')[0]
      campo().props.onChange({ target: { value: TEXTO } }); await t.assenta(); await t.clica(t.acha((p) => p['data-testid'] === 'fluxo-ideia-segue')[0], 'gerar'); await t.ate(criar, 'a história para revisar'); assert.equal(campo().props.value, HISTORIA)
      if (velho) { assert.equal(t.aviso(), 0); await t.clica(criar(), 'criar'); lido = null; await t.assenta(); assert.equal(t.de(FILMES).length, 1) } else assert.ok(criar().props.disabled, 'sem crédito, o botão espera')
      assert.equal(t.aviso(), 1); await t.sobe(); recusa = false; await t.continua()
      assert.deepEqual([t.aviso(), campo().props.value, criar().props.disabled ?? false, t.acha((p) => p.role === 'alert').map(t.texto).filter(Boolean), t.de('/api/kids-cartoon/story').length, t.idas], [0, HISTORIA, false, [], 1, []], 'a mesma história, sem a recusa, e o botão aberto'); const antes = t.de(FILMES).length
      await t.clica(criar(), 'criar'); await t.assenta(8); assert.deepEqual([t.de(FILMES).length - antes, JSON.stringify(t.de(FILMES).at(-1)).includes('One drop fell')], [1, true], 'um clique, um desenho, com a história dela'); t.fala()
    }
  },
  studio: async (troca) => {
    const url = '/studio?' + new URLSearchParams({ avancado: '1', engine: 'seedance', duration: '60', prompt: IDEIA }), props = { engineHeroes: {}, bestFilms: [] }, campo = (t) => t.acha((p, tipo) => tipo === 'textarea' && p.value === IDEIA)[0]
    { const m = pessoa(5), t = await tela(m, STUDIO, props, url, () => null, troca), criar = () => t.acha((p, tipo) => tipo === 'button' && /^go /.test(p.className ?? ''))[0]; await t.ate(() => t.aviso(), 'o aviso no Studio'); const falta = Number(/^Need (\d+) more credits$/.exec(t.texto(criar()))?.[1]); assert.ok(falta > 0); await t.sobe(); assert.match(t.texto(criar()), /^Need/, 'enquanto ela não fecha, a tela espera'); await t.continua()
      assert.deepEqual([t.aviso(), Boolean(campo(t)), criar().props.disabled ?? false, t.idas.length + t.aba.log.pushes.length], [0, true, false, 0]); assert.equal(t.texto(criar()), `Generate · ${falta + 5} cr →`, 'o preço do mesmo filme, e não mais o que falta'); await t.clica(criar(), 'criar'); assert.equal(t.aba.log.pushes.length, 1); const vai = new URL(t.aba.log.pushes[0], 'https://x.test'), segundos = Number(vai.searchParams.get('duration'))
      assert.deepEqual([vai.pathname, vai.searchParams.get('prompt'), t.aba.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, segundos)], ['/studio/create', IDEIA, falta + 5], 'o mesmo texto e a mesma duração'); t.fala() }
  },
}

cenas.comum = async (troca) => {
  for (const [nome, o] of [['a ideia, revisada', { texto: IDEIA, modo: 'ai', segundos: 60 }], ['palavra por palavra', { texto: PRONTO, modo: 'verbatim', segundos: 35 }], ['a ideia longa, em 15 s', { texto: LONGA, modo: 'ai', segundos: 15 }]]) {
    const m = pessoa(150), t = await gerador(m, { ...o, troca, sessaoDeAntes: [[CLIQUE, JSON.stringify({ t: Date.now(), engine: 'seedance', prompt: o.texto, language: 'en' })]] })
    if (nome === 'a ideia, revisada') { await t.ate(() => t.botao(/create my/i), 'o roteiro para revisar'); assert.equal(t.de(FILMES).length, 0); await t.clica(t.botao(/create my/i), 'criar') }
    await t.ate(() => t.de(FILMES).length > 0, nome + ': o filme começa sozinho'); assert.deepEqual([t.de(FILMES).length, t.opcoes, t.aviso()], [1, 0, 0], nome + ': um filme, e a tela de opções nunca apareceu'); t.fala()
  }
}

const PAREDE = 'onDone={onSaldoNovo} />}'
const contraprovas = [
  ['a parede só fecha, e o filme não anda', GERADOR, PAREDE, 'onDone={onClose} />}', 'filme'],
  ['o gatilho gasto não é rearmado', GERADOR, "    autoAnalyzeKeyRef.current = null\n    limparMarcasAutoanalyze()\n    setAutoWaitTick((t) => t + 1)\n  }", '    limparMarcasAutoanalyze()\n    setAutoWaitTick((t) => t + 1)\n  }', 'filme'],
  ['a marca da aba manda de volta à caixa', GERADOR, "    autoAnalyzeKeyRef.current = null\n    limparMarcasAutoanalyze()\n    setAutoWaitTick((t) => t + 1)\n  }", '    autoAnalyzeKeyRef.current = null\n    setAutoWaitTick((t) => t + 1)\n  }', 'filme'],
  ['o clique de antes cria o filme sozinho', GERADOR, "    try { sessionStorage.removeItem('kineo:studio:go:v1') } catch { /* sem armazenamento, não há clique guardado */ }\n", '', 'filme'],
  ['a cortina cobre o botão de criar', GERADOR, "  useEffect(() => { if (phase === 'options' && !studioAutoFirePendingRef.current && !studioOneClickFiredRef.current) setVerbatimOrderHeldTick((v) => v + 1) }, [phase, mode, aiEngine, duration])\n", '', 'filme'],
  ['a tela de opções pisca antes do filme', GERADOR, ' && !studioOneClickFiredRef.current) setVerbatimOrderHeldTick(', ') setVerbatimOrderHeldTick(', 'comum'],
  ['o saldo novo não conta na hora', GERADOR, '    if (saldo !== null) setCredits(saldo)\n    setShowUpgradeModal(false)', '    setShowUpgradeModal(false)', 'filme'],
  ['o botão da recarga some na parede', CORES, '.site-film-edition a[style][style*="background: rgb(41, 151, 255)"] { color: var(--sp-action-ink)!important; }\n', '', 'filme'],
  ['o texto do endereço toma o lugar do texto dela', GERADOR, " || prompt.trim() !== pedido) return // o texto", ') return // o texto', 'revisao'],
  ['a recusa por crédito fica na tela do desenho', EDITOR, "    if (stage === 'failed' && needPlans) { setStage('review'); setNeedPlans(false); setError(null) }\n", '', 'desenho'],
  ['o desenho não recebe o saldo', EDITOR, 'readBalance, setBalance: recebeSaldo,', 'readBalance, setBalance: () => {},', 'desenho'],
  ['o aviso não entrega o saldo ao Studio', AVISO, 'if (await caixaDaTroca.current?.termina(result)) onDone?.(result.credits)', 'await caixaDaTroca.current?.termina(result)', 'studio'],
]
const [soCena, semContra] = process.argv.slice(2), rodar = Object.keys(cenas).filter((c) => !soCena || c === soCena); assert.ok(rodar.length, 'cena que não existe')
const fala = [console.error, console.warn], calada = () => { [console.error, console.warn] = fala }
for (const nome of rodar) { try { await cenas[nome]() } catch (e) { calada(); e.message = `cena "${nome}": ${e.message}`; throw e } }
let vivas = 0, acusadas = 0; const [qual, de] = /^\d\/\d$/.test(semContra ?? '') ? semContra.split('/').map(Number) : [1, 1]
if (semContra !== '0') for (const c of contraprovas.filter((c) => rodar.includes(c[4])).filter((_, i) => i % de === qual - 1)) { try { await cenas[c[4]](c); calada(); vivas++; console.log('CONTRAPROVA VIVA: ' + c[0]) } catch (e) { calada(); if (/sem âncora única/.test(e.message)) throw e; acusadas++; if (process.env.VER_CONTRAPROVAS) console.log(`· ${c[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 200)}`) } }
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`subiu de plano e continuou: ${rodar.length} cenas certas, ${acusadas} contraprovas acusadas`)
process.exit(0)
