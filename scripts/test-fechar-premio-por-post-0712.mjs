// FECHAR-PREMIO-POR-POST-0712 — guardião com mutante para fechamento da rota antiga /api/post-reward.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'

function load(file, mocks = {}, sourceTransform) {
  const raw = fs.readFileSync(file, 'utf8')
  const source = sourceTransform ? sourceTransform(raw) : raw
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  const exports = {}
  const mod = { exports }
  Function('require', 'exports', 'module', outputText)(key => {
    if (key in mocks) return mocks[key]
    throw new Error(`Unmocked import in ${file}: ${key}`)
  }, exports, mod)
  return mod.exports
}

function makeFakeAdmin(initialCredits = 0) {
  const state = {
    credits: initialCredits,
    postRewardInserts: [],
    postRewardCounts: 0,
    profileUpdates: [],
    events: [],
  }
  const client = {
    from(table) {
      const filters = {}
      const builder = {
        select(_cols, _opts) { return builder },
        eq(col, val) { filters[col] = val; return builder },
        maybeSingle() {
          if (table === 'profiles') return Promise.resolve({ data: { is_pro: false, plan: 'free', video_credits: state.credits }, error: null })
          return Promise.resolve({ data: null, error: null })
        },
        insert(row) {
          if (table === 'post_rewards') state.postRewardInserts.push(row)
          if (table === 'events') state.events.push(row)
          return Promise.resolve({ error: null })
        },
        update(patch) {
          if (table === 'profiles') {
            state.profileUpdates.push(patch)
            if (typeof patch.video_credits === 'number') state.credits = patch.video_credits
          }
          return builder
        },
        delete() { return builder },
        then(resolve, reject) {
          let payload = { data: null, error: null }
          if (table === 'post_rewards') {
            state.postRewardCounts++
            payload = { count: 0, error: null }
          }
          return Promise.resolve(payload).then(resolve, reject)
        },
      }
      return builder
    },
  }
  return { state, client }
}

async function runScenario({ flagValue, user }) {
  const { state, client } = makeFakeAdmin(5)
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const prevSvc = process.env.SUPABASE_SERVICE_ROLE_KEY
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake-service-key'
  try {
    const flagMod = load('lib/premioPorPostAntigo0712.ts', {}, src =>
      flagValue === null ? src : src.replace(/PREMIO_POR_POST_ANTIGO_0712\s*=\s*(true|false)/, `PREMIO_POR_POST_ANTIGO_0712 = ${flagValue}`),
    )
    const { POST } = load('app/api/post-reward/route.ts', {
      'next/server': { NextRequest: Request, NextResponse: Response },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
      '@supabase/supabase-js': { createClient: () => client },
      '@/lib/premioPorPostAntigo0712': flagMod,
    })
    const req = new Request('https://example.invalid/api/post-reward', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'https://www.youtube.com/shorts/abc12345' }),
    })
    const res = await POST(req)
    const body = await res.json()
    return { status: res.status, body, state, flagDefault: flagMod.PREMIO_POR_POST_ANTIGO_0712 }
  } finally {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL; else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl
    if (prevSvc === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = prevSvc
  }
}

// 1. Default OFF: recusa honesta em inglês, 0 insert em post_rewards, 0 crédito, evento post_reward_closed_0712
const offRes = await runScenario({ flagValue: null, user: { id: 'u-ac09', email: 'ac09@example.invalid' } })
assert.equal(offRes.flagDefault, false, 'PREMIO_POR_POST_ANTIGO_0712 deve iniciar desligada (false)')
assert.equal(offRes.status, 410)
assert.equal(offRes.body.closed, true)
assert.match(offRes.body.error, /closed/i)
assert.equal(offRes.state.postRewardInserts.length, 0, 'desligada não pode inserir em post_rewards')
assert.equal(offRes.state.postRewardCounts, 0, 'desligada não deve nem consultar teto antes de recusar')
assert.equal(offRes.state.profileUpdates.length, 0, 'desligada não pode somar créditos')
assert.equal(offRes.state.credits, 5)
assert.deepEqual(offRes.state.events.map(e => e.name), ['post_reward_closed_0712'])
assert.equal(offRes.state.events[0].user_id, 'u-ac09')

// 2. Sem usuário logado continua 401 e não grava evento
const anonRes = await runScenario({ flagValue: null, user: null })
assert.equal(anonRes.status, 401)
assert.equal(anonRes.state.events.length, 0)
assert.equal(anonRes.state.postRewardInserts.length, 0)

// 3. Par de tela em GenerateClient.tsx: o cartão antigo some junto com a chave
const uiSource = fs.readFileSync('app/(dashboard)/generate/GenerateClient.tsx', 'utf8')
assert.match(uiSource, /import\s*\{\s*PREMIO_POR_POST_ANTIGO_0712\s*\}\s*from\s*'@\/lib\/premioPorPostAntigo0712'/)
assert.match(uiSource, /if\s*\(!PREMIO_POR_POST_ANTIGO_0712\)\s*return/)
assert.match(uiSource, /\{PREMIO_POR_POST_ANTIGO_0712\s*&&\s*phase\s*===\s*'done'\s*&&\s*planTier\s*===\s*'free'\s*&&\s*!hasPaid\s*&&\s*!showTrialPostVideoOffer\s*&&\s*\(/)
assert.match(uiSource, /Post it, get 20 credits/, 'texto histórico preservado atrás da chave')

// 4. MUTANTE: com PREMIO_POR_POST_ANTIGO_0712 = true, o caminho antigo volta a inserir e creditar +20
const onMutant = await runScenario({ flagValue: true, user: { id: 'u-ac09', email: 'ac09@example.invalid' } })
assert.equal(onMutant.status, 200)
assert.equal(onMutant.body.creditsAdded, 20)
assert.equal(onMutant.state.postRewardInserts.length, 1, 'mutante ligado volta a inserir')
assert.equal(onMutant.state.profileUpdates.length, 1, 'mutante ligado volta a creditar')
assert.equal(onMutant.state.credits, 25)
assert.deepEqual(onMutant.state.events.map(e => e.name), ['post_reward_claimed'])
assert.notEqual(onMutant.status, 410, 'mutante ligado seria pego pelo fechamento')

// 5. Post to Earn novo (lib/postToEarnGrant.ts) segue intacto
assert.ok(fs.existsSync('lib/postToEarnGrant.ts'), 'lib/postToEarnGrant.ts deve continuar intacto')

console.log('FECHAR-PREMIO-POR-POST-0712: server close, no post_rewards/credit write, closed event, UI parity and 1-line mutant passed.')
