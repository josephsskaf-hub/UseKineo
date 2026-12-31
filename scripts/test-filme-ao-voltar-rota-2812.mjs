// Só leituras em memória. Até a montagem é autenticada pela função real.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const userId = 'autor', generationId = 'historia-teste', renderId = 'montagem', quality = 'cinematic_ai', cost = 1
const tabelas = { events: [], videos: [] }
const db = { from(nome) {
  let linhas = tabelas[nome]
  return { select() { return this }, eq(k, v) { linhas = linhas.filter(x => x[k] === v); return this },
    or(filtro) {
      assert.equal(filtro, 'published_via.is.null,published_via.neq.quarantine')
      linhas = linhas.filter(x => x.published_via !== 'quarantine')
      return this
    }, maybeSingle() { return { data: linhas[0] } } }
} }
let claim = null, actor = null, acessos = 0
const load = createOfflineLoader({
  env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'teste' },
  mocks: {
    'next/server': { NextResponse: { json: body => body } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: () => ({ data: { user: actor } }) } }) },
    '@supabase/supabase-js': { createClient: () => { acessos++; return db } },
    '@/lib/cinematic/claim': { loadVerifiedCinematicClaim: () => ({ ok: true, claim }), CINEMATIC_DELIVERABLE_REFUND_REASONS: new Set(['provider_failed_refunded']) },
    '@/lib/cinematic/qualityRejection': {}, '@/lib/cinematic/sceneRetry': {},
  },
})
const { GET } = load('app/api/compose/active/route')
const ler = (q = 'generationId=' + generationId) => GET({ url: 'https://example.invalid/api/compose/active?' + q })
const c = load('lib/composeClaim'), claimId = c.composeClaimId(userId, generationId)
const metadata = { generation_id: generationId, render_id: renderId, status: 'done', quality, cost,
  authority: c.signComposeClaim('teste', { userId, generationId, claimId, status: 'done', renderId, quality, cost }) }
tabelas.events.push({ id: claimId, name: c.COMPOSE_CLAIM_EVENT, path: c.COMPOSE_CLAIM_PATH, session_id: generationId, user_id: userId, metadata })
const pronto = { id: 'ilha', user_id: userId, render_id: renderId, status: 'completed', video_url: '/ilha.mp4', created_at: '2001-01-01' }
tabelas.videos.push({ ...pronto, user_id: 'outro', video_url: '/privado' }, { ...pronto, render_id: 'outra', video_url: '/recente' }, pronto)
assert.ok((await ler()).error)
assert.equal(acessos,0,'visita não consulta dados')
actor = { id: 'outra-conta' }
assert.equal((await ler()).video_url,undefined)
actor = { id: userId }
assert.equal((await ler()).video_url, '/ilha.mp4')
assert.equal((await ler('renderId=' + renderId)).video_url, '/ilha.mp4')
assert.equal((await ler('generationId=outra-historia')).video_url, undefined)
assert.equal((await ler('generationId=' + generationId + '&renderId=outra')).degraded, true)
pronto.published_via = 'quarantine'
assert.equal((await ler()).state, 'removed')
assert.equal((await ler('renderId=' + renderId)).video_url, undefined)
delete pronto.published_via
metadata.render_id = 'outra'
assert.equal((await ler()).degraded, true)
tabelas.events.length = 0
claim = { status: 'settled' }
assert.equal((await ler()).state, 'rendering')
claim = { status: 'released', creditCost: 1, resolutionReason: 'unknown' }
assert.equal((await ler()).refunded, false)
claim.resolutionReason = 'provider_failed_refunded'
const fechado = await ler()
assert.equal(fechado.generation_id, generationId)
assert.equal(fechado.state, 'failed')
assert.equal(fechado.refunded, true)
assert.equal(fechado.error, 'This cinematic generation was closed and its credits were refunded.')
console.log('OK · dono, geração, assinatura, filme antigo e confirmação de estorno')
