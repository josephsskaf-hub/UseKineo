// Exercise the actual pre-debit selector without loading the route's clients or sending an order.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const route = 'app/api/generate-video-cinematic/route.ts'
const load = createOfflineLoader({
  mocks: { '@/lib/stripe': { stripe: null } },
  source(file, source) {
    if (file !== route) return source
    const start = source.indexOf('const porta0212Base:')
    const end = source.indexOf('const upfrontDebit = await ensureCinematicDebit(cost)', start)
    assert.ok(start > 0 && end > start)
    return `
      import { KLING4_TRIAL_LIVE } from '@/lib/kling4TrialPolicy'
      import { isPayingPlan } from '@/app/api/admin/_shared/mrr'
      import { isSeedance15 } from '@/lib/durationByEngine'
      import { vozPedida2511 } from '@/lib/cinematic/falaDosPersonagens2511'
      import { portaFatia16s0612 } from '@/lib/cinematic/fatia16sSemH30612'
      import { portaDoFilme15s0212, FILME_15S_SEM_H3_0212, filme15sSemH3Ligado } from '@/lib/cinematic/filme15sSemH30212'
      import { standardFilmSupported, unavailableFilm } from '@/lib/cinematic/newFilmPolicy'
      import { resolverViaMultiBloco0612 } from '@/lib/cinematic/omniPagante35s0612'
      import { desenhoInfantilDoPedido } from '@/lib/kidsCartoon/kidsCartoon'
      export async function select(body, flags) {
        const { duration } = body, planVal = flags.plan ?? 'creator'
        const desenhoInfantil = desenhoInfantilDoPedido({ raw:body.kids_cartoon, texto:body.prompt, engine:body.engine, duration, aberto:true })
        if (desenhoInfantil.recusa) return desenhoInfantil.recusa.reason
        const isPaidUser = isPayingPlan(planVal), currentPlan = planVal, currentProfile = {has_paid: true}, PAID_PLANS = new Set()
        const seedanceShortFilm = duration === 15 && isSeedance15(body.engine)
        const casaExata0212 = false, kidsPedidoAdmitido = !!flags.order, k4GratisEnsaio = false, estrelaAtiva = !!flags.star
        const aspectRequested = flags.aspect ?? '9:16', requestedFilmAspect = aspectRequested
        const trialActive = false, regionFreeFilmAdmitted = false, freeWeeklyAdmitted = false
        const prior0212 = { filmes: 3, debitos: 2, barrado: !!flags.blocked }
        const wantsKling = false, wantsVeo = false, wantsSora = false, costQuality = 'cinematic_ai'
        const motorDoFilmeGratis2511 = async () => flags.reserve ? 'reserva' : 'gemini', cinematicAdmin = null
        const releaseBirthClaim = async () => {}, NextResponse = {json: value => value.reason}
        const tempos2912 = { fim() {} }
        let kling4TrialCandidate = false
        ${source.slice(start, end)}
        return porta0212 || viaMultiBloco0612.modoDespacho
      }`
  },
})
const { select } = load(route)
const { kidsCinematicPayload } = load('lib/kidsCartoon/kidsCartoon.ts')
const body = kidsCinematicPayload({ generationId: 'offline', script: 'Fynn finds a lantern.',
  request: { duration: 15, character: 'fynn', language: 'en' } })
assert.equal(await select(body, {}), 'pago')
for (const flags of [{plan:'free'}, {plan:'creator_trial'}, {blocked:true}, {order:true},
  {star:true}, {aspect:'16:9'}, {aspect:'1:1'}, {reserve:true}]) {
  assert.equal(await select(body, flags), 'film_engine_unavailable', JSON.stringify(flags))
}
assert.equal(await select({ ...body, voice_mode:'characters' }, {}), 'film_engine_unavailable')
assert.equal(await select({ ...body, kids_cartoon:undefined }, {}), 'pago')
for (const duration of [30,35,45,60]) assert.equal(await select({ ...body, duration }, {}), 'public')
for (const duration of [29,31,44,46,90]) assert.match(await select({ ...body, duration }, {}), /duration/)
const { portaFatia16s0612 } = load('lib/cinematic/fatia16sSemH30612.ts')
const paid = { pago:true, desenhoInfantil:true, cartoonNarradoAssinante:true, aspecto:'9:16', filme15s:true, casaExata:false }
assert.equal(portaFatia16s0612({ ...paid, modo:'off' }), null)
assert.equal(portaFatia16s0612({ ...paid, candidatoGratis:true }), null)
assert.equal(portaFatia16s0612({ ...paid, ensaioK4:true }), null)
assert.equal(portaFatia16s0612({ ...paid, pago:false }), null)
console.log('OK · Cartoon Standard · eligibility before debit · 15/35/60 and exclusions')
