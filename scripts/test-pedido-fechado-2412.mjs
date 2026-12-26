// PEDIDO-FECHADO-2412 — a tela reconecta com um pedido que o servidor já fechou: a pessoa lê o motivo verdadeiro, com a saída que funciona, e o próprio
// crédito voltando nunca abre os planos. Sem rede e sem navegador: módulos reais, o portão executado como está na rota e os componentes reais.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { abrir } from './test-support/tela-viva-2312.mjs'
const require = createRequire(import.meta.url), RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const jiti = require('jiti')(join(RAIZ, 'scripts', 'x.js'), { alias: { '@': RAIZ }, interopDefault: true, cache: false, requireCache: true })
const ts = require('typescript'), React = require('react')
const ler = p => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const P = jiti(join(RAIZ, 'lib/cinematic/pedidoFechado2412.ts')), Q = jiti(join(RAIZ, 'lib/cinematic/qualityFailureUi.ts'))
const RB = jiti(join(RAIZ, 'lib/recusaBotao.ts')), F = jiti(join(RAIZ, 'lib/create/falaDoFilmeGratis.ts')), E = jiti(join(RAIZ, 'lib/create/encurtarParaCaber.ts'))
const ROTA = ler('app/api/generate-video-cinematic/route.ts'), TELA = ler('app/(dashboard)/generate/GenerateClient.tsx')
const G = 'geracao-de-teste-1', fechado = r => P.respostaDoPedidoFechado({ generationId: G, resolutionReason: r })

// A — cada motivo assinado vira a resposta certa
{ const r = fechado('narration_over_short_clip_refunded'), f = Q.parseVideoQualityFailure(r.body, G)
  checa('A fala longa: a tela reconhece a recusa, com o crédito de volta e a edição aberta', r.status === 422 && f?.reason === 'narration_over_short_clip' && f.canEdit && f.refundConfirmed && Q.shortNarrationExit(f, 'en') !== null)
  checa('A nunca inventa a medida que não tem', !('narrationSeconds' in r.body) && !('suggestedWords' in r.body)) }
for (const m of ['provider_rejected_refunded', 'provider_failed_refunded', 'provider_all_failed_refunded', 'provider_balance_rejected_refunded']) {
  const r = fechado(m)
  checa(`A ${m}: falha nossa, crédito devolvido e o botão de tentar`, r.status === 503 && r.body.queued === true && /on our side, not yours/.test(r.body.error) && /refunded/.test(r.body.error) && RB.fixDaRecusa(r.body)?.code === 'retry_later')
}
for (const m of ['narration_too_short_no_charge', 'film_engine_unavailable', 'dialogue_not_possible_no_charge']) { const r = fechado(m); checa(`A ${m}: nada cobrado`, r.status === 409 && r.body.charged === false && /Nothing was charged/.test(r.body.error)) }
{ const r = fechado('plan_silence_inside_scenes_refunded'); checa('A outro motivo com estorno: diz que voltou', r.status === 409 && /credits were returned/.test(r.body.error)) }
for (const m of ['free_weekly_film_in_use', 'provider_rejected', 'motivo_novo']) checa(`A ${m} sem estorno assinado: não afirma nada sobre dinheiro`, !/credit|charg|refund/i.test(fechado(m).body.error) && fechado(m).body.refunded === undefined)
checa('A nenhuma resposta diz "safely closed" nem fica em espera', ['narration_over_short_clip_refunded', 'provider_rejected_refunded', 'x', 'x_refunded', 'x_no_charge'].every(m => !/safely closed/i.test(JSON.stringify(fechado(m).body)) && fechado(m).body.pending === undefined))

{ const frases = [...new Set(['provider_rejected_refunded', 'x_refunded', 'x_no_charge', 'x'].map(m => fechado(m).body.error))]
  for (const l of ['mais/es', 'mais/de', 'mais/fr', 'mais/it', 'mais/nl', 'mais/pl', 'mais/ru', 'he']) { const d = ler(`lib/ui/interface/${l}.ts`); checa(`A as frases existem em ${l}`, frases.length === 4 && frases.every(f => d.includes(`'${f}': '`))) } }

// B — a rota
const bloco = (ini, fim) => { const i = ROTA.indexOf(ini), f = ROTA.indexOf(fim, i); return i > 0 && f > i ? ROTA.slice(i, f) : '' }
checa('B a rota não responde mais "safely closed"', !ROTA.includes('This AI generation was safely closed'))
checa('B o pedido fechado é lido antes do portão de plano, do saldo e da pausa de 15 minutos', (() => { const i = ROTA.indexOf("if (pedido2412?.status === 'released'"); return i > 0 && i < ROTA.indexOf('let balance = profile?.video_credits') && i < ROTA.indexOf('const cooldownCutoff') && i < ROTA.indexOf('await acquireCinematicClaim(') && i > ROTA.indexOf('if (!validCinematicGenerationId(generationId))') })())
const portao = bloco("    if (balance < cost && pedido2412?.status === 'pending'", '    const reconexaoDoMesmoFilme =')
checa('B o bloco do portão existe e vem antes do estorno ao vivo e dos planos', portao.length > 200 && ROTA.indexOf(portao) < ROTA.indexOf('hold = await creditsHeldByUnsettledRender('))
const js = ts.transpileModule(`async function portao(){\n${portao}\nreturn 'segue' }`, { compilerOptions: { target: 'ES2020' } }).outputText
const rodar = async ({ balance, cost = 7, antes = 'pending', depois = 'pending', motivo = '', idade = 90_000, debitado = false }) => {
  let leituras = 0
  const f = new Function('balance', 'cost', 'pedido2412', 'pedidoAindaVivo', 'geracaoJaDebitada', 'user', 'generationId', 'lerPedido2412', 'fechadoPorSaldo', 'responderFechado2412', 'NextResponse', js + '\nreturn portao()')
  const r = await f(balance, cost, antes && { status: antes, startedAt: new Date(Date.now() - idade).toISOString() }, P.pedidoAindaVivo, async () => debitado, { id: 'u' }, G,
    async () => { leituras++; return depois && { status: depois, resolutionReason: motivo } }, P.fechadoPorSaldo, m => ({ fechado: m }), { json: (b, i) => ({ body: b, status: i.status }) })
  return { r, leituras }
}
{ const { r } = await rodar({ balance: 0 }); checa('B crédito voltando: espera, sem abrir os planos', r.status === 409 && r.body.pending === true && r.body.retry_after_ms > 0) }
{ const { r } = await rodar({ balance: 0, depois: 'released', motivo: 'provider_rejected_refunded' }); checa('B fechou nesse instante: o motivo verdadeiro', r.fechado === 'provider_rejected_refunded') }
{ const { r } = await rodar({ balance: 0, depois: 'released', motivo: 'upfront_debit_rejected' }); checa('B fechado por falta de saldo: o portão de saldo responde', r === 'segue') }
{ const { r, leituras } = await rodar({ balance: 7 }); checa('B quem tem saldo não passa por aqui', r === 'segue' && leituras === 0) }
{ const { r, leituras } = await rodar({ balance: 0, antes: null }); checa('B pedido novo sem saldo vê o portão de sempre', r === 'segue' && leituras === 0) }
{ const { r } = await rodar({ balance: 0, idade: 400_000 }); checa('B pedido velho não prende ninguém na espera', r === 'segue') }
{ const { r } = await rodar({ balance: 0, debitado: true }); checa('B débito vivo segue o caminho da reconexão de sempre', r === 'segue') }
checa('B data ilegível não vira espera', P.pedidoAindaVivo('', Date.now()) === false)

// C — quantas palavras pedir
const LONGO = Array.from({ length: 52 }, (_, i) => ['the', 'river', 'carried', 'another', 'letter', 'home'][i % 6]).join(' ') + '.'
{ const m = F.falaDaRecusa(LONGO, 'en', { segundos: 23.6, palavras: 34 }); checa('C com a medida do servidor', m.palavras === 52 && m.palavrasQueCabem === 34 && m.segundos === 24) }
{ const m = F.falaDaRecusa(LONGO, 'en'); checa('C na reconexão, sem medida, ainda pede menos do que foi enviado', m.palavrasQueCabem >= 8 && m.palavrasQueCabem < 52) }
checa('C sempre um número que o encurtador aceita', [9, 12, 20, 40, 90, 400].every(n => ['en', 'de', 'fr', 'he'].every(l => { const m = F.falaDaRecusa(Array(n).fill('word').join(' '), l); return m === null || E.palavrasPedidas(m.palavrasQueCabem) === m.palavrasQueCabem && m.palavrasQueCabem < m.palavras })))
checa('C texto curto demais para encurtar: sem botão', F.falaDaRecusa('one two three four', 'en') === null && F.falaDaRecusa('', 'en') === null)

// D — a tela
const naTela = TELA.slice(TELA.indexOf('function falaRecusadaAgora('), TELA.indexOf('async function encurtarFalaDoGratis('))
const falha = Q.parseVideoQualityFailure({ generationId: G, qualityCheckFailed: true, reason: 'narration_over_short_clip', refunded: true, refundConfirmed: true, claimReleased: true, narrationSeconds: 23.6, suggestedWords: 34 }, G)
const cena = (o = {}) => { const feito = [], nota = n => (...a) => feito.push([n, ...a]), tentativa = { current: 'tentativa' in o ? o.tentativa : G }
  const amb = { qualityFailure: 'falha' in o ? o.falha : falha, textoRecusadoRef: { current: 'recusado' in o ? o.recusado : { texto: LONGO, geracao: G } }, shortNarrationExit: Q.shortNarrationExit, mode: o.mode ?? 'cinematic_ai', kidsCartoonId: o.desenho ?? null,
    generationAttemptRef: tentativa, voiceMode: o.voz ?? 'narrator', voiceAvailableForFilm: () => true, SEEDANCE_SHORT_SECONDS: 15, falaDaRecusa: F.falaDaRecusa, language: 'en', qualityFailureRef: { current: falha }, setQualityFailure: nota('falha'),
    setQualityFailureExit: nota('saida'), setGenerationId: nota('geracao'), composeStartedRef: { current: true }, pararNaCaixa: nota('caixa'), setFalaGratis: nota('folha') }
  const f = new Function(...Object.keys(amb), ts.transpileModule(naTela, { compilerOptions: { target: 'ES2020' } }).outputText + '\nreturn { falaRecusadaAgora, encurtarDepoisDaRecusa }')(...Object.values(amb))
  return { ...f, feito, amb } }
{ const c = cena(); c.encurtarDepoisDaRecusa(); const folha = c.feito.find(x => x[0] === 'folha')?.[1]
  checa('D um clique abre o encurtador com o MESMO texto', folha?.texto === LONGO && folha.recusada === true && folha.segundos === 15 && folha.fala.palavrasQueCabem === 34 && c.feito.some(x => x[0] === 'caixa' && x[1] === LONGO))
  checa('D e a tentativa recusada é solta: a próxima é nova', c.amb.qualityFailureRef.current === null && c.amb.generationAttemptRef.current === null) }
for (const [nome, o] of [['texto de outra tentativa', { recusado: { texto: LONGO, geracao: 'outra' } }], ['tentativa nova em curso', { tentativa: 'outra' }], ['estorno sem confirmação', { falha: { ...falha, refundConfirmed: false } }], ['outra recusa', { falha: { ...falha, reason: 'plan_silence_inside_scenes' } }], ['personagens falando', { voz: 'characters' }], ['desenho pronto', { desenho: 'x' }], ['sem recusa', { falha: null }]]) {
  const c = cena(o); c.encurtarDepoisDaRecusa(); checa(`D ${nome}: sem botão e sem efeito`, c.falaRecusadaAgora() === null && c.feito.length === 0) }
checa('D o texto guardado é o que foi enviado', TELA.includes("textoRecusadoRef.current = { texto: trimmed, geracao: cinematicGenerationId }"))

const botao = (_, t) => t === 'button', rotulos = v => v.achar(botao).map(b => v.texto(b.props.children))
{ let editou = 0, encurtou = 0; const v = abrir(), Painel = v.m('components/VideoQualityFailurePanel').default, props = { failure: falha, onEdit: () => editou++ }
  await v.montar(React.createElement(Painel, { ...props, shorten: { label: 'Shorten it for me', onClick: () => encurtou++ } }))
  checa('D no cartão, encurtar vem primeiro e editar continua', rotulos(v).join('|') === 'Shorten it for me|Edit my story')
  await v.clicar(p => 'data-quality-shorten' in p, 'encurtar'); checa('D o botão do cartão chama o encurtador uma vez', encurtou === 1 && editou === 0)
  const w = abrir(), P2 = w.m('components/VideoQualityFailurePanel').default
  await w.montar(React.createElement(P2, props)); checa('D sem a opção, o cartão é o de sempre', rotulos(w).join('|') === 'Edit my story')
  const z = abrir(), P3 = z.m('components/VideoQualityFailurePanel').default
  await z.montar(React.createElement(P3, { ...props, failure: { ...falha, reason: 'outra' }, shorten: { label: 'Shorten it for me', onClick() {} } })); checa('D outra recusa nunca mostra encurtar', !rotulos(z).includes('Shorten it for me')) }
for (const recusada of [true, false]) { const v = abrir(), Folha = v.m('components/create/FalaLongaGratis').default, feito = []
  await v.montar(React.createElement(Folha, { fala: { segundos: 24, palavras: 52, palavrasQueCabem: 34 }, creditos: null, recusada, encurtar: async () => null, aoFilmar: x => feito.push(['filmar', x]), aoEditar: () => feito.push(['editar']) }))
  const tudo = () => rotulos(v).join('|')
  checa(`D folha (${recusada ? 'recusada' : 'antes do pedido'}): quem já apertou "Shorten it for me" não aperta de novo`, tudo().includes('Shorten it for me') === !recusada && tudo().includes('Use my text as it is') === !recusada)
  checa(`D folha (${recusada ? 'recusada' : 'antes do pedido'}): a frase do dinheiro é a verdadeira`, v.achar((p, t) => t === 'small').map(x => v.texto(x.props.children)).join() === (recusada ? 'Your credits are back. Your text is unchanged.' : 'Nothing was charged. Your text is unchanged.'))
  if (!recusada) await v.clicar((p, t) => t === 'button' && p.className === 'rl-ir', 'encurtar')
  checa(`D folha (${recusada ? 'recusada' : 'antes do pedido'}): sem versão boa, nada é filmado e editar segue`, feito.length === 0 && tudo().startsWith('Edit it myself') && tudo().includes('Use my text as it is') === !recusada) }
{ const v = abrir(), Folha = v.m('components/create/FalaLongaGratis').default, feito = []; let pedidos = 0
  await v.montar(React.createElement(Folha, { fala: { segundos: 24, palavras: 52, palavrasQueCabem: 34 }, creditos: null, recusada: true, encurtar: async () => { pedidos++; return { texto: 'A short version.', reescrita: false } }, aoFilmar: x => feito.push(x), aoEditar() {} }))
  checa('D folha recusada: abre encurtando, uma vez, e mostra a versão para ler', pedidos === 1 && v.texto(v.um((p, t) => t === 'blockquote', 'versão')) === 'A short version.' && feito.length === 0)
  await v.clicar((p, t) => t === 'button' && p.className === 'rl-ir', 'filmar'); checa('D só filma quando a pessoa aprova', feito.join() === 'A short version.') }

console.log(`test-pedido-fechado-2412: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
