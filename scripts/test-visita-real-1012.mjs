// KINEO-VISITA-REAL-1012 — guardião offline do "pouso frio no cadastro" (robô sem origem direto em /signup ou /login).
// Roda com: node scripts/test-visita-real-1012.mjs (sem rede, sem banco).
// Prova, EXECUTANDO o código:
//   1) a regra pura: pouso em /signup ou /login sem source, referrer_host e utm_source = robô; com qualquer origem,
//      em outra página ou em /signup-alguma-coisa = gente;
//   2) o sink (marcarRoboSemOrigem com path) grava is_bot=true + bot_reason 'pouso_frio_cadastro' só no pouso; o motivo
//      de CN/SG/HK continua primeiro; sem path = linha igual à de antes;
//   3) o admin aplica a regra às linhas antigas: firstHumanLandings (fluxo por país e painel de crescimento) e a chegada
//      do painel ao vivo deixam o pouso frio de fora; o /admin/funnel conta o pouso frio como robô;
//   4) os 158 pousos do surto de 09–10/12 (forma real, sem dado pessoal) saem; os pousos com origem ficam;
//   5) mutantes reais morrem.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ID = 'lib/requestIdentity.ts'
const RULE = 'lib/pousoFrioCadastro.ts'
const COMPRADOR = 'lib/admin/fluxoPaisComprador.ts'
const LIVE = 'lib/admin/livePresence.ts'
const FUNNEL = 'app/api/admin/funnel/route.ts'
const ROUTE = 'app/api/events/route.ts'
const LEITURA = 'lib/admin/fluxoPaisLeitura.ts'
const GROWTH = 'lib/admin/readGrowthDays0612.ts'
const read = (rel) => readFileSync(resolve(root, rel), 'utf8').replace(/\r\n/g, '\n')

function resolveLocal(rel) {
  for (const c of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(root, c)
    if (existsSync(abs) && statSync(abs).isFile()) return c
  }
  return null
}

function makeLoader(replacements = {}) {
  const cache = new Map()
  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const raw = replacements[rel] ?? read(rel)
    const js = ts.transpileModule(raw, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: rel,
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const req = (spec) => {
      let target = null
      if (spec.startsWith('@/')) target = resolveLocal(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveLocal(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      if (spec === 'crypto' || spec === 'node:crypto') return {}
      throw new Error(`Offline loader refused dependency: ${spec} (from ${rel})`)
    }
    vm.runInNewContext(js, { module: mod, exports: mod.exports, require: req, process, console, URL, URLSearchParams, Math, Date, JSON, Set, Map, RegExp, Object, Array, String, Number, Boolean, Error },
      { filename: rel })
    return mod.exports
  }
  return load
}

const POUSO = 'landing_session_started'
const FRIO = { device: 'desktop', is_bot: false, source: null, referrer_host: null, utm_source: null, surface: null, country: 'US', bot_family: 'nenhum' }

// Forma real dos pousos do surto (consulta só-leitura de 10/12): /signup, sem origem nenhuma, desktop.
const SURTO = Array.from({ length: 158 }, (_, i) => ({ path: '/signup', meta: { ...FRIO, country: ['US', 'IT', 'MX', 'BD', 'DE'][i % 5] } }))
// Gente: chega com origem, ou em outra página. Nenhum pode sair.
const GENTE = [
  ['/signup', { ...FRIO, source: 'nav' }],
  ['/signup', { ...FRIO, utm_source: 'email' }],
  ['/signup', { ...FRIO, referrer_host: 'chatgpt.com' }],
  ['/login', { ...FRIO, source: 'chatgpt' }],
  ['/', FRIO],
  ['/create/film', FRIO],
  ['/free-ai-shorts/horror', FRIO],
  ['/signup-free', FRIO],
  ['/pricing', FRIO],
]
const ROBO_FORMAS = [['/signup', FRIO], ['/login', FRIO], ['/signup/', FRIO], ['/Signup', FRIO], ['/signup?next=/studio', FRIO], ['/login#x', { ...FRIO, source: '  ' }]]

function suite(over = {}) {
  const load = makeLoader(over)
  const id = load(ID)
  const regra = load(RULE)
  // 1) regra pura (módulo do admin) e a cópia do sink respondem igual em todos os casos
  for (const [path, meta] of ROBO_FORMAS) assert.equal(regra.ehPousoFrioCadastro(path, meta), true, `pouso frio não reconhecido: ${path}`)
  for (const [path, meta] of GENTE) assert.equal(regra.ehPousoFrioCadastro(path, meta), false, `gente marcada como robô: ${path} ${JSON.stringify(meta)}`)
  assert.equal(regra.ehPousoFrioCadastro(null, FRIO), false)
  for (const [path, meta] of [...ROBO_FORMAS, ...GENTE, [null, FRIO], ['/login', { ...FRIO, referrer_host: 'x.com' }]]) {
    assert.equal(id.ehPousoFrioCadastro(path, meta), regra.ehPousoFrioCadastro(path, meta), `a cópia do sink difere da regra do admin em ${path}`)
  }
  assert.equal(id.BOT_REASON_POUSO_FRIO, 'pouso_frio_cadastro')
  assert.equal(regra.BOT_REASON_POUSO_FRIO, id.BOT_REASON_POUSO_FRIO)
  assert.equal(regra.POUSO_FRIO_CADASTRO_1012, id.POUSO_FRIO_CADASTRO_1012, 'as duas chaves precisam andar juntas')
  assert.ok(!/^import /m.test(read(RULE)), 'lib/pousoFrioCadastro.ts precisa ficar sem import (módulo puro)')
  assert.deepEqual([...read(ID).matchAll(/^import .* from '([^']+)'/gm)].map((x) => x[1]), ['crypto', './requestIdentityCore'], 'identidade restrita ao hash e ao núcleo puro')
  assert.doesNotMatch(read('lib/requestIdentityCore.ts'), /^import /m)

  // 2) sink: a ordem da rota (motivo de CN/SG/HK primeiro, depois o pouso frio)
  const sink = (name, meta, path) => { id.marcarRoboSemOrigem(name, meta); id.marcarPousoFrioCadastro(name, meta, path); return meta }
  const m1 = sink(POUSO, { ...FRIO, bot_reason: 'cliente' }, '/signup')
  assert.equal(m1.is_bot, true, 'o sink não marcou o pouso frio')
  assert.equal(m1.bot_reason, 'pouso_frio_cadastro')
  const m2 = sink('organic_signup_handoff_viewed', { ...FRIO }, '/signup')
  assert.equal(m2.is_bot, false, 'o sink tocou evento que não é o pouso')
  const m3 = sink(POUSO, { ...FRIO, country: 'SG', source: 'ai_assistant_likely' }, '/effects')
  assert.equal(m3.bot_reason, 'cn_sg_hk_sem_origem', 'o motivo de CN/SG/HK deixou de vir primeiro')
  const m4 = sink(POUSO, { ...FRIO }, undefined)
  assert.equal(m4.is_bot, false, 'sem path a linha mudou')
  const m5 = sink(POUSO, { ...FRIO, source: 'nav' }, '/signup')
  assert.equal(m5.is_bot, false, 'pouso com origem marcado no sink')
  const m6 = sink(POUSO, { ...FRIO, is_bot: true, bot_family: 'googlebot' }, '/signup')
  assert.equal(m6.bot_reason, undefined, 'o motivo novo foi por cima do User-Agent de robô')
  const rota = read(ROUTE)
  const iRobo = rota.indexOf('marcarRoboSemOrigem(name, stampedMetadata)\n'), iFrio = rota.indexOf('marcarPousoFrioCadastro(name, stampedMetadata, path)')
  assert.ok(iRobo > 0 && iFrio > iRobo, 'a rota não chama o pouso frio depois do motivo de CN/SG/HK')

  // 3) admin: fluxo por país + painel de crescimento (firstHumanLandings) e chegada ao vivo
  const comprador = load(COMPRADOR)
  const t0 = Date.parse('2026-12-10T12:00:00Z')
  const landings = [
    ...SURTO.map((s, i) => ({ session_id: `robo-${i}`, user_id: null, created_at: new Date(t0 + i * 1000).toISOString(), country: s.meta.country, is_bot: 'false', path: s.path, source: null, referrer_host: null, utm_source: null })),
    ...GENTE.map(([path, meta], i) => ({ session_id: `gente-${i}`, user_id: null, created_at: new Date(t0 + i * 1000).toISOString(), country: 'US', is_bot: 'false', path, source: meta.source, referrer_host: meta.referrer_host, utm_source: meta.utm_source })),
  ]
  const humanos = comprador.firstHumanLandings(t0 + 3_600_000, landings, new Set())
  assert.equal(humanos.size, GENTE.length, `fluxo por país contou ${humanos.size} e devia contar ${GENTE.length} (só gente)`)
  assert.equal(comprador.pousoEhRobo(landings[0]), true)
  assert.match(read(LEITURA), /landingColumns = '[^']*source:metadata->>source[^']*referrer_host:metadata->>referrer_host[^']*utm_source:metadata->>utm_source/, 'a leitura do fluxo por país não traz a origem do pouso')
  assert.match(read(GROWTH), /if \(pousoEhRobo\(l\)\) \{/, 'o painel de crescimento não conta o pouso frio como robô')
  assert.match(read(GROWTH), /'Cadastro sem origem'/, 'o painel de crescimento não diz o que mede')

  const live = load(LIVE)
  const rows = landings.map((l) => ({ ...l, name: POUSO, metadata: { source: l.source, referrer_host: l.referrer_host, utm_source: l.utm_source } }))
  const chegadas = live.liveSessionStarts([...rows, ...rows.filter(l => l.session_id.startsWith('gente-')).map(l => ({ ...l, name: 'visit_stay', metadata: { clicked: true } }))], t0 + 3_600_000)
  const total = chegadas instanceof Map ? chegadas.size : Array.isArray(chegadas) ? chegadas.length : Object.keys(chegadas).length
  assert.equal(total, GENTE.length, `painel ao vivo contou ${total} chegadas e devia contar ${GENTE.length}`)

  // /admin/funnel: isBotLanding reconhece o pouso frio pelas linhas antigas
  const funnel = read(FUNNEL)
  assert.match(funnel, /function isBotLanding\(event: Pick<EventRow, 'metadata' \| 'path'>\): boolean \{[\s\S]{0,400}?\|\| ehPousoFrioCadastro\(event\.path, event\.metadata\)/, '/admin/funnel não conta o pouso frio como robô')
}

suite()
console.log('PASS base: regra, sink, fluxo por país, painel ao vivo e /admin/funnel')

const idSrc = read(ID)
const ruleSrc = read(RULE)
const mutantes = [
  ['sem /login', { [RULE]: ruleSrc.replace("limpo !== '/signup' && limpo !== '/login'", "limpo !== '/signup'") }],
  ['ignora referrer', { [RULE]: ruleSrc.replace('semValor(m.source) && semValor(m.referrer_host) && semValor(m.utm_source)', 'semValor(m.source) && semValor(m.utm_source)') }],
  ['ignora utm', { [RULE]: ruleSrc.replace('semValor(m.source) && semValor(m.referrer_host) && semValor(m.utm_source)', 'semValor(m.source) && semValor(m.referrer_host)') }],
  ['pega /signup-qualquer', { [RULE]: ruleSrc.replace("if (limpo !== '/signup' && limpo !== '/login') return false", "if (!limpo.startsWith('/signup') && limpo !== '/login') return false") }],
  ['chave OFF', { [RULE]: ruleSrc.replace('export const POUSO_FRIO_CADASTRO_1012 = true as boolean', 'export const POUSO_FRIO_CADASTRO_1012 = false as boolean') }],
  ['cópia do sink sem /login', { [ID]: idSrc.replace("limpo !== '/signup' && limpo !== '/login'", "limpo !== '/signup'") }],
  ['cópia do sink ignora referrer', { [ID]: idSrc.replace('semValorNoPouso(m.source) && semValorNoPouso(m.referrer_host) && semValorNoPouso(m.utm_source)', 'semValorNoPouso(m.source) && semValorNoPouso(m.utm_source)') }],
  ['sink não grava is_bot', { [ID]: (() => {
    const inicio = idSrc.indexOf('export function marcarPousoFrioCadastro(')
    return idSrc.slice(0, inicio) + idSrc.slice(inicio).replace('    metadata.is_bot = true\n', '')
  })() }],
  ['sink por cima do UA de robô', { [ID]: idSrc.replace('  if (name !== EVENTO_POUSO_ROBO) return null\n  if (metadata.is_bot === true) return null\n  return ehPousoFrioCadastro', '  if (name !== EVENTO_POUSO_ROBO) return null\n  return ehPousoFrioCadastro') }],
  ['sink em qualquer evento', { [ID]: idSrc.replace("  if (name !== EVENTO_POUSO_ROBO) return null\n  if (metadata.is_bot === true) return null\n  return ehPousoFrioCadastro", "  if (metadata.is_bot === true) return null\n  return ehPousoFrioCadastro").replace("    if (name !== EVENTO_POUSO_ROBO) return\n    delete metadata.bot_reason", "    delete metadata.bot_reason") }],
  ['fluxo por país sem a regra', { [COMPRADOR]: read(COMPRADOR).replace(" || pousoEhRobo(landing) || ", ' || ') }],
  ['ao vivo sem a regra', { [LIVE]: read(LIVE).replace('visitasDeGente(rows, now).pessoas.values()', 'rows.filter(row => row.name === "landing_session_started")') }],
]
let mortos = 0
for (const [nome, over] of mutantes) {
  const changed = Object.entries(over).some(([rel, src]) => src !== read(rel))
  assert.ok(changed, `mutante "${nome}" não alterou o código (âncora velha)`)
  try {
    suite(over)
    console.log(`SOBREVIVEU: ${nome}`)
  } catch {
    mortos++
  }
}
assert.equal(mortos, mutantes.length, `${mutantes.length - mortos} mutante(s) sobreviveram`)
console.log(`PASS: ${mortos}/${mutantes.length} mutantes mortos`)
