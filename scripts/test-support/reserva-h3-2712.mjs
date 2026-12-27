// b7c3087a6 (newFilmPolicy.ts) proibiu novos vídeos MiniMax em 14/12.
// Os envios antigos continuam verificáveis no pai imediato. Exige o objeto git.
// A prova de hoje exige a recusa real na rota, na fila e na reserva, sem rede.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createOfflineLoader } from './offline-ts-loader.mjs'

export const antesDoBloqueio = '9a54f4987792d98eafd57bb023d69384dd592c10'
export function historicoH32712(path) {
  return execFileSync('git', ['--no-pager','show','--no-ext-diff','--no-textconv', antesDoBloqueio + ':' + path], {
    cwd: new URL('../../', import.meta.url), encoding:'utf8', maxBuffer: 16 << 20,
  }).replace(/\r\n/g, '\n')
}

export async function reservaVigente2712() {
  const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const image = 'minimax/h3-max-turbo/image-to-video', text = 'minimax/h3-max-turbo/text-to-video'
  const shots = [1,2,3].map(i => ({ prompt: 'p' + i, duration: 7, image_url: 'https://fixture.invalid/' + i }))
  const marker = { version: 'kling4_trial_2810', engine_used: 'kling4', original_request_id: 'id',
    fallback_scenes: shots, fallback_response: { scenes: shots } }
  const claim = { response: { duration: 15, aspect: '9:16', kling4_trial: marker }, quality: 'cinematic_ai',
    authorizedCompletedUrls: [], falRequestIds: ['id'] }
  let writes = 0
  const forbidden = () => { writes++; throw Error('envio ou gravação inesperada') }
  const load = createOfflineLoader({
    env: { FAL_KEY: 'offline' }, globals: { fetch: forbidden },
    mocks: {
      '@/lib/safety/nudityPolicy': {}, '@/lib/rateLimit': {}, '@/lib/semConviteDeLetreiro': {},
      '@/lib/cinematic/reservaComImagem2011': {}, '@/lib/serverEvents': {}, '@/lib/kling4TrialBudget': {},
      '@/lib/cinematic/claim': {
        loadVerifiedCinematicClaim: async () => ({ ok: true, claim }),
        startKling4TrialFallback: forbidden, switchKling4TrialToSeedanceFallback: forbidden, gravarImagensDaReserva: forbidden,
        RESERVA_SEEDANCE_MODEL: text, RESERVA_H3_MODEL: image,
      },
    },
  })
  const { retiredVideoModel } = load('lib/cinematic/newFilmPolicy.ts')
  const { submitFalQueueOnce } = load('lib/falQueue.ts')
  const fallback = load('lib/kling4TrialFallback.ts')
  const route = read('app/api/generate-video-cinematic/route.ts')
  const start = route.indexOf('    const submittedScenes = kling4Trial?.job')
  const end = route.indexOf('    if (desfechoMultiBloco0612.desfechoEvento', start)
  assert.ok(start >= 0 && end > start, 'despacho ausente')
  const dispatch = '(async()=>{' + route.slice(start, end) + 'return submittedScenes})()'
  for (const usedModel of [image, text]) {
    assert.equal(retiredVideoModel(usedModel), true)
    const result = await vm.runInNewContext(dispatch, {
      kling4Trial: { job: null }, despachoMultiBloco0612: null, ehStandardMultiBloco0612: false,
      usedModel, SEEDANCE_MODEL: 'seedance', retiredVideoModel, submitAllScenes: forbidden,
    })
    assert.equal(result.ids.length, 0)
    assert.equal(result.models.length, 0)
    await assert.rejects(submitFalQueueOnce(usedModel, {}), e => e.status === 410 && e.ambiguous === false)
  }
  for (const submit of [fallback.submitKling4TrialSeedanceFallback, fallback.submitKling4TrialH3Fallback]) {
    await assert.rejects(submit(shots[0]), e => e instanceof fallback.Kling4FallbackSubmitError &&
      e.message === 'seedance_fallback_submit_failed' && e.ambiguous === false)
  }
  for (const reason of ['provider_failed','timeout']) {
    const result = await fallback.ensureKling4TrialFallback({
      db: { rpc: forbidden }, claim, reason, submit: forbidden, submitH3: forbidden, desenharImagem: forbidden,
    })
    assert.equal(result.ok, true)
    assert.equal(result.noAccepted, true)
    assert.equal(result.pending, false)
    assert.equal(result.ambiguous, false)
  }
  assert.equal(writes, 0)
  assert.doesNotMatch(read('lib/kling4TrialFallback.ts'), /fetch\(/)
  assert.match(read('lib/kling4PaidAsyncStatus.ts'), /!marker.fallback_started && retiredVideoModel/)
  console.log('Vigente: novos H3 bloqueados no despacho, na fila e na reserva, zero envios.')
}
