// KINEO-VERSAO-B-FUNIL-VOLTA-2026-09-08 — guardião: a ideia sobrevive ao Stripe e o filme dispara na volta.
//
// ⚠ REANCORADO EM 09/09 (sprint ChatGPT r4). Este guardião foi escrito em 08/09
// como um retrato BYTE A BYTE da primeira implementação, e por isso passou a
// AFIRMAR TRÊS DEFEITOS que a r4 achou lendo o caminho pago linha a linha:
//
//   · dizia "grava ideia + MOTOR + duração" ancorando em
//     `{ prompt: clean, quality, duration, at }` — mas `quality` NÃO é o motor.
//     Quem escolhe o motor é `mode` + `aiEngine`, e nenhum dos dois era gravado.
//     Na volta do Stripe o `mode` renascia em 'fast': quem comprou um motor
//     cinematográfico recebia um Kineo 1, sem aviso e sem erro na tela.
//   · exigia `QUALITY_OPTIONS.some(...)` como validação do quality restaurado —
//     lista LEGADA de 3 entradas que não contém os dois valores vivos
//     ('fast' e 'cinematic_ai'), então o quality era recusado em 100% dos casos.
//   · exigia `credits <= 0` como régua do disparo, enquanto o gerador exige
//     `credits >= selectedCost`. Duas réguas: com os 80 créditos do $1 e um
//     motor de 150, o autostart afirmaria ter começado, apagaria o rascunho, e
//     entregaria um modal de "sem créditos" a quem acabou de pagar.
//
// As INTENÇÕES originais estão todas preservadas abaixo, uma a uma, e três
// delas ficaram MAIS ESTRITAS (motor de verdade, cardápio vivo, régua única).
// Nada foi afrouxado. O que mudou foi o alvo das âncoras: a verdade do rascunho
// mora agora em lib/growth/cardEntryResumeDraft.ts.
import { semFilmeGratisComeca0211 } from './test-support/desfaz-filme-gratis-comeca-0211.mjs' // KINEO-FILME-GRATIS-COMECA-0211 — [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: a camada mais nova (GenerateClient: o clique do filme grátis começa o filme) sai primeiro, pelo recibo exato
import { semK4NarracaoCabe0111 } from './test-support/desfaz-k4-narracao-cabe-0111.mjs' // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "vai 16"] — a camada mais nova (GenerateClient: selo honesto do filme grátis) sai antes da do sem-início-automático
import { SEM_INICIO_AUTOMATICO_0211, semSemInicioAutomatico0211 } from './test-support/desfaz-sem-inicio-automatico-0211.mjs' // KINEO-SEM-INICIO-AUTOMATICO-0211 — [TRAVA 8.2 — aval permanente do fundador (proteção do cliente) 02/11]: a camada mais nova (02/11: o resume não dispara mais sozinho) sai primeiro, pelo recibo exato
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import ts from 'typescript'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { semMuroPrimeiroFilme0311 } from './test-support/desfaz-muro-primeiro-filme-0311.mjs' // KINEO-MURO-PRIMEIRO-FILME-0311 — [TRAVA 8.2 — "vai" do fundador 03/11]: a camada mais nova (o 1º filme nunca recusa) sai primeiro, pelo recibo exato

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => semSemInicioAutomatico0211(semK4NarracaoCabe0111(semFilmeGratisComeca0211(semMuroPrimeiroFilme0311(readFileSync(join(RAIZ, p), 'utf8'), p).replace(/\r\n/g, '\n'), p), p), p)
let ok = 0
const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }

const generate = 'app/(dashboard)/generate/GenerateClient.tsx'
const gc = rd(generate)
// A decisão de 02/11 retirou o disparo automático. A prova original continua
// no arquivo exato que o recibo substituiu. A de hoje exige a confirmação.
const receipt = SEM_INICIO_AUTOMATICO_0211
const before = execFileSync('git', ['show', receipt.base + ':' + generate], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).replace(/\r\n/g, '\n')
if (createHash('sha256').update(before).digest('hex') !== receipt.scope[generate].beforeSha256) throw Error('Generate anterior a 02/11 difere do recibo')
const sp = rd('app/checkout/success/page.tsx')
const mod = rd('lib/growth/cardEntryResumeDraft.ts')

console.log('== o rascunho ==')
checa('chave única do rascunho, com dono único', /export const CARD_ENTRY_DRAFT_KEY = 'kineo_studio_draft_v1'/.test(mod))
checa('nenhuma tela redigita a chave', !/'kineo_studio_draft_v1'/.test(gc) && !/'kineo_studio_draft_v1'/.test(sp))
checa('rascunho vive em sessionStorage (morre com a aba), nunca localStorage', /sessionStorage\.setItem\(\s*CARD_ENTRY_DRAFT_KEY/.test(gc) && !/localStorage\.setItem\(\s*CARD_ENTRY_DRAFT_KEY/.test(gc))
checa('grava ideia + MOTOR DE VERDADE (mode + aiEngine) + duração + hora', /serializeCardEntryDraft\(\{ \.\.\.filmDraftFields\(\), prompt: clean, quality, duration, mode, engine: aiEngine, voiceMode, scriptMode, previewStyle: resumedStyle\(clean\), at: Date\.now\(\) \}\)/.test(gc))
checa('regrava a cada mudança das escolhas', /\}, \[prompt, quality, duration, mode, aiEngine, voiceMode, scriptMode, restoredPreview, filmLook, publicLookEntry, aspectRequested, language\]\)/.test(gc))
checa('TTL de 45 minutos', /export const CARD_ENTRY_DRAFT_TTL_MS = 45 \* 60 \* 1000/.test(mod))

console.log('== a volta ==')
checa('só restaura com ?resume=card_entry', /searchParams\?\.get\('resume'\) !== 'card_entry'\) return/.test(gc))
checa('restaura ideia + quality + duração', /setPrompt\(draft\.prompt\)/.test(gc) && /setQuality\(draft\.quality\)/.test(gc) && /if \(draft\.duration\) setDuration\(capNewFilmDuration\(draft\.duration as Duration\)\)/.test(gc))
checa('restaura TAMBÉM o motor — o defeito que a r4 fechou', /setMode\(draft\.mode\)/.test(gc) && /setAiEngine\(draft\.engine\)/.test(gc))
checa('quality restaurada só se está no cardápio VIVO (não na lista legada)', /const DRAFT_QUALITIES: readonly DraftQuality\[\] = \['fast', 'basic', 'basic_ai', 'pro', 'cinematic_ai'\]/.test(mod))
checa('motor e modo restaurados só se existem no cardápio', /const DRAFT_MODES: readonly DraftMode\[\]/.test(mod) && /const DRAFT_ENGINES: readonly DraftEngine\[\]/.test(mod))
checa('duração restaurada só se é uma das seis atuais', /const DRAFT_DURATIONS: readonly number\[\] = \[15, 30, 35, 45, 60, 90\]/.test(mod))
checa('campo ausente/inválido vira null e NÃO vira um chute', /if \(draft\.mode\) setMode/.test(gc) && /if \(draft\.engine\) setAiEngine/.test(gc))
checa('arma o disparo só com rascunho fresco', /resumeArmedRef\.current = draft\.fresh/.test(gc))

console.log('== o disparo automático antes de 02/11 ==')
checa('dispara só com saldo já lido', /if \(credits === null\) return/.test(before))
checa('régua ÚNICA: pergunta ao mesmo caixa que o botão (outOfCredits)', /if \(outOfCredits\(\)\) \{/.test(before) && !/if \(credits === null \|\| credits <= 0\) return/.test(before))
checa('bloqueado por saldo, o rascunho FICA e o evento não mente', /card_entry_resume_blocked/.test(before))
checa('dispara UMA vez (ref)', /if \(!resumeArmedRef\.current \|\| resumeFiredRef\.current\) return/.test(before) && /resumeFiredRef\.current = true/.test(before))
checa('não dispara por cima de um render em curso', /if \(!prompt\.trim\(\) \|\| isProcessingPhase\(phase\)\) return/.test(before))
checa('apaga o rascunho ao disparar', /sessionStorage\.removeItem\(CARD_ENTRY_DRAFT_KEY\)/.test(before))
checa('passa pela guarda de crédito da casa (handleGenerateGuarded)', /handleGenerateGuarded\(\)\n\s*\/\/ eslint-disable-next-line react-hooks\/exhaustive-deps\n\s*\}, \[credits, prompt, quality, duration, phase, mode, aiEngine\]\)/.test(before))
checa('dois eventos: restaurado e disparado', /card_entry_resume_restored/.test(before) && /card_entry_resume_autostart/.test(before))
checa('os eventos dizem COM QUE MOTOR — senão não há denominador', /engine_restored/.test(before) && /card_entry_resume_autostart', \{ quality, duration, credits, mode, engine: aiEngine \}/.test(before))

console.log('== após a decisão de 02/11, grava hoje e só gera com clique ==')
const real = readFileSync(join(RAIZ, generate), 'utf8').replace(/\r\n/g, '\n').replace(/^\s*\/\/.*$/gm, '')
const volta = real.slice(real.indexOf("if (searchParams?.get('resume') !== 'card_entry') return"), real.indexOf('function confirmarPedidoRestaurado()'))
const confirmar = real.slice(real.indexOf('function confirmarPedidoRestaurado()'), real.indexOf('\n  }', real.indexOf('function confirmarPedidoRestaurado()')))
const consumo = real.slice(real.indexOf('if (!resumeAguardandoClique) return'), real.indexOf('}, [phase, resumeAguardandoClique, sinalDaFalha])'))
checa('hoje: restaura pedido e motor e aguarda confirmação do pedido fresco', /setResumeAguardandoClique\(draft\.fresh\)/.test(volta) && /card_entry_resume_restored'[\s\S]*?mode: draft\.mode,[\s\S]*?engine: draft\.engine,[\s\S]*?awaits_click: draft\.fresh/.test(volta))
checa('hoje: nunca dispara na volta ou declara falso início', !/handleGenerate|confirmarPedidoRestaurado\(|removeItem\(/.test(volta) && !/card_entry_resume_autostart/.test(real))
checa('hoje: só confere o saldo após leitura e avisa uma vez se insuficiente', /if \(credits === null\) return[\s\S]+if \(outOfCredits\(\)\) \{[\s\S]+if \(!resumeBlockedReportedRef\.current\) \{[\s\S]+resumeBlockedReportedRef\.current = true[\s\S]+card_entry_resume_blocked/.test(volta))
checa('hoje: apenas o botão chama a confirmação', /onClick=\{\(\) => confirmarPedidoRestaurado\(\)\}/.test(real) && (real.match(/\bconfirmarPedidoRestaurado\(/g) ?? []).length === 2)
checa('hoje: render em curso ou guarda de saldo impede novo início', /if \(isProcessingPhase\(phase\) \|\| !prompt.trim\(\)\) return/.test(confirmar) && /if \(qualityFailureRef.current \|\| wallV1PackSyncing \|\| outOfCredits\(\)\) \{[\s\S]*?handleGenerateGuarded\(\)[^\n]*\n\s*return\s*\}[\s\S]*?resumeCliqueRef.current = clique[\s\S]*?void handleGenerate\(\)/.test(confirmar) && !/removeItem\(/.test(confirmar))
checa('hoje: só consome ao sair de idle e informa o motor confirmado', /if \(!isProcessingPhase\(phase\) && !despachoAceito\(phase\)\) return[\s\S]*?const viaCartao = resumeCliqueRef.current !== null[\s\S]*?resumeCliqueRef.current = null[\s\S]*?setResumeAguardandoClique\(false\)[\s\S]*?sessionStorage\.removeItem\(CARD_ENTRY_DRAFT_KEY\)[\s\S]*?if \(viaCartao\) void trackEvent\(CARD_ENTRY_RESUME_CONFIRMED_EVENT, \{ quality, duration, credits, mode, engine: aiEngine,/.test(consumo))

// Emulate the balance effect, click and receipt separately. Use only the
// actual page fragments above. No React render, storage or network access.
const startBalance = volta.indexOf('if (!resumeArmedRef.current || !resumeAguardandoClique) return')
const endBalance = volta.indexOf('}, [credits, prompt, quality, duration, phase, mode, aiEngine, resumeAguardandoClique])', startBalance)
assert.ok(startBalance >= 0 && endBalance > startBalance && confirmar.length > 100 && consumo.length > 100)
const balance = volta.slice(startBalance, endBalance)
function exercise({ amount = 100, phase = 'idle', press = false, syncing = false,
                    blockedQuality = false, onBalance = balance, onClick = confirmar, onReceipt = consumo, receiptPhase = null } = {}) {
  const state = { attempted: 0, guarded: 0, removed: 0, checked: 0, failures: 0, confirmed: [], waiting: true }
  const ref = current => ({ current })
  const page = {
    prompt: 'A river reached the sea.', phase, quality: 'cinematic_ai', duration: 35,
    credits: amount, mode: 'cinematic_ai', aiEngine: 'seedance', selectedCost: 35,
    qualityFailureRef: ref(blockedQuality), wallV1PackSyncing: syncing,
    resumeAguardandoClique: true, resumeArmedRef: ref(true), resumeBlockedReportedRef: ref(false),
    resumeCliqueRef: ref(null), resumeConsumoPorCliqueRef: ref(null), resumeAceitoRef: ref(false),
    resumeConsumidoRef: ref(null), resumeSaiuDoIdleRef: ref(false), generationAttemptRef: ref('offline'),
    SEM_INICIO_AUTOMATICO_VERSION: 'offline', CARD_ENTRY_DRAFT_KEY: 'fixture', CARD_ENTRY_RESUME_CONFIRMED_EVENT: 'confirmed',
    isProcessingPhase: value => value === 'rendering', despachoAceito: value => value === 'done',
    outOfCredits() { state.checked++; return amount !== null && amount < 35 },
    trackEvent(name, meta) {
      if (name === 'card_entry_resume_blocked') state.failures++
      if (name === 'confirmed') state.confirmed.push(meta.engine)
    },
    sessionStorage: { removeItem(key) { if (key === 'fixture') state.removed++ } },
    setResumeAguardandoClique(flag) { state.waiting = flag },
    handleGenerateGuarded() { state.guarded++ },
    handleGenerate() { state.attempted++; return { finally() {} } },
  }
  const run = body => {
    const js = ts.transpileModule('function run() {\n' + body + '\n}\nrun()', {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
    }).outputText
    vm.runInNewContext(js, { ...page }, { timeout: 1000 })
  }
  run(onBalance)
  run(onBalance)
  if (press) run(onClick + '\n}\nconfirmarPedidoRestaurado()')
  if (receiptPhase) { page.phase = receiptPhase; run(onReceipt) }
  return state
}
const idle = exercise()
const noBalance = exercise({ amount: null })
const short = exercise({ amount: 34 })
const shortClick = exercise({ amount: 34, press: true })
const paid = exercise({ amount: 35, press: true, receiptPhase: 'rendering' })
const stay = exercise({ amount: 35, press: true, receiptPhase: 'idle' })
checa('saldo pendente nem consulta o caixa', noBalance.checked === 0 && noBalance.attempted === 0 && !noBalance.removed)
checa('saldo suficiente ainda espera o clique', idle.checked === 2 && !idle.attempted && !idle.guarded && !idle.removed)
checa('duas leituras sem saldo só avisam uma vez, clique bloqueado não apaga', short.failures === 1 && !short.attempted && shortClick.guarded === 1 && !shortClick.attempted && !shortClick.removed)
checa('qualidade bloqueada, sincronização e render em curso impedem disparo', [{blockedQuality: true}, {syncing: true}, {phase: 'rendering'}].every(opts => exercise({ ...opts, press: true }).attempted === 0))
checa('o clique no limite exato só consome e confirma ao iniciar', paid.attempted === 1 && paid.removed === 1 && !paid.waiting && paid.confirmed.join(',') === 'seedance' && !stay.removed && stay.waiting && !stay.confirmed.length)
function mutant(fragment, from, to) {
  assert.equal(fragment.split(from).length, 2, 'âncora única: ' + from)
  return fragment.replace(from, to)
}
checa('mutante: disparar ao ler saldo seria observado', exercise({ onBalance: mutant(balance, 'if (outOfCredits()) {', 'handleGenerate(); if (outOfCredits()) {') }).attempted === 2)
checa('mutante: remover a guarda de clique gera indevidamente', exercise({ amount: 34, press: true, onClick: mutant(confirmar, 'wallV1PackSyncing || outOfCredits()', 'wallV1PackSyncing') }).attempted === 1)
checa('mutante: consumir ainda em idle perde o rascunho', exercise({ press: true, receiptPhase: 'idle', onReceipt: mutant(consumo, 'if (!isProcessingPhase(phase) && !despachoAceito(phase)) return', '') }).removed === 1)

console.log('== o /checkout/success ==')
checa('destino vira /studio/create?resume=card_entry quando há rascunho', /destination = '\/studio\/create\?resume=card_entry'/.test(sp))
checa('só quando o destino padrão era /studio (self-serve)', /if \(destination === '\/studio'\) \{/.test(sp))
checa('lê a MESMA chave, importada do dono', /sessionStorage\.getItem\(CARD_ENTRY_DRAFT_KEY\)/.test(sp) && /from '@\/lib\/growth\/cardEntryResumeDraft'/.test(sp))
checa('Autopilot não é desviado', /readyCheckoutSuccessDestination\(flow, accountPlan\)/.test(sp))

console.log(`\n  verificacoes: ${ok + falhas.length} · falhas: ${falhas.length}`)
if (falhas.length) { for (const f of falhas) console.log('  ✗ ' + f); process.exit(1) }
console.log('OK — a ideia e o motor sobrevivem à volta e aguardam confirmação')
