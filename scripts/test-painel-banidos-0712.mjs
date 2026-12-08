import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'

const require = createRequire(import.meta.url)

function load(file, imports = {}, transform) {
  const raw = fs.readFileSync(file, 'utf8')
  const code = transform ? transform(raw) : raw
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  const exports = {}
  Function('require', 'exports', outputText)(key => {
    if (key in imports) return imports[key]
    if (key === 'node:crypto') return require(key)
    throw new Error('Unmocked import in ' + file + ': ' + key)
  }, exports)
  return exports
}

const release = load('lib/cinematic/geminiNaEsteiraChave2511.ts')
const labels = load('lib/engineLabel.ts', { './cinematic/geminiNaEsteiraChave2511': release })
const noteHelpers = load('lib/admin/filmNotes.ts')
const monitorHelpers = load('lib/admin/filmMonitor.ts', { '../engineLabel': labels, './filmNotes': noteHelpers })
const readAll = async build => await build()

const NOW = Date.now()
const RECENT_ISO = new Date(NOW - 30 * 60_000).toISOString()
const FUTURE_BAN = new Date(NOW + 24 * 60 * 60_000).toISOString()
const PAST_BAN = new Date(NOW - 24 * 60 * 60_000).toISOString()

const VIDEOS = [
  { id: 'v-bot', user_id: 'u-bot', topic: 'Bot spam', title: 'Bot spam', created_at: RECENT_ISO, engine_used: 'gemini_omni_flash', video_url: 'https://example.invalid/bot.mp4', render_id: 'r-bot', duration: 15 },
  { id: 'v-real', user_id: 'u-real', topic: 'Legit film', title: 'Legit film', created_at: RECENT_ISO, engine_used: 'gemini_omni_flash', video_url: 'https://example.invalid/real.mp4', render_id: 'r-real', duration: 15 },
  { id: 'v-unbanned', user_id: 'u-unbanned', topic: 'Expired ban', title: 'Expired ban', created_at: RECENT_ISO, engine_used: 'gemini_omni_flash', video_url: 'https://example.invalid/unbanned.mp4', render_id: 'r-unbanned', duration: 15 },
  { id: 'v-err', user_id: 'u-err', topic: 'Auth err', title: 'Auth err', created_at: RECENT_ISO, engine_used: 'gemini_omni_flash', video_url: 'https://example.invalid/err.mp4', render_id: 'r-err', duration: 15 },
]

const PROFILES = [
  { id: 'u-bot', email: 'bot@example.invalid', signup_country: 'RU', plan: 'free' },
  { id: 'u-real', email: 'creator@example.invalid', signup_country: 'US', plan: 'starter' },
  { id: 'u-unbanned', email: 'former@example.invalid', signup_country: 'BR', plan: 'free' },
  { id: 'u-err', email: 'timeout@example.invalid', signup_country: 'US', plan: 'free' },
]

const NOTES = [
  { link: 'https://example.invalid/bot.mp4', nota: 2, fonte: 'gemini', defeitos: ['CENA_GENERICA'], quando: RECENT_ISO, updated_at: RECENT_ISO },
  { link: 'https://example.invalid/real.mp4', nota: 9, fonte: 'gemini', defeitos: [], quando: RECENT_ISO, updated_at: RECENT_ISO },
]

async function runMonitor(transforms = {}) {
  const noteReaders = load('lib/admin/filmNotesRead.ts', { '@/lib/supabase/readAll': { readAll }, './filmNotes': noteHelpers }, transforms['lib/admin/filmNotesRead.ts'])
  const query = table => {
    const actions = []
    const builder = {
      then(resolve) {
        let rows = []
        if (table === 'videos') rows = VIDEOS
        else if (table === 'profiles') rows = PROFILES
        else if (table === 'film_review_notes') rows = NOTES
        else if (actions.some(([fn, col, val]) => fn === 'eq' && col === 'name' && val === 'nota_auto')) rows = []
        else if (actions.some(([fn, col, val]) => fn === 'eq' && col === 'name' && val === 'compose_submission_claim')) rows = []
        else rows = []
        return Promise.resolve({ data: rows, error: null }).then(resolve)
      },
    }
    for (const method of ['select', 'eq', 'like', 'or', 'not', 'order', 'limit', 'in', 'gte']) {
      builder[method] = (...args) => { actions.push([method, ...args]); return builder }
    }
    return builder
  }

  const db = {
    from: query,
    auth: {
      admin: {
        async getUserById(id) {
          if (id === 'u-bot') return { data: { user: { id, banned_until: FUTURE_BAN } }, error: null }
          if (id === 'u-unbanned') return { data: { user: { id, banned_until: PAST_BAN } }, error: null }
          if (id === 'u-err') throw new Error('auth timeout')
          return { data: { user: { id, banned_until: null } }, error: null }
        },
      },
    },
  }

  const route = load('app/api/admin/film-monitor/route.ts', {
    'next/server': { NextResponse: Response },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { email: 'admin@usekineo.com' } } }) } }) },
    '../_shared/db': { isAdminEmail: () => true, serviceClient: () => db },
    '../_shared/mrr': { isPayingPlan: plan => plan === 'starter' },
    '@/lib/engineLabel': labels,
    '@/lib/supabase/readAll': { readAll },
    '@/lib/admin/film15Receipts0212': { readFilm15Receipts: async () => new Map() },
    '@/lib/internalAccounts': { isInternalEmail: () => false },
    '@/lib/admin/filmNotes': noteHelpers,
    '@/lib/admin/filmNotesRead': noteReaders,
    '@/lib/admin/liveCache': load('lib/admin/liveCache.ts'),
    '@/lib/admin/filmMonitor': monitorHelpers,
  }, transforms['app/api/admin/film-monitor/route.ts'])

  const res = await route.GET()
  assert.equal(res.status, 200)
  return res.json()
}

function checkReal(data) {
  assert.equal(data.recent.some(f => f.userId === 'u-bot'), false, 'conta bloqueada (banned_until futuro) nao pode aparecer em recent')
  assert.equal(data.reviews.some(f => f.userId === 'u-bot'), false, 'conta bloqueada nao pode aparecer em reviews')
  assert.equal(data.recent.some(f => f.userId === 'u-real'), true, 'conta normal continua em recent')
  assert.equal(data.recent.some(f => f.userId === 'u-unbanned'), true, 'conta com ban expirado volta a aparecer')
  assert.equal(data.recent.some(f => f.userId === 'u-err'), true, 'erro de leitura do auth nao esconde conta valida')
  const geminiStats = data.noteStats[0].engines[0].gemini
  assert.equal(geminiStats.count, 1, 'nota de conta bloqueada nao entra na media/contagem do painel')
  assert.equal(geminiStats.mean, 9, 'media Gemini deve ignorar a nota 2 da conta bloqueada')
}

const real = await runMonitor()
checkReal(real)

const MUTANTS = [
  ['M1 isUserBannedUntil volta a retornar false sempre', {
    'lib/admin/filmNotesRead.ts': src => src.replace('return Number.isNaN(parsed) || parsed > now', 'return false'),
  }],
  ['M2 statsCache deixa conta bloqueada vazar nas medias', {
    'app/api/admin/film-monitor/route.ts': src => src.replace('&& !blockedUsers.has(owner.id)', ''),
  }],
  ['M3 snapshot deixa conta bloqueada vazar em recent', {
    'app/api/admin/film-monitor/route.ts': src => src.replace('const visibleRecent = videos.filter(f => !f.user_id || !blockedUsers.has(f.user_id))', 'const visibleRecent = videos'),
  }],
]

for (const [name, transforms] of MUTANTS) {
  const mutated = await runMonitor(transforms)
  assert.throws(() => checkReal(mutated), assert.AssertionError, `Mutante nao foi pego: ${name}`)
  console.log('ok  mutante morto:', name)
}
console.log('PASS test-painel-banidos-0712: banned_until oculto em recent/reviews/stats + 3/3 mutantes mortos')
