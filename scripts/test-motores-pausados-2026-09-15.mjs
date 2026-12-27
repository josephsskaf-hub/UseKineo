// KINEO-MOTOR-EM-MANUTENCAO-2026-09-15 — decisão do fundador (15/09, noite): MiniMax H3, Omni Flash e
// Seedance 2.5 pausados para novas gerações; Kineo 1, Kling 2.5 e Kling 3 mantidos; Seedance 1.5 e Veo 3.1
// em prova. Este guardião prova: (a) o interruptor único; (b) o servidor recusa ANTES de qualquer débito e
// deixa o ensaio de $0 interno passar; (c) as duas telas de escolha não deixam apertar o motor pausado;
// (d) as superfícies públicas (FAQ/schema, nav, tabela de preços, llms.txt, pricing, calculadora, páginas
// de motor) param de vender o que está pausado; (e) nada foi apagado (custos e páginas continuam).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import vm from 'node:vm'
import ts from 'typescript'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
// Preservar a bateria completa da oferta de 13/10 sem checkout e sem alterar o produto.
const rd = p => execFileSync('git', ['show', '6ec9b8744e4679e93774bdf2e68fe647342ccb80:' + p], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 32 << 20 }).replace(/\r\n/g, '\n')
const hoje = (p) => readFileSync(join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const roda = (src, globals = {}) => { const js = ts.transpileModule(src, { compilerOptions: { module: 1, target: 9 } }).outputText; const exp = {}; vm.runInNewContext(js, { exports: exp, console, ...globals }); return exp }

console.log('== (a–d) Histórico 6ec9b8744. Interruptor único, executado ==')
const launchSrc = rd('lib/engineLaunch.ts').replace(/import \{ isInternalEmail \} from '@\/lib\/internalAccounts'\n/, '')
const loadLaunch = createOfflineLoader()
const L = roda(launchSrc, { require: name => loadLaunch(name, join(RAIZ, 'lib')), isInternalEmail: (e) => /@usekineo\.com$|josephsskaf/.test(String(e ?? '')) })
// REANCORADO KINEO-S25-ABRE-2026-10-06 — o Seedance 2.5 saiu da manutenção (aposta A do fundador, 06/10: 3 filmes de teste
// pelo critério do H3) e voltou SÓ para quem paga — o portão pago é provado em scripts/test-s25-abre-2026-10-06.mjs. A
// vigilância desta trava segue a mesma para quem continua pausado: o Omni (pausado, recusado antes do débito) e os ativos.
checa('omni pausado; os cinco da oferta + H3 (de volta em 22/09) + Seedance 2.5 (de volta em 06/10, só plano pago) ativos', ['omni'].every((k) => L.enginePaused(k)) && ['fast', 'seedance', 'kling', 'veo', 'hollywood', 'avatar', 'h3', 's25', '', undefined, null].every((k) => !L.enginePaused(k)))
checa('cada pausa tem data, rótulo, mensagem com "paused for maintenance", "Nothing was charged" e alternativa ativa', L.PAUSED_ENGINE_KEYS.length >= 1 && L.PAUSED_ENGINE_KEYS.every((k) => { const p = L.enginePaused(k); return p && p.since === '2026-09-15' && /paused for maintenance/.test(p.message) && /Nothing was charged/.test(p.message) && ['hollywood', 'kling'].includes(p.alternative.key) && !L.enginePaused(p.alternative.key) }))
checa('qualityPaused espelha pela quality do biller', !L.qualityPaused('cinematic_h3') && L.qualityPaused('cinematic_omni') && !L.qualityPaused('cinematic_s25') && !L.qualityPaused('cinematic_hollywood') && !L.qualityPaused('cinematic_kling') && !L.qualityPaused('cinematic_veo') && !L.qualityPaused('cinematic_ai') && !L.qualityPaused('fast'))
// KINEO-AVATAR-FORA-2026-09-28 — re-ancorada: exigia 'Seven' e a lista terminando em 'Avatar'. O fundador tirou o
// Avatar do catálogo público em 27/09 ("avatar sai por hora"): com AVATAR_PUBLIC=false a contagem é 'Six' e a lista
// termina em 'Kineo 1'. A intenção original (contagem/lista só com o que o público pode apertar) segue a mesma;
// o guardião test-avatar-fora-2026-09-28.mjs prova que virar o interruptor devolve 'Seven' e o Avatar.
// Reancorado 29/09 (KINEO-KINEO1-FORA-2026-09-29): o Kineo 1 também saiu do catálogo público (KINEO1_PUBLIC=false) —
// "Five" e a lista termina em 'Seedance 1.5'. A intenção (só o que o público pode apertar, sem Omni/S25) é a mesma.
// REANCORADO KINEO-S25-ABRE-2026-10-06 — Six: o Seedance 2.5 voltou ao catálogo público marcado "(paid plans)" (o servidor
// só o roda para plano pago) e a frase de pausa nomeia SÓ o Omni. A intenção é a mesma: só o que o público pode ver e
// apertar, sem o pausado, e o que exige plano dito na própria lista.
// KINEO-H3MAX-2026-10-13 — reancorado com motivo: Seven — o MiniMax H3 Max entrou no catálogo público logo depois do MiniMax H3
// (H3MAX_PUBLIC=true, fundador 13/10 "vai H3 Max"). A intenção é a mesma: só o que o público pode ver e apertar, sem o pausado.
checa('contagem e lista públicas só com os disponíveis (Seven: H3 de volta, H3 Max novo, Seedance 2.5 de volta só plano pago, sem Omni, Avatar e Kineo 1 fora do catálogo) e a frase de pausa nomeia só o Omni', L.AVATAR_PUBLIC === false && L.KINEO1_PUBLIC === false && L.VIDEO_ENGINE_COUNT_WORD === 'Seven' && L.VIDEO_ENGINE_COUNT_SENTENCE_START === 'Seven' && !/Omni|Avatar|Kineo 1/.test(L.VIDEO_ENGINE_LIST_COPY) && /^Veo 3.1, Kling 3, Kling 2.5, MiniMax H3, MiniMax H3 Max, Seedance 1.5 and Seedance 2.5 \(paid plans\)$/.test(L.VIDEO_ENGINE_LIST_COPY) && L.PAUSED_ENGINES_COPY === '' && L.enginePaused('omni') !== null && !L.engineOffered('omni')) // KINEO-H3-DE-VOLTA-2026-09-22 · KINEO-AVATAR-FORA-2026-09-28 · KINEO-S25-ABRE-2026-10-06 · KINEO-OMNI-FORA-2026-10-12 (reancorado: o Omni segue PAUSADO no servidor, mas saiu da oferta — a frase pública de pausa não o cita e fica vazia)
checa('S25 público (S25_PUBLIC=true, 06/10) — e o servidor só o roda para quem paga (lib/s25Access.ts) — nada foi apagado', L.S25_PUBLIC === true && rd('app/api/generate-video-cinematic/route.ts').includes("import { s25AccessFor } from '@/lib/s25Access'"))

console.log('== (b) servidor: recusa antes do débito, ensaio interno passa ==')
const rc = rd('app/api/generate-video-cinematic/route.ts')
const iGate = rc.indexOf('const pausa = enginePaused(body.engine)')
const iCost = rc.indexOf('const cost = creditCostForDuration(costQuality, true, duration)')
const iAuth = rc.indexOf("if (body.dry_run === true && !isDryRunAccount(user.email)) {")
checa('gate existe, importa do interruptor único, e vem DEPOIS da auth/dry-run e ANTES do primeiro custo de crédito', iGate > 0 && iCost > iGate && iAuth > 0 && iGate > iAuth && rc.includes("import { S25_PUBLIC, enginePaused } from '@/lib/engineLaunch'"))
checa('gate: 423 com reason engine_paused, mensagem, alternativa, charged:false; evento engine_paused_refused; ensaio de conta interna passa', rc.includes("return NextResponse.json({ error: pausa.message, reason: 'engine_paused', engine: body.engine, alternative: pausa.alternative, retryable: false, charged: false, refunded: false }, { status: 423 })") && rc.includes("name: 'engine_paused_refused'") && rc.includes("if (pausa && !isDryRunAccount(user.email)) {"))
checa('KINEO-MANUTENCAO-INTERNA: conta interna passa também no render real (log nomeado), e a decisão continua amarrada a isDryRunAccount — quem não é interno recebe o 423', rc.includes("if (pausa && isDryRunAccount(user.email) && body.dry_run !== true) console.log(`[cinematic] KINEO-MANUTENCAO-INTERNA:") && rc.indexOf("if (pausa && !isDryRunAccount(user.email)) {") < rc.indexOf("reason: 'engine_paused'") && !rc.includes("if (pausa && !(body.dry_run === true && isDryRunAccount(user.email))) {"))
{
  // executa a decisão do gate com a função real
  const decide = (engine, dryRun, email) => { const pausa = L.enginePaused(engine); return Boolean(pausa && !(dryRun === true && /josephsskaf/.test(email))) }
  // REANCORADO KINEO-S25-ABRE-2026-10-06: o caso "ensaio de cliente recusa" passa a ser no Omni (o s25 saiu da pausa; a
  // recusa dele para quem não paga é o portão pago, provado em scripts/test-s25-abre-2026-10-06.mjs).
  checa('decisão: omni real (qualquer conta) recusa; omni ensaio interno passa; kling real passa; omni ensaio de cliente recusa; s25 não é mais pausa', decide('omni', false, 'josephsskaf@gmail.com') && !decide('omni', true, 'josephsskaf@gmail.com') && !decide('kling', false, 'x@y.z') && decide('omni', true, 'cliente@x.z') && !decide('s25', false, 'cliente@x.z') && !decide('h3', false, 'cliente@x.z')) // KINEO-H3-DE-VOLTA-2026-09-22: h3 real de cliente passa
}
checa('recuperação preservada: retry-hollywood-scene, cinematic-clip-status, compose e cron não ganharam gate', !rd('app/api/retry-hollywood-scene/route.ts').includes('enginePaused') && !rd('app/api/cinematic-clip-status/route.ts').includes('enginePaused') && !rd('app/api/compose/route.ts').includes('enginePaused') && !rd('app/api/cron/finish-stranded-renders/route.ts').includes('enginePaused'))
checa('custos continuam no biller (nada apagado)', /case 'cinematic_h3'/.test(rd('lib/credits/engineCost.ts')) && /case 'cinematic_omni'/.test(rd('lib/credits/engineCost.ts')) && /case 'cinematic_s25'/.test(rd('lib/credits/engineCost.ts')))

console.log('== (c) telas de escolha ==')
const st = rd('app/(dashboard)/studio/StudioClient.tsx')
// KINEO-AVATAR-FORA-2026-09-28 — re-ancorada: o import do StudioClient ganhou AVATAR_PUBLIC ao lado de enginePaused;
// a exigência continua a mesma (enginePaused vem do interruptor único).
checa('Studio: card pausado desabilitado, com "Maintenance" e a alternativa; ?engine= pausado não é honrado; H3/Omni/S25 continuam no catálogo', /import \{ enginePaused(, [A-Za-z0-9_]+)* \} from '@\/lib\/engineLaunch'/.test(st) /* reancorado 29/09 (E2b): SEEDANCE_15S_PUBLIC tem dígitos */ && st.includes('disabled={Boolean(pausa)} aria-disabled={Boolean(pausa)} title={pausa ? pausa.message : undefined}') && st.includes('<UiLabel>Maintenance</UiLabel>') && st.includes('Temporarily paused for maintenance · use ${pausa.alternative.label} meanwhile') && st.includes("&& !ENGINES.find((x) => x.key === e)?.paused) setEngine(e as EngineKey)") && st.includes("{ key: 'h3', paused: Boolean(enginePaused('h3')),") && /key: 'h3'/.test(st) && !/\{ key: 'omni'/.test(st) && /key: 's25'/.test(st)) // KINEO-OMNI-FORA-2026-10-12 — reancorado: o card do Omni saiu do seletor (fora da oferta); o mecanismo de card pausado segue provado no H3/S25
const gc = rd('app/(dashboard)/generate/GenerateClient.tsx')
checa('Generate: chip pausado desabilitado com "Maintenance" e alternativa; ?engine= pausado ignorado nos dois pontos', gc.includes("import { enginePaused } from '@/lib/engineLaunch'") && gc.includes('const pausa = enginePaused(m.key)') && gc.includes("{m.label}{pausa ? ' · Maintenance' : ''}") && gc.includes('Temporarily paused · use ${pausa.alternative.label} meanwhile') && gc.includes("      if (enginePaused(engine) && searchParams.get('maint') !== '1') return") && gc.includes("].includes(urlEnginePick) && (!enginePaused(urlEnginePick) || searchParams?.get('maint') === '1')"))
checa('Generate: sem &maint=1 o ?engine= pausado continua caindo no padrão (o bypass é opt-in e o servidor decide quem renderiza)', gc.includes("if (enginePaused(engine) && searchParams.get('maint') !== '1') return // KINEO-MANUTENCAO-INTERNA"))
checa('Generate: a recusa 423 chega à tela pelo ramo genérico (data.error) — o texto do servidor já traz a alternativa', gc.includes("setError(typeof data?.error === 'string' ? data.error : GENERIC_ERROR)"))

console.log('== (d) superfícies públicas ==')
const land = rd('app/KineoLanding.tsx')
checa('landing: FAQ lê a lista/pausa do interruptor; nav não mostra Omni nem H3 enquanto pausados', land.includes('<UiLabel>{VIDEO_ENGINE_LIST_COPY}</UiLabel><UiLabel>. </UiLabel><UiLabel>{PAUSED_ENGINES_COPY}</UiLabel><UiLabel> You choose the engine per video,') && !land.includes('/studio?engine=omni') /* KINEO-OMNI-FORA-2026-10-12 — reancorado: o item do Omni saiu do mega-menu */ && land.includes("{!enginePaused('h3') && <NavEngineItem href=\"/studio?engine=h3") && !/Omni Flash \(Google’s #1-ranked video model, Aug 2026\), Veo 3\.1, Kling 3, MiniMax H3/.test(land))
const sd = rd('components/StructuredData.tsx')
checa('schema/FAQ: nenhuma lista fixa com H3/Omni; usa a lista e a frase de pausa', !/MiniMax H3/.test(sd) && !/Omni Flash/.test(sd) && (sd.match(/PAUSED_ENGINES_COPY/g) || []).length >= 2)
const mp = rd('app/models-pricing/page.tsx')
checa('tabela de preços: linhas pausadas filtradas (qualityPaused) e a nota de pausa visível; linhas continuam no catálogo', mp.includes('{ROWS.filter((r) => !qualityPaused(r.quality)).map((r) => {') && mp.includes('{PAUSED_ENGINES_COPY}') && !/key: 'omni'/.test(mp) && /key: 'h3'/.test(mp)) // KINEO-OMNI-FORA-2026-10-12 — reancorado: a linha do Omni saiu da tabela (fora da oferta)
// 16/09: o llms.txt passou a ser GERADO do interruptor único (Codex 7c6adc82) — a frase fixa saiu; a prova é o laço sobre PAUSED_ENGINE_KEYS e a frase por motor.
{
  const ll = rd('app/llms.txt/route.ts')
  const fixo = /MiniMax H3, Omni Flash and Seedance 2\.5 are temporarily paused for maintenance since 15 September 2026/.test(ll)
  // KINEO-OMNI-FORA-2026-10-12 — reancorado: o laço passa a ser sobre PAUSED_ON_OFFER_KEYS (pausados AINDA na oferta); motor fora
  // da oferta não é citado nem como pausado. A frase por motor e o "plano/crédito não destrava" seguem exigidos.
  const gerado = ll.includes('PAUSED_ON_OFFER_KEYS.map((key) => ENGINE_PAUSE[key])') && /temporarily paused for new films since \$\{pause\.since\}/.test(ll) && /does not remove this maintenance pause/.test(ll)
  checa('llms.txt: diz quem está pausado (gerado do interruptor único) e que plano/crédito não destrava', fixo || gerado)
}
const pc = rd('app/pricing/PricingClient.tsx')
// KINEO-AVATAR-FORA-2026-09-28 — re-ancorada: o resultado do Studio terminava em ', Avatar' fixo; agora ', Avatar' só
// entra com AVATAR_PUBLIC=true (Avatar fora do catálogo público desde 27/09). Omni continua fora da frase.
// KINEO-FILME-GRATIS-15S-2026-09-29 — reancorado com motivo: o Kineo 1 saiu do resultado do Studio (fora do catálogo
// público; trava (j) da E1 exige /pricing sem "Kineo 1"). O resto da trava (H3/Omni/flagship) segue igual.
checa('pricing: Studio não promete H3/Omni; linha do H3 fora do calculador; flagship = Kling 3', pc.includes("outcome: `Every available engine — Kling 3, Veo 3.1, Kling 2.5, MiniMax H3, Seedance 1.5${AVATAR_PUBLIC ? ', Avatar' : ''} — plus") && !pc.includes("name: 'MiniMax H3 films · lip-sync'") && pc.includes("{ ic: '🏆', name: 'Kling 3 films · native voice & lip sync', cost: costFlag }") && pc.includes('lip sync (Kling 3)</span>'))
const calc = rd('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx')
checa('calculadora: sem H3 e sem Omni', !/cinematic_h3/.test(calc) && !/cinematic_omni/.test(calc))
const ep = rd('app/ai-video-generator/[engine]/page.tsx')
checa('páginas de motor continuam no ar com aviso de manutenção e link para a alternativa', ep.includes("import { enginePaused } from '@/lib/engineLaunch'") && ep.includes('{enginePaused(e.param) && (') && ep.includes('<strong>Temporarily paused for maintenance.</strong>') && ep.includes('intent_campaign=engine_paused'))
checa('preço público, créditos dos planos e trial não mudaram (interruptores da restauração intactos)', /TRIAL_CREDIT_CAP\s*=\s*10/.test(rd('lib/reverseTrial.ts')) /* KINEO-TRIAL-10 (fundador 16/09) */ && /CARD_ENTRY_ONLY\s*=\s*false/.test(rd('lib/entryPolicy.ts')))


// A regra de 13/10 continua sendo provada acima, inclusive a oferta de sete motores.
// A oferta mudou em 79c489120 e b7c3087a6. Verificar separadamente o caminho que
// alguém encontra hoje, inclusive com os parâmetros de URL da oferta anterior.
console.log('== (e) Hoje, telas e rotas do código em análise ==')
const vigente = createOfflineLoader()
const atual = vigente('lib/engineLaunch.ts')
const { isPublicFilmEngine } = vigente('lib/create/publicFilmControls1112.ts')
const { motorDaUrl } = vigente('lib/growth/entradaSeedance15.ts')
const { retiredVideoModel, unavailableFilm } = vigente('lib/cinematic/newFilmPolicy.ts')
checa('hoje a lista pública só tem as duas opções reais e a pausa do Omni permanece fora da oferta',
  atual.VIDEO_ENGINE_COUNT_WORD === 'Two' && atual.VIDEO_ENGINE_COUNT_SENTENCE_START === 'Two' &&
  atual.VIDEO_ENGINE_LIST_COPY === 'Gemini Omni Flash 1.2 and Kling 4.0' &&
  atual.AVATAR_PUBLIC === false && atual.KINEO1_PUBLIC === false && atual.PAUSED_ENGINES_COPY === '' &&
  atual.PAUSED_ENGINE_KEYS.join(',') === 'omni' && atual.PAUSED_ON_OFFER_KEYS.length === 0 &&
  !atual.engineOffered('omni') && atual.qualityPaused('cinematic_omni') === atual.enginePaused('omni') &&
  atual.enginePaused('omni').since === '2026-09-15' && /paused for maintenance/.test(atual.enginePaused('omni').message) &&
  /Nothing was charged/.test(atual.enginePaused('omni').message) && atual.enginePaused('omni').alternative.key === 'hollywood' &&
  atual.enginePaused('omni').alternative.label === 'Kling 4.0' && !atual.enginePaused('hollywood'))
const ativos = ['seedance', 'hollywood']
const fora = ['omni','h3','h3max','s25','veo','kling','avatar','fast','',undefined,null]
checa('só Standard e Kling 4 passam pela regra real do seletor', ativos.every(k => isPublicFilmEngine(k) && !atual.enginePaused(k)) && fora.every(k => !isPublicFilmEngine(k)))
checa('links antigos de motores pausados ou sem oferta não os selecionam', [false,true].every(flag =>
  ['omni','h3','h3max','s25'].every(k => !isPublicFilmEngine(motorDaUrl(k,flag))) &&
  ['kling','veo'].every(k => motorDaUrl(k,flag) === 'seedance') &&
  ativos.every(k => motorDaUrl(k,flag) === k)))
const rota = hoje('app/api/generate-video-cinematic/route.ts')
const auth = rota.indexOf('if (body.dry_run === true && !isDryRunAccount(user.email)) {')
const ini = rota.indexOf('    if (retiredVideoModel(body.engine)')
const pausaIni = rota.indexOf('      const pausa = enginePaused(body.engine)')
const pausaFim = rota.indexOf('\n    }\n', pausaIni)
const custo = rota.indexOf('    let cost = creditCostForDuration(costQuality, true, duration)')
checa('ambos os gates reais vêm da política única entre autenticação e o primeiro custo, claim e débito',
  /import \{ S25_PUBLIC, enginePaused, [^}]*\} from '@\/lib\/engineLaunch'/.test(rota) &&
  rota.includes("import { retiredVideoModel, standardFilmSupported, unavailableFilm } from '@/lib/cinematic/newFilmPolicy'") &&
  0 < auth && auth < ini && ini < pausaIni && pausaIni < pausaFim && pausaFim < custo &&
  custo < rota.indexOf('    activeBirthClaim = {') && custo < rota.indexOf('    const upfrontDebit = await ensureCinematicDebit(cost)'))
const executarGates = (fonte) => {
  const x = fonte.indexOf('    if (retiredVideoModel(body.engine)')
  const y = fonte.indexOf('    const wantsH3 =', x)
  const a = fonte.indexOf('      const pausa = enginePaused(body.engine)')
  const b = fonte.indexOf('\n    }\n', a)
  if (!(x > 0 && y > x && a > y && b > a)) throw Error('não foi possível isolar os gates')
  const eventos = []
  const { decide } = roda('export function decide(body, user) {\nconst wantsVeo = body.engine === "veo", wantsSora = body.engine === "sora"\n' +
    fonte.slice(x,y) + fonte.slice(a,b) + '\nreturn null\n}', {
    retiredVideoModel, unavailableFilm, enginePaused: atual.enginePaused, isDryRunAccount: e => e === 'casa',
    NextResponse: { json: (body, opts) => ({ ...body, ...opts }) }, writeServerEvent: e => eventos.push(e),
    console: { log() {} },
  })
  for (const dry_run of [true, false]) for (const email of ['casa','externa']) {
    const pedir = engine => decide({ engine, dry_run }, { email, id: 'teste' })
    eventos.length = 0
    const omni = pedir('omni')
    if (email === 'casa') {
      if (omni !== null || eventos.length !== 0) return false
    } else if (omni?.status !== 423 || omni.reason !== 'engine_paused' || omni.charged !== false ||
        omni.refunded !== false || omni.retryable !== false || omni.error !== atual.enginePaused('omni').message ||
        omni.alternative?.key !== 'hollywood' || eventos.length !== 1 || eventos[0].name !== 'engine_paused_refused' ||
        eventos[0].metadata?.charged !== false) return false
    for (const key of ['h3', 'h3max', 's25', 'veo', 'sora']) {
      const resposta = pedir(key)
      if (resposta?.status !== 422 || resposta.reason !== 'film_engine_unavailable' || resposta.charged !== false || resposta.refunded !== false || resposta.retryable !== false) return false
    }
    if (!ativos.every(k => pedir(k) === null)) return false
  }
  return true
}
checa('pausa 423 só para externos, bloqueio 422 para todos e nenhum débito', executarGates(rota))
for (const [nome, de, para] of [
  ['pausa ignora o externo', 'if (pausa && !isDryRunAccount(user.email))', 'if (pausa && false)'],
  ['pausa cobra', 'alternative: pausa.alternative, retryable: false, charged: false', 'alternative: pausa.alternative, retryable: false, charged: true'],
  ['pausa barra a casa', 'if (pausa && !isDryRunAccount(user.email))', 'if (pausa)'],
]) {
  const mut = rota.replace(de, para)
  checa('mutante ' + nome, mut !== rota && !executarGates(mut))
}
const studio = hoje('app/(dashboard)/studio/StudioClient.tsx'), generate = hoje('app/(dashboard)/generate/GenerateClient.tsx')
const regrasStudio = (s) => {
  const cadastro = s.match(/const ENGINES: \{[\s\S]*?\}\[\] = \[([\s\S]+?)\n\]/)?.[1]
  const chaves = Array.from((cadastro ?? '').matchAll(/\{\s*key: '([^']+)'/g), m => m[1])
  const filtro = s.match(/\{ENGINES\.filter\(\(e\) => (isPublicFilmEngine\(e.key\) [^\n]+?)\)\.map\(\(e\) => \{ const pausa = e.paused \? enginePaused\(e.key\) : null;/)
  if (!filtro) return false
  const permite = roda('export function visivel(e, episodeHandoff, shortStandard) { return ' + filtro[1] + ' }', { isPublicFilmEngine }).visivel
  const visiveis = chaves.filter(key => permite({key}, false, null))
  return visiveis.join(',') === 'seedance,hollywood' && fora.every(key => !permite({key}, false, null)) &&
    s.includes("from '@/lib/create/publicFilmControls1112'") && s.includes('if (isPublicFilmEngine(e) && !ENGINES.find((x) => x.key === e)?.paused)') &&
    s.includes('if (limit.over || duration > MAX_NEW_FILM_SECONDS || !isPublicFilmEngine(engine)) return') &&
    s.includes('disabled={Boolean(pausa)} aria-disabled={Boolean(pausa)} title={pausa ? pausa.message : undefined}') &&
    s.includes('<UiLabel>Maintenance</UiLabel>') && s.includes('Temporarily paused for maintenance · use ${pausa.alternative.label} meanwhile')
}
checa('Studio filtra os cards com o predicado real, bloqueia deep link e submissão e preserva aviso e alternativa', regrasStudio(studio))
const studioMut = studio.replace('isPublicFilmEngine(e.key) && (!episodeHandoff', 'isPublicFilmEngine(e.key) || (!episodeHandoff')
checa('mutante Studio volta a exibir motores fora da oferta', studioMut !== studio && !regrasStudio(studioMut))
checa('Generate valida a URL na entrada e na retomada, bloqueia a submissão e desabilita o motor pausado',
  generate.includes("from '@/lib/create/publicFilmControls1112'") && generate.includes('if (isPublicFilmEngine(engine)) {') &&
  generate.includes("if (enginePaused(engine) && searchParams.get('maint') !== '1') return") &&
  generate.includes("isPublicFilmEngine(urlEnginePick)) && (!enginePaused(urlEnginePick) || searchParams?.get('maint') === '1')") &&
  generate.includes('if (isPublicFilmEngine(uEng)) {') && generate.includes("if (mode === 'cinematic_ai' && !isPublicFilmEngine(aiEngine)) {") &&
  generate.includes('const pausa = enginePaused(m.key)') && generate.includes('disabled={Boolean(pausa)}') && generate.includes('aria-disabled={Boolean(pausa)}') &&
  generate.includes("{m.label}{pausa ? ' · Maintenance' : ''}") && generate.includes('Temporarily paused · use ${pausa.alternative.label} meanwhile') &&
  generate.includes("setError(typeof data?.error === 'string' ? data.error : GENERIC_ERROR)") && !/\{\s*key:\s*['"](?:h3|h3max|omni|s25)['"]/.test(generate))
const anuncio = hoje('app/KineoLanding.tsx'), schema = hoje('components/StructuredData.tsx'), tabela = hoje('app/models-pricing/page.tsx')
const precos = hoje('app/pricing/PricingClient.tsx'), calculo = hoje('app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx'), pagina = hoje('app/ai-video-generator/[engine]/page.tsx')
const llms = hoje('app/llms.txt/route.ts')
checa('FAQ e schema usam a lista vigente e a pausa sem vender H3 ou o antigo Omni',
  anuncio.includes('<UiLabel>{VIDEO_ENGINE_LIST_COPY}</UiLabel><UiLabel>. </UiLabel><UiLabel>{PAUSED_ENGINES_COPY}</UiLabel>') &&
  !/\/studio\?engine=(omni|h3)/.test(anuncio) && !/MiniMax H3/.test(schema) && !/Omni Flash/.test(schema) &&
  (schema.match(/PAUSED_ENGINES_COPY/g) || []).length >= 2)
checa('tabela só enumera filmes públicos, Kling pago condicionado à abertura e nenhuma linha do pausado',
  tabela.includes('ROWS.map((r) => {') && tabela.includes('...(KLING4_PAID_LIVE ? [{') &&
  Array.from((tabela.match(/const ROWS: Row\[\] = \[([\s\S]+?)\n\]/)?.[1] ?? '').matchAll(/\bkey: '([^']+)'/g), m=>m[1]).join(',') === 'seedance,hollywood')
checa('pricing aponta para Standard e Kling 4 e calculadora não inclui H3 ou Omni', precos.includes('Standard and Kling 4.0') &&
  precos.includes("const costFlag = creditsPerReferenceVideo('cinematic_hollywood')") && precos.includes('name: klingPaidName, cost: costFlag') &&
  !/MiniMax H3|cinematic_h3|cinematic_omni/.test(precos + calculo))
checa('página de motor ainda identifica a pausa e seu destino alternativo',
  pagina.includes('const paused = enginePaused(e.param)') && pagina.includes('{enginePaused(e.param) && (') &&
  pagina.includes('<strong>Temporarily paused for maintenance.</strong>') && pagina.includes('intent_campaign=engine_paused'))
checa('llms mantém a regra gerada pelo interruptor', llms.includes('PAUSED_ON_OFFER_KEYS.map((key) => ENGINE_PAUSE[key])') &&
  /temporarily paused for new films since \$\{pause\.since\}/.test(llms) && /does not remove this maintenance pause/.test(llms))
checa('a pausa não bloqueia a recuperação de pedidos antigos',
  ['retry-hollywood-scene','cinematic-clip-status','compose','cron/finish-stranded-renders'].every(p => !hoje('app/api/' + p + '/route.ts').includes('enginePaused')))
checa('preços históricos, trial e acesso inicial preservados', ['h3','omni','s25'].every(k => hoje('lib/credits/engineCost.ts').includes("case 'cinematic_" + k + "'")) &&
  /TRIAL_CREDIT_CAP\s*=\s*10/.test(hoje('lib/reverseTrial.ts')) && /CARD_ENTRY_ONLY\s*=\s*false/.test(hoje('lib/entryPolicy.ts')))

console.log(`${ok} ok · ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗', f)
process.exit(falhas.length ? 1 : 0)
