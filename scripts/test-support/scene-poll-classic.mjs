// Classic polling fixtures have no paid marker or retry budget. The real
// finalizer still verifies terminal evidence and owns the refund decision.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './offline-ts-loader.mjs'

const forbidden = () => { throw Error('No provider work in classic polling tests') }
const trialProvider = {
  KLING4_T2V_MODEL: 'kling/v4/text-to-video', KLING4_I2V_MODEL: 'kling/v4/image-to-video',
  KLING4_REFERENCE_MODEL: 'kling/v4/reference-to-video', KLING4_TRIAL_TIMEOUT_MS: 480000,
  pollKling4TrialVideo: forbidden,
}
const load = createOfflineLoader({ mocks: {
  '@/lib/kling4Trial': trialProvider,
  '@/lib/kling4TrialFallback': { ensureKling4TrialFallback: forbidden },
} })
export function classicPoll(imports) {
  const finalizer = createOfflineLoader({ mocks: {
    './claim': imports['@/lib/cinematic/claim'],
    '@/lib/credits/refund': imports['@/lib/credits/refund'],
  } })('@/lib/cinematic/sceneFailureFinalizer')
  const compose = load('@/lib/composeClaim')
  return {
    '@/lib/cinematic/longoNaoCai3112': load('@/lib/cinematic/longoNaoCai3112'),
    '@/lib/cinematic/trialOmni0212': load('@/lib/cinematic/trialOmni0212'),
    '@/lib/cinematic/recuperarLongo3112': load('@/lib/cinematic/recuperarLongo3112'),
    '@/lib/cinematic/blocoPerdido2612': load('@/lib/cinematic/blocoPerdido2612'), // KINEO-BLOCO-PERDIDO-2612: o módulo real
    '@/lib/safety/portaDoFilme2912': load('@/lib/safety/portaDoFilme2912'), // PORTA-DO-FILME-2912: o módulo real
    '@/lib/cinematic/motorCaiu2812': load('@/lib/cinematic/motorCaiu2812'), // MOTOR-CAIU-2812: o módulo real
    '@/lib/cinematic/recusaDoMotor2812': load('@/lib/cinematic/recusaDoMotor2812'), // RECUSA-DO-MOTOR-2812: o módulo real
    '@/lib/kling4Trial': trialProvider,
    '@/lib/kling4TrialAsyncStatus': load('@/lib/kling4TrialAsyncStatus'),
    '@/lib/kling4PaidAsyncStatus': {
      kling4PaidMarker: () => null, kling4PaidPollIdsMatch: () => false, advanceKling4PaidStatus: forbidden,
    },
    '@/lib/cinematic/sceneRecovery': {
      sceneRetryPollIdsMatch: () => false,
      recoverSceneFailures: async () => ({ segurar: false }),
    },
    '@/lib/cinematic/filme15sSemH30212': load('@/lib/cinematic/filme15sSemH30212'),
    // KINEO-DIALOGO-VIRA-FALA-2412 — o reconhecedor real: filme sem a marca nunca é "fala parada". O fim da fala tem guardião próprio (test-fala-perdida-2412).
    '@/lib/cinematic/falaPerdida2412': {
      filmeParadoSemFala2412: load('@/lib/cinematic/falaPerdida2412').filmeParadoSemFala2412,
      encerrarFilmeSemFala2412: forbidden, respostaDoFilmeSemFala2412: forbidden,
    },
    '@/lib/cinematic/sceneFailureFinalizer': {
      async finalizeSceneFailure(input) {
        // Only the new lease uses the in-memory store below. Reads and writes
        // of cinematic claims keep the test's existing HMAC and failure paths.
        let lease
        const db = {
          from(table) {
            assert.equal(table, 'events')
            const original = input.db.from?.(table)
            return {
              ...original,
              async insert(row) {
                assert.equal(row.name, compose.COMPOSE_CLAIM_EVENT)
                assert.ok(row.metadata.scene_failure_finalizer.authority)
                assert.equal(lease, undefined)
                lease = row
                return { error: null }
              },
              delete() {
                const filters = {}
                return {
                  eq(k, v) { filters[k] = v; return this },
                  then(ok) {
                    assert.equal(filters.id, lease.id)
                    assert.equal(filters['metadata->>authority'], lease.metadata.authority)
                    assert.equal(filters['metadata->scene_failure_finalizer->>authority'], lease.metadata.scene_failure_finalizer.authority)
                    lease = undefined
                    ok({ error: null })
                  },
                }
              },
            }
          },
        }
        const result = await finalizer.finalizeSceneFailure({ ...input, db })
        if (result.closed) assert.equal(lease, undefined)
        return result
      },
    },
  }
}
