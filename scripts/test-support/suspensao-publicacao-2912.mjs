import assert from 'node:assert/strict'
import ts from 'typescript'
import { accountSuspended, suspendedError } from '../../lib/safety/accountSuspension.ts'

// Executa os dois métodos sem credenciais. Compara com a mesma rota sem a guarda.
export async function confereSuspensao(source) {
  const guarda = 'if (accountSuspended(user)) return { erro: NextResponse.json(suspendedError, { status: 403 }) }'
  assert.equal(source.split(guarda).length, 2)
  const anterior = source.replace(guarda, '')
  let user
  const mocks = {
    '@/lib/temporada': await import('../../lib/temporada.ts'),
    'next/server': { NextResponse: Response },
    '@/lib/safety/accountSuspension': { accountSuspended, suspendedError },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
    '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ treatAsPaid: true }) },
    '@/lib/credits/regraDaConta2701': { regraParaMostrar: async () => ({}) },
  }
  function load(src) {
    const rota = {}
    const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
    new Function('exports', 'require', 'process', js)(rota, id => mocks[id] ?? {}, { env: {} })
    return rota
  }
  const antes = load(anterior), agora = load(source)
  for (const method of ['GET', 'POST']) {
    async function executar(rota) {
      const res = await rota[method]({ nextUrl: new URL('https://offline.invalid/') })
      return [res.status, await res.json()]
    }
    for (user of [null, { id: 'a' }, { id: 'a', banned_until: '2020-01-01T00:00:00Z' }]) {
      const original = await executar(antes)
      assert.equal(original[0], user ? 200 : 401)
      assert.deepEqual(await executar(agora), original)
    }
    user = { id: 'a', banned_until: '2099-01-01T00:00:00Z' }
    const bloqueio = async rota => assert.deepEqual(await executar(rota), [403, suspendedError])
    await bloqueio(agora)
    await assert.rejects(bloqueio(antes), assert.AssertionError)
  }
  return anterior
}
