// JANEIRO-50-3012 — a linha discreta com o preço de janeiro, onde o visitante sem conta decide: home, seis páginas de resposta e /create/film.
// O que ela diz é o que o caixa cobra: a tabela está em scripts/test-janeiro-50-3012.mjs. Aqui: quem vê, quando nasce e some, o clique, e que nada sai do lugar.
// Uso: node scripts/test-linha-de-janeiro-3012.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import { ACABA, DIA, HORA, REGRA, VIRA, aba, linhaNoServidor, relogio, servidor } from './test-support/janeiro-50-3012.mjs'

const h = React.createElement, lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const PECA = 'components/growth/LinhaDeJaneiro.tsx', LIB = 'lib/growth/linhaDeJaneiro3012.ts', CSS = 'components/growth/linhaDeJaneiro.css', PALCO = 'components/homeZero/Palco.tsx', FIM = 'components/seo/FilmEnding.tsx'
const CLAUDE = 'app/kineo-in-claude/GenerateInClaude.tsx', CRIAR = 'components/fluxoA/FilmeNoFluxo.tsx', HOME = 'app/page.tsx', ABA = 'app/create/[tab]/page.tsx'
const FRASE = 'Or start with a plan: first month from $4.50 in January', MEIO = VIRA + 14 * DIA, conta = (perfil) => ({ id: 'u1', criada: new Date(VIRA - 60 * DIA).toISOString(), perfil })
const limpo = (t) => String(t).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

/** Uma página pronta de antemão (o mesmo HTML para todos), aberta agora por esta pessoa. */
async function pronta(agora, { fontes = {}, quem = null, rede, ate = async () => {} } = {}) {
  const c = relogio(agora), srv = servidor({ pessoa: quem, fontes, rede })
  try {
    const a = await aba(srv, { fontes, caminho: '/how-much-do-youtube-shorts-pay' })
    await a.monta(h(a.m('components/growth/LinhaDeJaneiro').default, { lugar: 'answer_top' }, h('p', { id: 'gratis' }, 'free line')))
    const le = () => { const p = a.achar((x) => 'data-linha-janeiro' in x)[0]; return { texto: limpo(a.texto(p ?? '')), escondida: p ? p.props.hidden === true : null, link: a.achar((x, t) => t === 'a')[0]?.props ?? null, frase: a.achar((x) => x.id === 'gratis').length, script: a.achar((_x, t) => t === 'script').length } }
    const agora1 = le(); await ate({ c, a, le }); const r = { ...agora1, depois: le(), pedidos: srv.pedidos.filter((p) => p.startsWith('/api/offers')).length, eventos: a.tab.log.events }
    await a.fecha(); return r
  } finally { c.para() }
}
const noServidor = async (agora, fontes, o) => { const c = relogio(agora); try { return await linhaNoServidor(fontes, o) } finally { c.para() } }
/** O pedacinho que roda antes do primeiro desenho, num navegador com esta data e estes cookies. */
function guardaOLugar(fontes, agora, cookie) {
  const { GUARDA_O_LUGAR } = servidor({ fontes }).carrega(LIB.slice(0, -3)), p = { hidden: true }
  new Function('document', 'Date', GUARDA_O_LUGAR)({ cookie, currentScript: { previousElementSibling: p } }, { now: () => agora }); return !p.hidden
}

async function prova(t = {}) {
  const f = (x) => t[x] ?? lf(x)
  // 1. home e /create/film: o servidor decide ao desenhar. Fora de janeiro, e para quem tem conta, a página é a de sempre, byte a byte
  const gratis = h('p', { className: 'hz-gratis' }, 'free'), soGratis = '<p class="hz-gratis">free</p>'
  for (const [agora, tem] of [[VIRA - DIA, false], [VIRA - 1, false], [VIRA, true], [MEIO, true], [ACABA - 1, true], [ACABA, false], [ACABA + DIA, false]]) {
    const html = await noServidor(agora, t, { children: gratis }), linha = '<p class="linha-janeiro" data-linha-janeiro="home"><a href="/pricing?billing=monthly"><span>Or start with a plan:</span> <b>first month from $4.50 in January</b></a></p>'
    assert.equal(html, tem ? '<div class="com-linha-janeiro">' + soGratis + linha + '</div>' : soGratis, new Date(agora).toISOString())
    assert.equal(await noServidor(agora, t, { children: gratis, comConta: true }), soGratis, 'conta não vê'); assert.equal(limpo(await noServidor(agora, t, { lugar: 'create_film' })), tem ? FRASE : '')
  }
  const { TIER_PRICES } = servidor({ fontes: t }).carrega('lib/checkoutPricing'); assert.ok(['basic', 'pro'].every((x) => TIER_PRICES[x].usd > TIER_PRICES.starter.usd), 'o "from" é o plano mais barato')
  // 2. página pronta de antemão: pergunta uma vez e só escreve com o sim do servidor. Fora de janeiro também pergunta: quem sabe se é janeiro é ele, não a hora do celular
  let r = await pronta(MEIO, { fontes: t }); assert.deepEqual([r.texto, r.escondida, r.frase, r.script, r.pedidos], [FRASE, false, 1, 1, 1])
  for (const agora of [VIRA - 1, ACABA, ACABA + 5 * DIA]) { r = await pronta(agora, { fontes: t }); assert.deepEqual([r.texto, r.escondida, r.frase, r.pedidos], ['', true, 1, 1]) }
  r = await pronta(MEIO, { fontes: t, rede: () => 'cai' }); assert.deepEqual([r.texto, r.frase], ['', 1], 'sem resposta, sem preço')
  for (const quem of [conta({ has_paid: true, plan: 'pro' }), conta({ has_paid: false })]) { r = await pronta(MEIO, { fontes: t, quem }); assert.deepEqual([r.texto, r.escondida, r.frase, r.script, r.pedidos], ['', null, 1, 0, 0], 'quem tem conta não vê nem pergunta') }
  // 3. o lugar guardado antes do primeiro desenho: só em janeiro, só sem sessão neste navegador
  assert.deepEqual([[VIRA - 1, ''], [VIRA, ''], [MEIO, 'kineo-cookie-consent=rejected; sf_aff=X'], [ACABA - 1, ''], [ACABA, ''], [MEIO, 'a=1; sb-abc-auth-token=x'], [MEIO, 'sb-abc-auth-token.0=x']].map(([d, c]) => guardaOLugar(t, d, c)), [false, true, true, true, false, false, false])
  // 4. janeiro acaba com a página aberta, e com o computador que dormiu
  r = await pronta(ACABA - 5_000, { fontes: t, ate: async ({ c, a }) => { await c.anda(8_000, a.assenta) } }); assert.deepEqual([r.texto, r.depois.texto, r.depois.frase], [FRASE, '', 1])
  for (const [msLeft, faz] of [[5_000, async (c, a) => c.anda(6_000, a.assenta)], [3 * HORA, async (c, a) => { c.dorme(5 * HORA); await c.anda(61_000, a.assenta) }]]) {
    const c = relogio(ACABA - msLeft), srv = servidor({ fontes: t })
    try {
      const a = await aba(srv, { fontes: t, caminho: '/' }), M = a.m('components/growth/LinhaDeJaneiro'), valor = { percentOff: 50, msLeft }
      M.JaneiroNaPagina({ valor, children: null }).type._context._currentValue = valor // o palco dos testes não tem Provider: entrega o valor como ele entregaria
      await a.monta(h(M.default, { lugar: 'home' })); const le = () => limpo(a.texto(a.achar((x) => 'data-linha-janeiro' in x)[0] ?? ''))
      assert.equal(le(), FRASE); await faz(c, a); assert.equal(le(), '', 'janeiro acabou'); assert.equal(srv.pedidos.length, 0, 'a página que o servidor desenhou não pergunta de novo'); await a.fecha()
    } finally { c.para() }
  }
  // 5. o clique: evento próprio, o lugar e a página. Nada do que a pessoa escreveu
  r = await pronta(MEIO, { fontes: t, ate: async ({ le }) => { le().link?.onClick() } }); assert.deepEqual(r.eventos, [['january_plan_line_clicked', { surface: 'answer_top', page: '/how-much-do-youtube-shorts-pay' }]]); assert.equal(r.link.href, '/pricing?billing=monthly')
  // 6. desligado: nem a linha, nem o lugar, nem o pedacinho de código, também na página pronta
  const fora = { ...t, [REGRA]: f(REGRA).replace('JANUARY_2027_LIVE = true', 'JANUARY_2027_LIVE = false') }; r = await pronta(MEIO, { fontes: fora }); assert.deepEqual([r.texto, r.escondida, r.script, r.frase, r.pedidos], ['', null, 0, 1, 0]); assert.equal(await noServidor(MEIO, fora, { children: gratis }), soGratis)
  // 7. onde ela mora: depois do botão e da frase do filme grátis, só para quem não tem conta, só nestas páginas
  assert.ok(f(PALCO).includes("{(!script || script.free) && !signedIn && (home || fixed ? <LinhaDeJaneiro lugar={home ? 'home' : 'answer_top'}>{gratis(daPagina)}</LinhaDeJaneiro> : gratis(daPagina))}")); assert.ok(f(PALCO).indexOf('className="hz-vai"') < f(PALCO).indexOf('<LinhaDeJaneiro'))
  assert.ok(f(HOME).includes('<JaneiroNaPagina valor={user ? null : janeiroParaVisitante(Date.now())}>')); assert.ok(f(ABA).includes('<JaneiroNaPagina valor={email ? null : janeiroParaVisitante(Date.now())}>{actor && filmeNaFrente(email) ? <Entrega3112 actor={actor}>{node}</Entrega3112> : node}</JaneiroNaPagina>'))
  assert.match(f(CRIAR), /id="fa-confianca"[^\n]*<\/ul>\n    \{c\.visitor && <LinhaDeJaneiro lugar="create_film" \/>\}/); assert.match(f(FIM), /Edit the idea<\/a>\n      <LinhaDeJaneiro lugar="answer_end" \/>/); assert.match(f(CLAUDE), /How to connect\?\n      <\/a>\n    <\/div>\n    <div className="janeiro-no-claude"[^\n]*lugar=\{end \? 'answer_end' : 'answer_top'\}/)
  // 8. nada sai do lugar: no celular o cartão cresce para baixo exatamente o que a linha ocupa, menos o respiro que ele cedeu; no computador ela não ocupa espaço
  const css = f(CSS), px = (re, em = css) => Number(em.match(re)?.[1]), altura = px(/\.linha-janeiro \{[^}]*height:(\d+)px/), respiro = px(/\.hz-abre \.hz-ideia \{ margin-inline:-6px; padding:20px 16px (\d+)px/, f('components/homeZero/homeZero.css'))
  assert.equal(px(/margin-bottom:-(\d+)px/), altura - (respiro - px(/padding-bottom:(\d+)px/)), 'o botão não sobe nem desce'); assert.match(css, /\.com-linha-janeiro>\.linha-janeiro \{ position:absolute; top:100%;/); assert.match(css, /\[data-conv-end\] \.linha-janeiro \{ position:absolute;/)
  assert.match(css, /\.film-actions \.linha-janeiro a \{ line-height:19px;/, 'no fim da página a linha não sai cortada')
}

await prova()
const troca = (arq, de, para) => { const s = lf(arq); assert.equal(s.split(de).length, 2, 'sem âncora única: ' + de.slice(0, 70)); return { [arq]: s.replace(de, () => para) } }
const defeitos = [
  ['aparece antes de janeiro', troca(LIB, "return w?.campaign === 'january' ?", 'return w ?')], ['o preço é o de 30%', troca(LIB, 'monthlyFirstMonthMinor(TIER_PRICES.starter.usd, percentOff)', 'monthlyFirstMonthMinor(TIER_PRICES.starter.usd, 30)')],
  ['o preço escrito à mão', troca(LIB, "return formatCheckoutMoney('usd', monthlyFirstMonthMinor(TIER_PRICES.starter.usd, percentOff))", "return '$4.5'")], ['o preço do Creator', troca(LIB, 'TIER_PRICES.starter.usd, percentOff', 'TIER_PRICES.basic.usd, percentOff')],
  ['quem tem conta vê', troca(PECA, "const comConta = typeof actor === 'string'", 'const comConta = false')], ['mostra sem perguntar', troca(PECA, '(actor === null ? lido : 0)', '50')],
  ['não some no fim de janeiro', troca(PECA, 'if (falta <= 0) setAcabou(true); else', 'if (falta > -1e15)')], ['o relógio não aguenta o computador que dorme', troca(PECA, 'Math.min(falta, 60_000)', 'falta')],
  ['guarda o lugar em dezembro', troca(LIB, 'if(d>=${Date.parse(JANUARY_2027_STARTS_AT)}&&', 'if(')], ['guarda o lugar de quem tem sessão', troca(LIB, '&&!/(^|; )sb-[^=]*auth-token/.test(document.cookie)', '')],
  ['o clique leva o texto da pessoa', troca(PECA, 'page: window.location.pathname }', "page: window.location.pathname, idea: 'x' }")], ['o clique vai ao pagamento', troca(LIB, "'/pricing?billing=monthly'", "'/api/stripe/checkout?tier=starter'")],
  ['desligado, sobra o código na página', troca(PECA, '!JANUARY_2027_LIVE || comConta', 'comConta')], ['a frase do filme grátis some', troca(PECA, 'return <>{children}</>', 'return null')], ['a linha empurra o botão', troca(CSS, 'margin-bottom:-15px', 'margin-bottom:-0px')],
  ['a home não recebe a resposta do servidor', troca(HOME, 'valor={user ? null : janeiroParaVisitante(Date.now())}', 'valor={null}')], ['a linha aparece em toda página de busca', troca(PALCO, '(home || fixed ? <LinhaDeJaneiro', '(true ? <LinhaDeJaneiro')],
]
for (const [nome, t] of defeitos) await assert.rejects(prova(t), (e) => { if (e.code !== 'ERR_ASSERTION') throw new Error('"' + nome + '" quebrou em vez de ser acusado: ' + e.stack); return true }, 'passou: ' + nome)
console.log('ok · a linha de janeiro: visitante em janeiro, na home, nas páginas de resposta e no /create/film; some sozinha; clique sem texto da pessoa; o botão não sai do lugar · ' + defeitos.length + ' defeitos plantados, todos acusados')
