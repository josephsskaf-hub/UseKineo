// What the offer shows is what the paid film receives. Runs the real modules over local tables; no provider and no credentials.
import assert from 'node:assert/strict'
import { world, USER, VIDEO, OTHER, read } from './test-support/upsell-filme15-harness-2610.mjs'

const LIB = 'lib/filmComplete/continuacao2412.ts', SRV = 'lib/filmComplete/continuacaoServer2412.ts', SERVER = 'lib/filmComplete/server.ts', FAIXA = 'lib/filmComplete/faixaDoEstudio2412.ts'
const SITE = 'https://www.usekineo.com'
const FILME = 'Mira finds a paper crane on her window and it asks her to follow. She climbs on its back and they rise above the city lights.'
const abre = [{ shot: 'a girl in a yellow coat finds a glowing paper crane on a window sill', say: 'Mira finds a paper crane on her window, and it asks her to follow.' }, { shot: 'the girl in a yellow coat rides the paper crane above city lights', say: 'She climbs on its back, and they rise above the city lights together.' }]
const linhas = ['The crane drops through the clouds and lands on a lighthouse where nobody has lived for years. Its lamp is warm.', 'Behind the door sits her grandfather, folding one more bird out of an old map, with hundreds of others hanging over his head.', 'He puts the new one in her hands, opens the window, and every paper bird in the room flies out into the morning at once.']
const boa = (extra = '') => JSON.stringify({ opening: abre, next: linhas.map((say, i) => ({ shot: `the girl in a yellow coat inside a lighthouse, moment ${i + 1}`, say: say + (i === 2 ? extra : '') })) })

function cena(over = {}, escreve = [boa()]) {
  const ctx = world(over)
  Object.assign(ctx.tables.videos[0], { script: FILME, topic: 'a girl and a paper crane' })
  ctx.tables.events[0].metadata.language = 'en'
  const srv = ctx.load(SRV)
  let i = 0
  const io = { now: () => ctx.now, chamadas: [], gravados: [], write: async m => { io.chamadas.push(structuredClone(m)); const v = escreve[Math.min(i++, escreve.length - 1)]; if (io.antes) await io.antes(); if (v instanceof Error) throw v; return v }, allowed: async () => true, record: async m => { io.gravados.push(m) } }
  const ver = (user = USER) => srv.continuacaoDoFilme(ctx.db, user, VIDEO, io)
  const pedido = () => ctx.tables.events.find(e => e.name === 'film15_full_intent')
  const sessao = intent => ({ id: 'cs_live_fixture', payment_status: 'paid', mode: 'subscription', amount_total: 630, metadata: { ...ctx.service.filmCompleteCheckoutMetadata(intent), supabase_user_id: USER, tier: 'starter', billing: 'monthly', intent_campaign: 'film15_full_version' } })
  const pagar = async () => {
    const intent = await ctx.service.createFilmCompleteIntent(ctx.db, USER, VIDEO, 'film_ready')
    Object.assign(ctx.tables.profiles[0], { has_paid: true, plan: 'starter' })
    await ctx.service.settleFilmComplete(ctx.db, sessao(intent), SITE, ctx.now, ctx.io)
  }
  const de = fim => ctx.requests.filter(r => r.url.endsWith(fim))
  return { ctx, io, ver, pedido, pagar, filmagens: () => de('/api/generate-video-cinematic'), escritas: () => de('/api/generate-script') }
}
const { narrationWordCount } = world().load('lib/textLanguage.ts')
const total = [...abre, ...JSON.parse(boa()).next].reduce((n, c) => n + narrationWordCount(c.say, 'en'), 0)

async function mostraEFilma(o) {
  const t = cena(o), r = await t.ver()
  assert.equal(r.state, 'ready'); assert.deepEqual([...r.scenes], linhas); assert.equal(r.seconds, 35)
  assert.deepEqual([...((await t.ver()).scenes ?? [])], linhas); assert.equal(t.io.chamadas.length, 1, 'a second visit reads the saved text')
  assert.equal(t.io.gravados[0].ok, true)
  await t.pagar()
  assert.equal(t.escritas().length, 0, 'nobody rewrites the story after the payment')
  assert.equal(t.filmagens().length, 1)
  const b = t.filmagens()[0].body, falado = b.prompt
  let de = -1
  for (const l of linhas) { const em = falado.indexOf(l); assert.ok(em > de, 'the scene shown is in the film, in order'); de = em }
  assert.equal(b.prompt, t.pedido().metadata.dispatch_prompt)
  assert.deepEqual([b.engine, b.duration, b.script_mode, b.language], ['seedance', 35, 'verbatim', 'en'])
  assert.equal((await t.ver()).state, 'none', 'a paid order is never written again')
}
// The studio's own refusal, asked about the exact request that would be sent.
function cabeNoEstudio(ctx, pedido, language) {
  const regua = ctx.load('lib/cinematic/reguaMultiBloco0912.ts'), fit = ctx.load('lib/narrationFit.ts'), ritmo = ctx.load('lib/speechRate.ts')
  const p = ctx.load('lib/narration/niche-mapping.ts').selectPersonaForScript(pedido, undefined, 'cinematic', language, null)
  const fala = ctx.load('lib/scriptParser.ts').parseUserScript(pedido).narration, rate = ritmo.speechRateFor({ family: 'classic', language, voice: p.voice, personaSpeed: p.defaultSpeed })
  const pps = regua.reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: p.defaultSpeed, language })
  const f = ritmo.narrationFitAt(fala, 35, rate)
  return f.ok && f.speech <= 35 * 1.25 && (pps === null || regua.cabeNoMultiBloco0912({ segundos: 35, palavras: fala.trim().split(/\s+/).length, palavrasPorSegundo: pps }).cabe) && fit.minCoverageFor(35) >= 0.95
}
async function tamanho(o) {
  const t = cena(o), srv = t.ctx.load(FAIXA), f = srv.faixaDoEstudio(FILME, 'en')
  assert.deepEqual([f.min, f.max], [95, 96], '35 s in English')
  assert.ok(total >= f.min && total <= f.max, `the fixture fits: ${total}`)
  for (const l of ['es', 'de', 'fr', 'ru', 'hi']) { const x = srv.faixaDoEstudio(FILME, l); assert.ok(x.min > 60 && x.max > x.min && x.max < 100, l + JSON.stringify(x)) }
  // Every line comes in two sizes and the code finds the pair of totals that the studio takes.
  const frase = (n, k) => Array.from({ length: n }, (_, i) => ['river', 'lantern', 'cellar', 'orchard', 'harbor'][(i + k) % 5] + 'abcdefghij'[k] + (i % 3)).join(' ') + '.'
  for (const language of ['en', 'de', 'es']) for (let sobra = 0; sobra <= 8; sobra++) {
    const c = cena(o), g = c.ctx.load(FAIXA).faixaDoEstudio(FILME, language), tudo = g.max + sobra, tam = [0, 1, 2, 3, 4].map(i => Math.floor(tudo / 5) + (i < tudo % 5 ? 1 : 0))
    const l = tam.map((n, k) => ({ shot: 'a lighthouse, moment ' + k, say: frase(n, k), tight: frase(n - k - 1, k) }))
    const r = await c.ctx.load(SRV).escreverContinuacao({ filme: FILME, ideia: 'a paper crane', pedido: 'a paper crane', direcao: '', segundosFilme: 15, language }, { write: async () => JSON.stringify({ opening: l.slice(0, 2), next: l.slice(2) }) })
    assert.equal(r.recusa, null, language + sobra); assert.equal(r.chamadas, 1)
    assert.ok(!JSON.stringify(r.texto).includes('tight')); assert.ok(r.palavras >= r.faixa.min && r.palavras <= r.faixa.max)
    assert.ok(cabeNoEstudio(c.ctx, '[Idea: a paper crane]\n' + c.ctx.load(LIB).roteiroDaContinuacao(r.texto), language), 'the studio takes it: ' + language + sobra)
  }
  const curto = cena(o, [JSON.stringify({ opening: abre, next: linhas.map(l => ({ shot: 'a lighthouse', say: l.split(' ').slice(0, 7).join(' ') })) }), boa()])
  assert.equal((await curto.ver()).state, 'ready'); assert.equal(curto.io.chamadas.length, 2)
  assert.match(curto.io.chamadas[1].at(-1).content, /too few words/)
  const longo = cena(o, [boa(' And then she keeps walking with him along the shore until the sun is high and the whole town is awake.')])
  assert.equal((await longo.ver()).state, 'none', 'a text that would lose its end is not shown'); assert.equal(longo.io.chamadas.length, 3)
  assert.equal(longo.io.gravados[0].reason, 'too_long')
}
async function recusas(o) {
  const repete = cena(o, [JSON.stringify({ opening: abre, next: [{ shot: 'x', say: FILME.split('. ')[0] + '.' }, ...JSON.parse(boa()).next.slice(1)] })])
  assert.equal((await repete.ver()).state, 'none'); assert.equal(repete.io.gravados[0].reason, 'repeats_the_film')
  const veta = cena(o); veta.io.allowed = async () => false
  assert.equal((await veta.ver()).state, 'none'); assert.ok(!veta.pedido().metadata.dispatch_prompt)
  const caiu = cena(o, [new Error('down')])
  assert.equal((await caiu.ver()).state, 'none'); assert.equal((await caiu.ver()).state, 'writing')
  for (let i = 0; i < 4; i++) { caiu.ctx.now += 80_000; await caiu.ver() }
  assert.equal(caiu.io.chamadas.length, 2, 'two writings per film, for good')
  await caiu.pagar()
  assert.equal(caiu.escritas().length, 1, 'without scenes, the film is written as before'); assert.equal(caiu.filmagens().length, 1)
}
async function donos(o) {
  const t = cena(o)
  assert.equal((await t.ver(OTHER)).state, 'none')
  t.ctx.tables.profiles[0].plan = 'starter'; t.ctx.tables.profiles[0].has_paid = true
  assert.equal((await t.ver()).state, 'none'); assert.equal(t.io.chamadas.length, 0)
  const curto = cena(o); curto.ctx.tables.videos[0].duration = 21
  assert.equal((await curto.ver()).state, 'ready')
  const comprido = cena(o); comprido.ctx.tables.videos[0].duration = 35
  assert.equal((await comprido.ver()).state, 'none'); assert.equal(comprido.io.chamadas.length, 0)
}
async function corridas(o) {
  const duas = cena(o)
  const r = await Promise.all([duas.ver(), duas.ver()])
  assert.equal(duas.io.chamadas.length, 1, 'two tabs, one writing'); assert.deepEqual(r.map(x => x.state).sort(), ['ready', 'writing'])
  // Paid while the text was being written: the film follows the usual writer and the late text is thrown away.
  const antes = cena(o); antes.io.antes = async () => { antes.io.antes = null; await antes.pagar() }
  assert.equal((await antes.ver()).state, 'none', 'scenes that will not be filmed are never shown')
  assert.equal(antes.filmagens().length, 1); assert.ok(!antes.filmagens()[0].body.prompt.includes(linhas[1]))
  // Saved between the payment's read and its write: the payment reads again and films what was shown.
  const meio = cena(o)
  await meio.ver()
  const guardado = structuredClone(meio.pedido().metadata), limpo = structuredClone(guardado)
  for (const k of ['dispatch_prompt', 'dispatch_script_mode', 'dispatch_engine', 'dispatch_seconds', 'preview_version', 'preview_scenes']) delete limpo[k]
  meio.pedido().metadata = limpo
  meio.ctx.beforeUpdate = () => { meio.pedido().metadata = guardado }
  await meio.pagar()
  assert.equal(meio.escritas().length, 0); assert.ok(meio.filmagens()[0].body.prompt.includes(linhas[2]), 'the payment never drops the scenes that were shown')
}
async function recusadoNaFilmagem(o) {
  const t = cena(o); await t.ver()
  const real = t.ctx.io.fetch, avisos = []
  t.ctx.io.alert = async a => { avisos.push(a) }
  t.ctx.io.fetch = async (u, i) => { if (String(u).endsWith('/api/generate-video-cinematic') && JSON.parse(i.body).prompt.includes(linhas[0])) return Response.json({ charged: false, reason: 'script_too_long' }, { status: 422 }); return real(u, i) }
  await t.pagar()
  assert.equal(t.pedido().metadata.state, 'starting'); assert.equal(t.pedido().metadata.preview_refused, 'script_too_long'); assert.equal(avisos.length, 1)
  const intent = await t.ctx.service.loadFilmCompleteIntent(t.ctx.db, USER, t.pedido().id)
  await t.ctx.service.startFilmComplete(t.ctx.db, intent, SITE, t.ctx.io)
  assert.equal(t.escritas().length, 1, 'a paid film never dies on the shown text'); assert.equal(t.filmagens().length, 1)
}
const recusaAsCenas = t => {
  const real = t.ctx.io.fetch, enviadas = []
  t.ctx.io.fetch = async (u, i) => {
    if (!String(u).endsWith('/api/generate-video-cinematic')) return real(u, i)
    const p = JSON.parse(i.body).prompt; enviadas.push(p)
    return p.includes(linhas[0]) ? Response.json({ charged: false, reason: 'script_too_long' }, { status: 422 }) : real(u, i)
  }
  return enviadas
}
const inicia = async t => t.ctx.service.startFilmComplete(t.ctx.db, await t.ctx.service.loadFilmCompleteIntent(t.ctx.db, USER, t.pedido().id), SITE, t.ctx.io)
// The buyer comes back and starts the film while the payment is still reserving the credits: the refusal it records stays.
async function voltaDuranteAReserva(o) {
  const t = cena(o); await t.ver()
  const enviadas = recusaAsCenas(t); let reservas = 0, devolvidas = 0
  t.ctx.io.release = async () => { devolvidas++; return 21 }
  t.ctx.io.reserve = async () => { if (++reservas === 1) { await inicia(t); assert.equal(t.pedido().metadata.preview_refused, 'script_too_long') } return 'reserved' }
  await t.pagar()
  assert.equal(enviadas.filter(p => p.includes(linhas[0])).length, 1, 'the refused text is never sent twice')
  assert.equal(t.pedido().metadata.preview_refused, 'script_too_long'); assert.equal(t.pedido().metadata.credits_reserve, 'reserved')
  assert.equal(t.escritas().length, 1); assert.equal(t.filmagens().length, 1, 'the film still comes out, once'); assert.equal(devolvidas, 0)
}
// The same, with the buyer's film already on its way: the payment does not touch it.
async function filmeJaComecouDuranteAReserva(o) {
  const t = cena(o); await t.ver(); let reservas = 0
  t.ctx.io.reserve = async () => { if (++reservas === 1) await inicia(t); return 'reserved' }
  await t.pagar()
  assert.equal(t.filmagens().length, 1); assert.equal(t.escritas().length, 0); assert.ok(t.filmagens()[0].body.prompt.includes(linhas[2]))
}
// Two starts from the same reading: the late one cannot take the place the first one freed after its refusal.
async function copiaVelha(o) {
  const t = cena(o); await t.ver(); const enviadas = recusaAsCenas(t)
  t.ctx.io.mint = (m => async (...a) => { if (!t.pausou) { t.pausou = true; return { ok: false } } return m(...a) })(t.ctx.io.mint)
  await t.pagar()
  const velha = await t.ctx.service.loadFilmCompleteIntent(t.ctx.db, USER, t.pedido().id)
  await inicia(t); assert.equal(t.pedido().metadata.preview_refused, 'script_too_long')
  await t.ctx.service.startFilmComplete(t.ctx.db, velha, SITE, t.ctx.io)
  assert.equal(enviadas.length, 1, 'a stale copy sends nothing'); assert.equal(t.pedido().metadata.preview_refused, 'script_too_long')
  await inicia(t); assert.equal(t.escritas().length, 1); assert.equal(t.filmagens().length, 1)
}
// Without scenes shown, our writer's text goes to the studio. Over the ceiling it takes the road that never refuses a text written by us.
async function escritorDeSempre(o) {
  for (const [palavras, modo] of [[96, 'verbatim'], [97, 'ai'], [112, 'ai']]) {
    const t = cena(o), real = t.ctx.io.fetch
    const frase = Array.from({ length: palavras }, (_, i) => ['river', 'lantern', 'cellar', 'orchard', 'harbor'][i % 5]), cada = Math.ceil(palavras / 6)
    const script = Array.from({ length: 6 }, (_, k) => `[Pexels: a lighthouse, moment ${k}] ${frase.slice(k * cada, (k + 1) * cada).join(' ')}.`).join('\n')
    t.ctx.io.fetch = async (u, i) => { const r = await real(u, i); return String(u).endsWith('/api/generate-script') ? Response.json({ ...await r.json(), script, targetSeconds: 35 }) : r }
    await t.pagar()
    assert.equal(t.filmagens().length, 1); assert.equal(t.filmagens()[0].body.script_mode, modo, palavras + ' words')
    assert.equal(t.pedido().metadata.dispatch_script_mode, modo, 'a second launch sends the same request')
  }
}
function tela() {
  const c = read('components/FilmReadyFullVersionUpsell.tsx'), rota = read('app/api/film-complete/preview/route.ts'), ev = read('app/api/events/route.ts')
  assert.match(ev, /'film15_continuation_written'/)
  assert.match(rota, /continuacaoVisivel\(CONTINUACAO_RELEASE_2412, casa\)/); assert.match(rota, /casa && body\?\.sample/)
  assert.ok(!/debitVideoCredits|generate-video/.test(rota + read(SRV)), 'the preview never charges and never films')
  assert.match(c, /historia \? <>\{botao\}\{differentFilm\}\{primeiroMes\}\{corpo\}<\/> : <>\{corpo\}\{primeiroMes\}\{botao\}\{differentFilm\}<\/>/)
  assert.match(c, /MONEY_BACK_GUARANTEE/); assert.match(c, /film15-full-version-billing/)
  const { continuacaoCopy } = world().load('lib/growth/continuacaoCopy2412.ts')
  for (const l of ['en', 'pt', 'es', 'fr', 'de', 'it', 'nl', 'pl', 'tr', 'ru', 'uk', 'ar', 'ur', 'hi', 'id', 'vi']) {
    const t = continuacaoCopy(l, 15, 35)
    assert.ok(t.title.includes('20') && t.have.includes('15') && t.button.includes('35') && t.body.includes('35'), l)
    assert.ok(!/\{\w\}|\$|—/.test(Object.values(t).join(' ')), l)
  }
}
const tudo = async o => { await mostraEFilma(o); await tamanho(o); await recusas(o); await donos(o); await corridas(o); await recusadoNaFilmagem(o); await voltaDuranteAReserva(o); await filmeJaComecouDuranteAReserva(o); await copiaVelha(o); await escritorDeSempre(o) }
await tudo({}); tela()

const troca = (f, a, b) => { const s = read(f); assert.equal(s.split(a).length, 2, 'mutant anchor: ' + a); return { [f]: s.replace(a, () => b) } }
const mutantes = [
  [mostraEFilma, SRV, 'dispatch_prompt: pedido, dispatch_script_mode', 'preview_text: pedido, dispatch_script_mode'],
  [tamanho, FAIXA, ', max: teto }', ', max: teto + 6 }'],
  [tamanho, FAIXA, 'imagem * fala * MULTIBLOCO_ACELERA_NATURAL_0912', 'imagem * fala * 1.6'],
  [tamanho, LIB, 'mascara >> i & 1 && x.tight ? x.tight : x.say', 'x.say'],
  [corridas, SRV, "if (!vaga) return { state: 'writing' }", ''],
  [recusas, SRV, 'if (tentativas >= CONTINUACAO_TENTATIVAS) return NADA', ''],
  [recusas, SRV, "if (roteiro && !motivo && !await io.allowed(roteiro, language)) motivo = 'not_allowed'", ''],
  [corridas, SRV, ".is('metadata->>paid_session_id', null).eq('metadata->>preview_owner', owner)", ''],
  [donos, SRV, 'segundosFilme >= FILM_COMPLETE_TARGET_SECONDS', 'segundosFilme > 20'],
  [recusas, LIB, "if (c.next.some(x => quantoRepete(x.say, filme) > REPETE_MAX)) return 'repeats_the_film'", ''],
  [corridas, SERVER, "await (shown ? write.eq('metadata->>preview_version', shown) : write.is('metadata->>preview_version', null))", 'await write'],
  [recusadoNaFilmagem, SERVER, "state === 'failed' && result.charged === false && text(intent.metadata.preview_version)", 'false && text(intent.metadata.preview_version)'],
]
mutantes.push(
  [voltaDuranteAReserva, SERVER, "        paidIntent = fresh\n", ''],
  [copiaVelha, SERVER, "  lease = lastOwner ? lease.eq('metadata->>launch_owner', lastOwner) : lease.is('metadata->>launch_owner', null)\n", ''],
)
mutantes.push([escritorDeSempre, SERVER, "text(next.dispatch_script_mode) || 'verbatim'", "'verbatim'"], [escritorDeSempre, FAIXA, "? 'ai' : 'verbatim'", "? 'verbatim' : 'verbatim'"])
let pegos = 0
for (const [prova, arquivo, a, b] of mutantes) {
  const o = troca(arquivo, a, b)
  await prova(o).then(() => { throw new Error('mutant survived: ' + a) }, e => { if (e.code !== 'ERR_ASSERTION') throw new Error(a + ' → ' + e.message) })
  pegos++
}
console.log(`ok · the scenes shown are the scenes filmed · ${pegos} mutants caught`)
