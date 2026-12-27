// Regressão da sugestão de 35 s no Kling 4 pago. Sem fila, rede ou banco.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const route = 'app/api/generate-video-cinematic/route.ts'
const helper = 'lib/engineAffordability.ts'
const read = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const old = p => execFileSync('git', ['--no-pager', 'show', '--no-ext-diff', '--no-textconv', '3be4f8a2f:' + p],
  { encoding: 'utf8', maxBuffer: 16 << 20 }).replace(/\r\n/g, '\n')
const before = old(route), after = read(route)
const original = old(helper)
function block(src, from, to) {
  assert.equal(src.split(from).length, 2, 'âncora única ' + from)
  const i = src.indexOf(from), j = src.indexOf(to, i + from.length)
  assert(j > i, 'fim do bloco ' + to)
  return src.slice(i, j)
}
function run(body, env) {
  const compiled = ts.transpileModule(body, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
  return new Function(...Object.keys(env), compiled)(...Object.values(env))
}
function world(live, prior = false) {
  const load = createOfflineLoader({
    env: { KLING4_PAID_LIVE: String(live) },
    // A validação da duração precede o transporte. Nenhum envio é permitido.
    mocks: { '@/lib/kling4Trial': {} },
    source: (path, text) => prior && path === helper ? original : text,
  })
  const a = load(helper), film = load('lib/kling4PaidFilm.ts')
  const { creditCostForDuration } = load('lib/credits/engineCost.ts')
  const { supportedDurationsFor } = load('lib/durationByEngine.ts')
  const { KLING4_PAID_LIVE } = load('lib/kling4PaidPolicy.ts')
  assert.equal(KLING4_PAID_LIVE, live)
  // Executa o cálculo da rota, incluindo seletor, saldo preso, elegibilidade e precificação.
  const rescue = (src, { curtas = true, saldo = 100, held = false, star = 0 } = {}) =>
    run(block(src, 'const DURACOES_DO_SELETOR =', 'const fraseDoResgate =') + '\nreturn resgateDoSaldo', {
      KLING4_PAID_LIVE, creditCostForDuration, supportedDurationsFor, planoDeResgate: a.planoDeResgate,
      user: { email: null }, duracoesCurtasVisible: () => curtas, seedance15sVisible: () => false,
      isPaidUser: true, TRIAL_UNLOCKS_PREMIUM: false, trialActive: false, wantsHollywood: true,
      wantsS25: false, wantsH3: false, wantsH3Max: false, wantsOmni: false, wantsKling: false, wantsVeo: false,
      h3maxVisible: () => true, engineOffered: load('lib/engineLaunch.ts').engineOffered,
    enginePaused: load('lib/engineLaunch.ts').enginePaused, MAX_NEW_FILM_SECONDS: 60,
      estrelaAtiva: star > 0, estrelaSobretaxa: () => star, hd1080SobretaxaDe: () => 0,
      heldExplainsGap: held, balance: saldo, duration: 60,
    })
  return { a, film, rescue, creditCostForDuration }
}
const hoje = world(true), ontem = world(true, true), legado = world(false)
assert.strictEqual(hoje.a.KLING4_PAID_FILM_DURATIONS, hoje.film.KLING4_PAID_FILM_DURATIONS)
assert.strictEqual(hoje.a.isKling4PaidFilmSeconds, hoje.film.isKling4PaidFilmSeconds)
assert.deepEqual([...hoje.film.KLING4_PAID_FILM_DURATIONS], [15, 30, 60])
// Mesma guarda do pedido. Um alvo inválido obtém 422 antes do preço, sem cobrança.
const guard = block(after, 'if (paidKling4) {\n      if (!isKling4PaidFilmSeconds(duration))', 'const baseCost = wantsS25')
function pedido(duration, verbatim = false) {
  return run(guard + '\nreturn null', {
    paidKling4: true, duration, verbatim, isKling4PaidFilmSeconds: hoje.film.isKling4PaidFilmSeconds,
    NextResponse: { json: (data, opts) => ({ ...data, status: opts.status }) },
    parsedScript: { narration: 'Short.' }, narrationRate: 1, narrationFitAt: () => ({ ok: false, missingWords: 10 }),
  })
}
for (const d of [15, 30, 60]) {
  assert.equal(pedido(d), null)
  const refusal = pedido(d, true)
  assert.equal(refusal.reason, 'kling4_paid_script_duration_mismatch')
  assert.equal(refusal.charged, false)
  assert.deepEqual(refusal.offered_seconds, [...hoje.a.KLING4_PAID_FILM_DURATIONS])
}
for (const d of [0, 14, 16, 35, 45, 90, '30', NaN]) {
  const rejection = pedido(d)
  assert.equal(rejection.status, 422)
  assert.equal(rejection.reason, 'kling4_paid_duration_not_offered')
  assert.equal(rejection.charged, false)
}
function expectTarget(res, seconds, credits, kind = 'mesma_camera') {
  assert.equal(res.tipo, kind)
  assert.equal(res.alvo.motor, 'hollywood')
  assert.equal(res.alvo.duracao, seconds)
  assert.equal(res.alvo.custo, credits)
}
for (const curtas of [true, false]) {
  const bad = ontem.rescue(before, { curtas })
  expectTarget(bad, 35, 88)
  assert.equal(pedido(bad.alvo.duracao).status, 422)
  const good = hoje.rescue(after, { curtas })
  expectTarget(good, 30, 80)
  assert.equal(pedido(good.alvo.duracao), null)
  expectTarget(hoje.rescue(after, { curtas, saldo: 80 }), 30, 80)
  expectTarget(hoje.rescue(after, { curtas, saldo: 79 }), 15, 45)
  expectTarget(hoje.rescue(after, { curtas, saldo: 45 }), 15, 45)
  expectTarget(hoje.rescue(after, { curtas, star: 21 }), 15, 66)
  assert.equal(hoje.rescue(after, { curtas, held: true }).tipo, 'cabe')
  assert.equal(hoje.rescue(after, { curtas, saldo: 150 }).tipo, 'cabe')
  assert.equal(hoje.rescue(after, { curtas, saldo: 0 }).tipo, 'nada_cabe')
  expectTarget(legado.rescue(after, { curtas }), 35, 88)
}
// Teste direto, sem rota: o chamador pode ter uma lista antiga, vazia ou de outro motor.
const direto = (a, custom = {}) => a.planoDeResgate({
  editor: { maxSeconds: 60, seedance15: true, grade: () => [15, 30, 35, 45, 60], disponivel: () => true },
  motorAtual: 'hollywood', duracaoAtual: 60, kling4Pago: true, saldo: 100,
  duracoes: [90, 60, 45, 35, 30, 15], motoresDisponiveis: ['hollywood'],
  custoDe: (_, d) => hoje.creditCostForDuration('cinematic_hollywood', true, d), ...custom,
})
expectTarget(direto(ontem.a), 35, 88)
expectTarget(direto(hoje.a), 30, 80)
expectTarget(direto(hoje.a, { duracoes: [35, 60, 90] }), 30, 80)
assert.equal(direto(hoje.a, { saldo: null }).tipo, 'cabe')
assert.equal(direto(hoje.a, { saldo: 44 }).tipo, 'nada_cabe')
assert.equal(direto(hoje.a, { saldo: 44, motoresDisponiveis: ['h3','h3max','omni','s25','veo','kling'],
  custoDe: (m,d) => m === 'hollywood' ? 150 : 1 }).tipo, 'nada_cabe')
const outra = {
  motorAtual: 'seedance',
  custoDe: (m, d) => {
    if (m === 'seedance') return 200
    assert.equal(pedido(d), null, 'não cotar uma alternativa que o pedido recusará')
    return hoje.creditCostForDuration('cinematic_hollywood', true, d)
  },
}
for (const duracaoAtual of [35, 45, 60, 90]) {
  expectTarget(direto(hoje.a, { ...outra, duracaoAtual }), 30, 80, 'outra_camera')
}
assert.equal(direto(hoje.a, { ...outra, motoresDisponiveis: ['seedance'] }).tipo, 'nada_cabe')
assert.equal(direto(hoje.a, { ...outra, duracaoAtual: 35, duracoes: [35] }).tipo, 'nada_cabe')
// Também exercita o resgate da tela com o estado do endpoint, sem ler env no cliente.
const client = read('app/(dashboard)/generate/GenerateClient.tsx')
const ui = block(client, 'const duracoesDoSeletor: Duration[] =', 'return (')
for (const paidLive of [true, false]) {
  const result = run(ui + '\nreturn resgateDeMotor', { aiEngine: 'hollywood', kling4Availability: { paidLive },
    KLING4_PAID_FILM_DURATIONS: hoje.a.KLING4_PAID_FILM_DURATIONS, mode: 'cinematic_ai', curtasOk: false,
    enginePaused: () => false, MAX_NEW_FILM_SECONDS: 60, seedance15Ok: true,
    supportedDurationsFor: createOfflineLoader()('lib/durationByEngine.ts').supportedDurationsFor,
    DURATION_OPTIONS: [35, 60, 90].map(value => ({ value })), duration: 60, credits: 100,
    planoDeResgate: hoje.a.planoDeResgate, motoresDisponiveis: ['hollywood'],
    custoDoMotor: (_, d) => (paidLive ? hoje : legado).creditCostForDuration('cinematic_hollywood', true, d) })
  expectTarget(result, paidLive ? 30 : 35, paidLive ? 80 : 88)
}
console.log('OK — resgate e pedido Kling 4 pago: 60 s / 100 cr, antes 35 s recusados, agora 30 s aceitos com 80 cr.')

// GET /next-action, do pedido anterior até a leitura do link pelo editor.
const env = createOfflineLoader({ env: { KLING4_PAID_LIVE: 'true' } })
const next = 'app/api/next-action/route.ts'
const { engineOffered, enginePaused } = env('lib/engineLaunch.ts')
const { supportedDurationsFor, SEEDANCE_SHORT_SECONDS } = env('lib/durationByEngine.ts')
const { readCreationHandoff } = env('lib/creationHandoff.ts')
const { seriesContinuationHrefOrNull } = env('lib/seriesContinuation.ts')
const { isPublicFilmEngine, MAX_NEW_FILM_SECONDS } = env('lib/create/publicFilmControls1112.ts')
const { creditCostForDuration } = env('lib/credits/engineCost.ts')
const novo = read(next)
function sugestao(src, { segundos = 60, balance = 45, tema = null, regra = 'antiga',
  entrada15 = true, pausa = null, fast = false, vagas = true, isPaidUser = true } = {}) {
  const inicio = src.includes('const cabeNaTela =') ? 'const cabeNaTela =' : 'const acessiveis ='
  return run([
    block(src, 'const MOTORES:', '\n]') + '\n]',
    block(src, 'function deeplinkDoMotor(', '\n}') + '\n}',
    block(src, inicio, 'const shortBy ='),
    block(src, 'const hrefAlternativa =', 'void writeServerEvent('),
    'return secondary',
  ].join('\n'), {
    state: 'dry', ultimo: { topic: tema }, segundos, balance, regra, user: { email: null },
    engineOffered, enginePaused: m => pausa === m || enginePaused(m), MAX_NEW_FILM_SECONDS,
    entrada15, isPaidUser, fastGratisDisponivel: vagas, kineo1Ok: fast, ent: { maxDurationSeconds: 60 },
    duracoesCurtasVisible: () => true, KLING4_PAID_LIVE: true, SEEDANCE_SHORT_SECONDS,
    cabeNoEditor2712: hoje.a.cabeNoEditor2712, creditCostForDuration, supportedDurationsFor,
    seriesContinuationHrefOrNull, DEEPLINK_PADRAO_COMPOSITOR: '/studio/create',
  })
}
const params = s => new URL(s.href, 'https://example.test').searchParams
assert.equal(params(sugestao(old(next))).get('engine'), 'h3')
for (const tema of [null, 'A fox finds a golden key beside a lighthouse.']) {
  const ideia = sugestao(novo, { tema })
  const q = params(ideia)
  assert.equal(q.get('engine'), 'seedance')
  assert.equal(q.has('prompt'), Boolean(tema))
  assert.equal(readCreationHandoff(q).duration, 60)
  assert.equal(ideia.cost, creditCostForDuration('cinematic_ai', true, 60))
  assert(ideia.cost <= 45)
  for (const regra of ['antiga','segundo']) for (const segundos of [15, 30, 35, 45, 60, 90])
    for (const balance of [0,9,10,15,20,35,45,80,100,150]) {
      const s = sugestao(novo, { tema, segundos, regra, balance })
      if (!s) continue
      const q = params(s), m = q.get('engine'), d = readCreationHandoff(q).duration
      assert(isPublicFilmEngine(m))
      assert(d > 0 && d <= 60 && d === Number(q.get('duration')))
      if (m === 'hollywood') assert.equal(pedido(d), null)
      else assert(supportedDurationsFor(m).includes(d))
      assert.equal(s.cost, creditCostForDuration(m === 'hollywood' ? 'cinematic_hollywood' : 'cinematic_ai', true, d, regra))
      assert(s.cost <= balance)
    }
}
assert.equal(sugestao(novo, { pausa: 'seedance' }), null)
assert.equal(sugestao(novo, { entrada15: false, segundos: 15, balance: 10 }), null)
assert.equal(sugestao(novo, { isPaidUser: false, fast: true, vagas: false }), null)
assert.equal(params(sugestao(novo, { isPaidUser: false, fast: true })).get('engine'), 'fast')
console.log('OK · alternativa de saldo com e sem tema, 240 combinações, 45 créditos sem H3, pausa e vagas.')
