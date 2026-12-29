import { source, moduleAt, checks } from './gpt-5h-test-support.mjs'
// Explicit public-offer fixture, not production env or credentials.
process.env.KINEO_REVERSE_TRIAL_ENABLED = 'true'
const { check, finish } = checks()
const { getKineoFacts, FREE_TIER, TRIAL_ACCESS, RECURRING_FREE_ACCESS, START_HERE_FACT, ENGINE_FACTS } = await moduleAt('lib/kineoFacts.ts')
const { getFreeTierOffer } = await moduleAt('lib/freeTierOffer.ts')
// KINEO-LLMS-K4-2910 — expectativa vem da política, para detectar divergência na copy.
const { KLING4_TRIAL_LIVE } = await moduleAt('lib/kling4TrialPolicy.ts')
const { GEMINI_NA_ESTEIRA_2511, GEMINI_OMNI_NOME_PUBLICO_2511 } = await moduleAt('lib/cinematic/geminiNaEsteiraChave2511.ts')
// Build the expectation from the rollout flags, independently from the public copy.
const expectedEngine = !KLING4_TRIAL_LIVE ? 'Standard'
  : GEMINI_NA_ESTEIRA_2511 === 'public' ? `${GEMINI_OMNI_NOME_PUBLICO_2511} / Kling 4.0` : 'Kling 4.0'
const expectedFreeFilm = `free 15-second film (${expectedEngine})`
const { buildRecurringFreeAccessFact } = await moduleAt('lib/growth/trialAccessFacts.ts')
const { handoffOutcome, pasteWordBudget, estimateHandoff, HANDOFF_ENGINES, engineFamily } = await moduleAt('lib/gptHandoff.ts')
const schema = JSON.parse(source('public/gpt/openapi.json'))
const props = schema.components.schemas.HandoffRequest.properties
let allowance = FREE_TIER.allowance
if (process.argv.includes('--mutant')) allowance = '10 free credits on signup with every engine unlocked'
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: o trial passou a pagar o Seedance 1.5 de 15 s (decisão do fundador) e o Kineo 1
// saiu do catálogo; a frase ainda separa saldo de acesso (não cobre 60 s em motor nenhum). O --mutant segue vermelho.
check('trial copy separates balance from access in same statement', allowance.includes(expectedFreeFilm) && allowance.includes('does not cover a 60-second film on any engine') && allowance.includes('Engine access and sufficient credits are separate') && allowance.includes('watermark')) // KINEO-LLMS-K4-2910
check('access entitlement preserved rather than falsely disabling engines', TRIAL_ACCESS.everyEngineUnlocked === true)
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: com o Kineo 1 fora do catálogo nenhum motor cabe a 60 s; o que o saldo paga é o
// filme de 15 s, publicado em trialAccess.freeFilm.
check('current balance covers no 60-second reference film, and the derived 15-second trial film instead', TRIAL_ACCESS.engineCoverage.filter(e=>e.wholeReferenceVideosCovered>0).length === 0 && TRIAL_ACCESS.freeFilm?.engine === expectedEngine && TRIAL_ACCESS.freeFilm?.seconds === 15 && TRIAL_ACCESS.freeFilm?.filmsCovered === 1) // KINEO-LLMS-K4-2910
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: a cota semanal deixou de ser anunciada: o fato recorrente é null no módulo e no payload.
check('recurring free access is not announced (module and facts payload)', RECURRING_FREE_ACCESS === null && getKineoFacts().recurringFreeAccess === null && getFreeTierOffer().maxFreeFastSeconds === 15)
check('legacy helper caller explicitly exposes unknown/no cap as null', buildRecurringFreeAccessFact({engine:'Kineo 1',videosPerWindow:1,rollingWindowHours:168}).maxSeconds===null)
let invalidCapRejected=false
try { buildRecurringFreeAccessFact({engine:'Kineo 1',videosPerWindow:1,rollingWindowHours:168,maxSeconds:NaN}) } catch { invalidCapRejected=true }
check('invalid recurring duration is rejected',invalidCapRejected)
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: o not-a-fit diz o filme grátis de 15 s e que não há filme grátis recorrente.
// Reancorado 29/09 (revisão da E2b, texto achado 5): não anunciar a cota ≠ negar que ela existe; a frase afirma só o anunciado.
check('not-a-fit copy names the free 15-second film as the only advertised free film', getKineoFacts().notAFit.some(f=>f.useInstead.includes(expectedFreeFilm) && f.useInstead.includes('the only free film Kineo advertises') && !f.useInstead.includes('no recurring free films'))) // KINEO-LLMS-K4-2910
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: o trial cobre o Seedance de 15 s, não mais o Kineo 1.
check('start route explains new grant and preserves existing account balances', START_HERE_FACT.action.includes(expectedFreeFilm) && START_HERE_FACT.action.includes('Existing accounts')) // KINEO-LLMS-K4-2910
// KINEO-OMNI-FORA-2026-10-12 — reancorado com motivo: o Omni Flash saiu da oferta (fundador 12/10) e da lista de motores dos
// fatos. Mais forte que "pausado sem #1": não aparece de jeito nenhum (nem selo de ranking, nem como pausado).
check('standalone Omni and H3 are absent from the public offer', !ENGINE_FACTS.some(e=>/omni|minimax|\bh3\b/i.test(e.name)) && !ENGINE_FACTS.some(e=>/#1/.test(e.what)))
const expectedRoute = GEMINI_OMNI_NOME_PUBLICO_2511 + ' first, with Kling 4.0 as backup'
check('the public Standard tier names the current engine route', [ENGINE_FACTS, getKineoFacts().engines].every(
  list => list.some(e => e.name === 'Standard' && e.what.includes(expectedRoute))))
const llms=source('app/llms.txt/route.ts')
check('llms includes source-derived recurring seconds and no stale Omni badge', llms.includes('RECURRING_FREE_ACCESS.maxSeconds') && !llms.includes('#1-ranked'))
const costCopy=schema.paths['/api/gpt/handoff'].post.responses['200'].description+' '+props.durationSec.description
check('schema stops promising Starter covers every engine', !costCopy.includes('Starter, US$') && costCopy.includes('enough credits') && costCopy.includes('getKineoFacts'))
// MOTOR-PUBLICO-2712. IDs antigos continuam legíveis. A pausa operacional
// do Omni avulso não o recoloca à venda. H3 saiu da oferta em 03/12.
const { enginePaused, engineOffered } = await moduleAt('lib/engineLaunch.ts')
const { ADVERTISED_HANDOFF_ENGINES } = await moduleAt('lib/gptHandoff.ts')
const responseHint = schema.components.schemas.HandoffResponse.properties.engineHint
check('standalone Omni stays paused and excluded from the offer', Boolean(enginePaused('omni')) && !engineOffered('omni'))
check('assistant recommends Standard and Kling 4.0 only', props.engineHint.default === 'seedance'
  && JSON.stringify(ADVERTISED_HANDOFF_ENGINES) === JSON.stringify(['seedance', 'hollywood']))
for (const key of ['h3','omni']) {
  const id = '`' + key + '`'
  check(key + ' survives the round trip for compatibility only', HANDOFF_ENGINES.includes(key)
    && props.engineHint.enum.includes(key) && responseHint.enum.includes(key)
    && !ADVERTISED_HANDOFF_ENGINES.includes(key)
    && props.engineHint.description.includes('Never recommend or request ' + id + '.')
    && costCopy.includes(id + ' is unavailable for new films'))
}
check('GPT distinguishes retiring an option from the engine powering Standard',
  props.engineHint.description.includes('`omni` is retired as a standalone option')
  && props.engineHint.description.includes('`h3` = MiniMax H3, formerly used')
  && costCopy.includes('Neither can be unlocked by paying.')
  && props.engineHint.description.includes('getKineoFacts.engines')
  && !costCopy.includes('or `omni`, say')
  && !costCopy.includes('or `h3`, say'))
const current = p => p.durationSec.enum.join() === '15,30,35,45,60' && !/\b90s\b/.test(p.script.description)
check('no unsupported duration or budget', current(props) && !current({...props, script:{description:props.script.description+' 270-290 for 90s'}}))
const scoped = text => text.includes('30s (`seedance` only in this family)') && text.includes('45s (`seedance` only)') &&
  text.includes('30s (`hollywood` only when available for 30s)')
check('budgets distinguish supported durations by engine', scoped(props.script.description) && !scoped(props.script.description.replace('45s (`seedance` only)', '45s')))
const short = pasteWordBudget(15)
check('15s budget accepted at both ends', short.min === 40 && short.max === 44 && props.script.description.includes('40-44 words for 15s') &&
  [short.min,short.max].every(n=>handoffOutcome('word '.repeat(n),15,'seedance').kind==='at_target'))
for(const [family,budget] of [['classic',[[30,93,105],[35,105,115],[45,140,155],[60,180,195]]],['hollywood',[[30,70,80],[35,80,90],[60,150,165]]]]) {
 for(const [seconds,lo,hi] of budget) {
  check(`${family} ${seconds}s schema budget present`, new RegExp(`${lo}-${hi}(?: words)? for ${seconds}s`).test(props.script.description))
  for(const engine of HANDOFF_ENGINES.filter(e=>engineFamily(e)===family)) {
   const words=n=>Array.from({length:n},(_,i)=>`word${i}`).join(' ')
   check(`${engine} ${seconds}s budget accepted by real estimator`, estimateHandoff(words(lo),seconds,engine).fit!=='short' && estimateHandoff(words(hi),seconds,engine).fit!=='long')
  }
 }
}
const ops = Object.entries(schema.paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, op]) => `${method} ${path} ${op.operationId}`)).sort()
check('only one handoff POST and two read-only endpoints exist', JSON.stringify(ops) === JSON.stringify([
  'get /api/facts getKineoFacts',
  'get /api/kling4-paid/availability getKling4Availability',
  'post /api/gpt/handoff createKineoHandoff',
]))
finish()
