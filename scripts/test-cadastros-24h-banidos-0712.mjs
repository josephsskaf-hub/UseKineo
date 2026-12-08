import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'

function load(file, imports = {}, transform) {
  const raw = fs.readFileSync(file, 'utf8')
  const code = transform ? transform(raw) : raw
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  const exports = {}
  Function('require', 'exports', outputText)(key => {
    if (key in imports) return imports[key]
    throw new Error('Unmocked import in ' + file + ': ' + key)
  }, exports)
  return exports
}

const NOW = Date.now()
const hAgo = h => new Date(NOW - h * 3600_000).toISOString()
const FUTURE_BAN = new Date(NOW + 48 * 3600_000).toISOString()
const PAST_BAN = new Date(NOW - 24 * 3600_000).toISOString()

const CADASTROS = [
  { id: 'u-bot1', nome: 'botpool1@example.invalid', entrou: hAgo(2), pais: 'RU', ultimoPasso: 'created', nota: null, filme: null, entrouPor: 'email', dispositivo: 'desktop' },
  { id: 'u-bot2', nome: 'kineolookalike@example.invalid', entrou: hAgo(5), pais: 'RU', ultimoPasso: 'created', nota: null, filme: 'https://example.invalid/bot.mp4', entrouPor: 'email', dispositivo: 'desktop' },
  { id: 'u-real24', nome: 'realcreator@gmail.com', entrou: hAgo(6), pais: 'US', ultimoPasso: 'watched', nota: null, filme: 'https://example.invalid/real.mp4', entrouPor: 'google', dispositivo: 'mobile' },
  { id: 'u-expired', nome: 'unbanned@gmail.com', entrou: hAgo(10), pais: 'BR', ultimoPasso: 'created', nota: null, filme: null, entrouPor: 'google', dispositivo: 'desktop' },
  { id: 'u-err', nome: 'lookuperror@gmail.com', entrou: hAgo(12), pais: 'US', ultimoPasso: 'created', nota: null, filme: null, entrouPor: 'google', dispositivo: 'desktop' },
  { id: 'u-bot-old', nome: 'botold@example.invalid', entrou: hAgo(30), pais: 'RU', ultimoPasso: 'created', nota: null, filme: null, entrouPor: 'email', dispositivo: 'desktop' },
  { id: 'u-real-old', nome: 'older@gmail.com', entrou: hAgo(32), pais: 'US', ultimoPasso: 'created', nota: null, filme: null, entrouPor: 'google', dispositivo: 'desktop' },
]

const readAll = async build => await build()

async function runRoute({ transforms = {}, notesThrow = false } = {}) {
  const noteReaders = load('lib/admin/filmNotesRead.ts', {
    '@/lib/supabase/readAll': { readAll },
    './filmNotes': load('lib/admin/filmNotes.ts'),
  }, transforms['lib/admin/filmNotesRead.ts'])

  const db = {
    rpc: async () => ({
      data: { periodos: [], nota_dias: [], cadastros: CADASTROS },
      error: null,
    }),
    from: () => {
      if (notesThrow) throw new Error('simulated film notes failure')
      const builder = {
        then: resolve => Promise.resolve({ data: [], error: null }).then(resolve),
      }
      for (const m of ['select', 'eq', 'in', 'or', 'not', 'order']) {
        builder[m] = () => builder
      }
      return builder
    },
    auth: {
      admin: {
        async getUserById(id) {
          if (id === 'u-bot1' || id === 'u-bot2' || id === 'u-bot-old') {
            return { data: { user: { id, banned_until: FUTURE_BAN } }, error: null }
          }
          if (id === 'u-expired') {
            return { data: { user: { id, banned_until: PAST_BAN } }, error: null }
          }
          if (id === 'u-err') {
            throw new Error('transient timeout')
          }
          return { data: { user: { id, banned_until: null } }, error: null }
        },
      },
    },
  }

  const route = load('app/api/admin/numeros-empresa/route.ts', {
    'next/server': { NextResponse: { json: (body, o = {}) => ({ status: o.status ?? 200, body }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { email: 'admin@usekineo.com' } } }) } }) },
    '../_shared/db': { isAdminEmail: () => true, serviceClient: () => db },
    '@/lib/internalAccounts': { INTERNAL_EXACT_EMAILS: [], INTERNAL_LIKE_PATTERNS: [] },
    '@/lib/admin/liveCache': load('lib/admin/liveCache.ts'),
    '@/lib/supabase/readAll': { readAll },
    '@/lib/admin/filmNotesRead': noteReaders,
    '@/lib/engineLabel': { verifiedFilmEngine: engine => engine },
  }, transforms['app/api/admin/numeros-empresa/route.ts'])

  return await route.GET()
}

const numeros = load('lib/admin/numerosEmpresa.ts')
const uiSrc = fs.readFileSync('components/admin/NumerosEmpresa.tsx', 'utf8')
assert.ok(uiSrc.includes('Cadastros nas últimas 24 horas{lista ? ` (${lista.em24h})` : \'\'}'), 'title counter must reflect lista.em24h')

// 1. Happy path: only non-blocked accounts remain in payload, reducing 24h title counter from 5 to 3 and older rows from 2 to 1
const ok = await runRoute()
assert.equal(ok.status, 200)
const visibleIds = ok.body.cadastros.map(c => c.id)
assert.deepEqual(visibleIds, ['u-real24', 'u-expired', 'u-err', 'u-real-old'])
const lista = numeros.cadastrosVisiveis(ok.body.cadastros, NOW, 0)
assert.equal(lista.em24h, 3, '24h title counter must drop from 5 to 3 after excluding 2 blocked accounts')
assert.equal(lista.visiveis.length, 3, '24h table rows exclude blocked accounts')
assert.equal(lista.restam, 1, 'remaining older accounts exclude blocked accounts')

// 2. Fallback when noteCache query fails must still hide blocked accounts
const fallback = await runRoute({ notesThrow: true })
assert.equal(fallback.status, 200)
assert.deepEqual(fallback.body.cadastros.map(c => c.id), ['u-real24', 'u-expired', 'u-err', 'u-real-old'])

// 3. Mutants must turn red
async function expectMutantRed(name, file, replaceArgs) {
  const res = await runRoute({
    transforms: { [file]: src => src.replace(...replaceArgs) },
  })
  const ids = res.body.cadastros.map(c => c.id)
  const exact = JSON.stringify(ids) === JSON.stringify(['u-real24', 'u-expired', 'u-err', 'u-real-old'])
  assert.equal(exact, false, `Mutant ${name} was not caught!`)
  console.log('  mutant killed:', name)
}

await expectMutantRed(
  'M1-no-filter',
  'app/api/admin/numeros-empresa/route.ts',
  ['const cadastros = blockedUsers.size > 0 ? enriched.filter(c => !blockedUsers.has(c.id)) : enriched', 'const cadastros = enriched'],
)
await expectMutantRed(
  'M2-empty-blocked-read',
  'app/api/admin/numeros-empresa/route.ts',
  ['...await readBlockedUserIds(admin, data.cadastros.flatMap(c => c.id ? [c.id] : [])),', ''],
)
await expectMutantRed(
  'M3-inverted-ban-expiry',
  'lib/admin/filmNotesRead.ts',
  ['Number.isNaN(parsed) || parsed > now', 'Number.isNaN(parsed) || parsed < now'],
)

console.log('ok: cadastros 24h exclui contas bloqueadas do titulo e da tabela')
