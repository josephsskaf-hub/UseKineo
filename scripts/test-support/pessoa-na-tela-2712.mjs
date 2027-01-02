// SUBIU-E-CONTINUOU-2712 · SAIDA-DA-PAREDE-2712 — uma pessoa numa tela inteira: as telas e as rotas são as de verdade; a Stripe, o banco, o escritor e o navegador são de mentira. Sem rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { copia, mundo, respira } from './mundo-da-troca-2612.mjs'
import { abrir } from './tela-viva-2312.mjs'

export const GERADOR = 'app/(dashboard)/generate/GenerateClient.tsx', STUDIO = 'app/(dashboard)/studio/StudioClient.tsx', DESENHO = 'components/create/KidsCartoonNaCaixa.tsx', EDITOR = 'components/kidsCartoon/KidsCartoonTemplate.tsx', AVISO = 'components/billing/SubscriberUpgradeNudge.tsx', CORES = 'components/siteNovo/filmEditionStyle.ts', DIA = 86_400
export const le = (arquivo, troca) => { const t = fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n'); if (troca?.[1] !== arquivo) return t; assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única`); return t.replace(troca[2], () => troca[3]) }
export const LONGA = 'A lighthouse keeper named Elias finds a letter on his table. The date on it is tomorrow, and the handwriting is his own. It says that he must not light the lamp tonight. He thinks about the ships out there, climbs the stairs and lights it anyway. Then something answers from the dark sea and calls him by his name, again and again, until the morning comes.' // mais do que cabe em 15 s de fala
export const IDEIA = 'A lighthouse keeper finds a letter written tomorrow', PRONTO = 'The letter was dated tomorrow. Elias read it twice. The ink was still wet. It told him not to light the lamp tonight. He lit it anyway, and a ship answered from the dark.'
const ROTEIRO = '[Pexels: A lighthouse keeper opens an old letter]\nThe letter was dated tomorrow. Elias read it twice.\n\n[Pexels: Wet ink on yellow paper]\nThe ink was still wet.\n\n[Pexels: The dark lamp room at dusk]\nIt told him not to light the lamp tonight.'
const analise = { title: 'The letter', summary: 'A keeper and a letter', niche: 'mystery', scenePlan: ['a', 'b'], hook: 'The letter was dated tomorrow.', voiceover_script: PRONTO, scenes: [{ voiceover: PRONTO }], hashtags: ['#lighthouse'] }

/** Uma pessoa no Creator, no meio do mês, com `saldo` créditos sobrando do plano. */
export const pessoa = (saldo) => { const m = mundo({ conta: { plan: 'basic', video_credits: 150 } }); m.hora.agora = (m.sub.current_period_end - 20 * DIA) * 1000; if (saldo < 150) m.gasta(150 - saldo); return m }

/** Uma tela inteira no endereço dela, com a pessoa dentro (`quem` = a conta; null = visita). `casa(caminho, corpo, endereco)` = o que o servidor devolve além da troca e do saldo; o que ela não conhece é 404. */
export async function tela(m, arquivo, props, url, casa, troca, sessaoDeAntes = [], { quem = 'u1' } = {}) {
  let olha = null
  const trocas = Array.isArray(troca?.[0]) ? troca : troca ? [troca] : []
  const fontes = Object.fromEntries(trocas.map(t => [t[1], le(t[1], t)])), pedidos = [], idas = [], ouvintes = {}
  assert.equal(Object.keys(fontes).length, trocas.length, 'uma alteração por arquivo')
  const elemento = (tipo) => { const el = { tipo, open: false, showModal() { el.open = true }, close() { el.open = false }, focus() {}, blur() {}, scrollTo() {}, scrollIntoView() {}, addEventListener() {}, removeEventListener() {}, play: async () => {}, pause() {}, contains: () => false, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }), style: {}, isConnected: true }; return el }
  const aba = abrir({ fontes, elemento, caminho: url.split('?')[0], conta: () => quem, soQuandoMuda: true, comoNoNavegador: true, aoDesenhar: () => olha?.() }), G = globalThis, W = G.window
  // o que o simulador de tela ainda não tinha: estes hooks, os outros eventos, a aba com endereço vivo e o armazenamento que se deixa percorrer
  Object.assign(aba.m('react'), { useSyncExternalStore: (_ouve, agora) => agora(), useTransition: () => [false, (f) => f()], useDeferredValue: (v) => v, useImperativeHandle() {} })
  const eventos = aba.m('@/lib/analytics'); for (const [, nome] of fs.readFileSync('lib/analytics.ts', 'utf8').matchAll(/^export (?:async )?function (\w+)/gm)) eventos[nome] ??= () => undefined
  let ende = new URL(url, 'https://www.usekineo.com'), busca = new URLSearchParams(ende.search), espera = null; const acorda = new Set(), nav = aba.m('next/navigation'), rota = nav.useRouter(); nav.useRouter = () => ({ ...rota, replace: (u) => idas.push(u) }); nav.useSearchParams = () => { acorda.add(aba.m('react').useState(0)[1]); return busca } // mudar o endereço redesenha quem o lê
  const lugar = {}, vai = (u, semONext = false) => { ende = new URL(u, ende); Object.assign(lugar, { search: ende.search, pathname: ende.pathname, href: ende.href, origin: ende.origin, hash: '' }); if (semONext) return; busca = new URLSearchParams(ende.search); for (const f of acorda) f((n) => n + 1) }; // direto no navegador, sem passar pelo Next, o endereço muda e a tela não
  vai(url); Object.assign(lugar, { assign: (u) => idas.push(u), replace: (u) => idas.push(u), reload() {} })
  const historia = { state: null, replaceState: (_e, _t, u) => u && vai(u), pushState() {} }, sessao = { get length() { return aba.log.sessao.size }, key: (i) => [...aba.log.sessao.keys()][i] ?? null, getItem: (k) => aba.log.sessao.get(k) ?? null, setItem: (k, v) => aba.log.sessao.set(k, String(v)), removeItem: (k) => aba.log.sessao.delete(k) }
  Object.assign(G, { HTMLElement: class {}, HTMLDialogElement: class { showModal() {} }, location: lugar, history: historia, History: { prototype: { replaceState: (_e, _t, u) => u && vai(u, true) } }, sessionStorage: sessao })
  Object.assign(G.document, { visibilityState: 'visible', hidden: false, body: { prepend() {}, style: {}, dataset: {} }, head: { appendChild() {} }, getElementById: () => null, createElement: () => ({ remove() {}, style: {}, setAttribute() {}, appendChild() {} }), documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, setAttribute() {}, getAttribute: () => null, classList: { add() {}, remove() {}, contains: () => false } } })
  Object.assign(W, { location: lugar, history: historia, sessionStorage: sessao, confirm: () => assert.fail('a caixa do navegador'), scrollTo() {}, innerWidth: 1280, innerHeight: 800, setTimeout, clearTimeout, setInterval, clearInterval, requestIdleCallback: (f) => (f(), 1), cancelIdleCallback() {}, addEventListener: (n, f) => (ouvintes[n] ??= new Set()).add(f), removeEventListener: (n, f) => ouvintes[n]?.delete(f), dispatchEvent: (e) => { for (const f of [...ouvintes[e.type] ?? []]) f(e); return true } })
  const sb = aba.m('@/lib/supabase/client'), cria = sb.createClient, conta = { id: 'u1', email: 'pessoa@exemplo.test' }; sb.createClient = () => { const c = cria(); Object.assign(c.auth, { getUser: async () => ({ data: { user: conta } }), getSession: async () => ({ data: { session: { user: conta } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }); return c }
  G.fetch = async (endereco, init = {}) => {
    const caminho = String(endereco).split('?')[0], corpo = typeof init.body === 'string' ? JSON.parse(init.body) : null, sai = (o, status = 200) => ({ ok: status < 400, status, headers: { get: () => null }, json: async () => copia(o), text: async () => JSON.stringify(o) }), p = m.perfil.plan
    if (caminho === '/api/stripe/change-plan') { const r = init.method === 'POST' ? await m.R.POST({ json: async () => corpo }) : await m.R.GET(); if (corpo) pedidos.push([caminho + (corpo.preview ? '?preview' : ''), corpo]); return sai(r.body, r.status) }
    pedidos.push([caminho, corpo]); const [resposta, status] = await casa(caminho, corpo, String(endereco)) ?? []; if (espera && /\/credits$/.test(caminho)) await espera
    if (resposta) return sai(resposta, status)
    if (caminho === '/api/credits' || caminho === '/api/me/credits') return sai({ credits: m.perfil.video_credits, plan: p, hasPaid: true, isStarter: false, isCreator: p === 'basic', isStudio: p === 'pro', entitlementsResolved: true, entitlementTier: p === 'pro' ? 'studio' : 'creator', filmsDelivered: 4, trialActive: false, seedance15: true, kineo1: false })
    if (caminho === '/api/me/plan') return sai({ plan: p })
    return sai({}, 404)
  }
  const t = {
    m, aba, pedidos, idas, sessao, de: (caminho) => pedidos.filter(([c]) => c === caminho).map(([, c]) => c), acha: aba.achar, texto: (no) => aba.texto(no).replace(/\s+/g, ' ').trim(), assenta: async (n = 6) => { for (let i = 0; i < n; i++) { await respira(); await aba.assentar() } }, classe: (c) => aba.achar((p) => p.className === c)[0],
    botao: (re) => aba.achar((p, tipo) => tipo === 'button' && re.test(t.texto({ props: p })))[0], clica: async (no, nome = 'botão') => { assert.ok(no, nome + ' na tela'); no.props.onClick({ preventDefault() {}, stopPropagation() {}, currentTarget: { focus() {} }, target: { closest: () => null } }); await t.assenta() },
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
export const gerador = async (m, { texto = IDEIA, modo = 'ai', segundos = 60, mais = {}, casa = () => null, troca, sessaoDeAntes }) => {
  const url = '/studio/create?' + new URLSearchParams({ engine: 'seedance', prompt: texto, duration: String(segundos), studio: '1', autoanalyze: '1', script_mode: modo, ...mais })
  const responde = (c, corpo) => casa(c, corpo) ?? (c === '/api/generate-script' ? [{ script: ROTEIRO, language: 'en' }] : c === '/api/analyze-idea' ? [analise] : c === '/api/compose/active' ? [{ state: 'none' }] : c === '/api/generate-video-cinematic' ? [{ error: 'fim do teste' }, 500] : null)
  return tela(m, GERADOR, { initialViralPrompt: '', initialUserId: 'u1', initialChipSeed: .5, refusalNotice: null, kineo1Visible: null, fluxoA: true, seedance15: true }, url, responde, troca, sessaoDeAntes)
}
export const FILMES = '/api/generate-video-cinematic', ESCRITOR = '/api/generate-script', ANALISE = '/api/analyze-idea', CLIQUE = 'kineo:studio:go:v1'

export function roteiros0101(t, leituras = []) {
  const pedidos = t.de(ESCRITOR)
  assert.deepEqual(pedidos.filter(p => p.estilo_apenas_0101 === true), leituras, 'leituras avulsas de estilo')
  return pedidos.filter(p => p.estilo_apenas_0101 !== true)
}

