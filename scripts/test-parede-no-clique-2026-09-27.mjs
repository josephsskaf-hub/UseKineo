// KINEO-PAREDE-NO-CLIQUE + KINEO-PAREDE-TRIAL-KINEO1 — 2026-09-27 (sprint MRR). Guardião por leitura de fonte
// (readFileSync: o alias @/ não roda aqui). Prova: (1) o auto-analyze do /studio/create decide pela guarda de saldo
// ANTES de chamar o roteiro, espera a confirmação do saldo e preserva o pedido durante a espera; (2) no modal, trial ativo com
// saldo que paga um Kineo 1 e nenhum filme vê a saída "Make it now with Kineo 1"; (3) a saída grátis de sempre não muda.
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n')
let ok = 0; const falhas = []
const checa = (nome, cond) => { if (cond) { ok += 1; return } falhas.push(nome); console.error('  ✗ ' + nome) }
const G = rd('app/(dashboard)/generate/GenerateClient.tsx')

// (1) guarda antes do roteiro
const i0 = G.indexOf("const auto = searchParams?.get('autoanalyze') === '1'")
// Reancorado 15/10 (KINEO-STUDIO-FANTASMA-1510 — Tab: 1 cr, filme a 9, roteiro escrito mesmo assim): as deps ganharam creditsLoading
// e a guarda virou `if (credits !== null && outOfCredits())` (o saldo nulo agora sai ANTES, sem seguir). Mesma guarda, mesma ordem.
const i1 = G.indexOf('}, [searchParams, activeRenderRestoreResolved, credits, autoWaitTick, creditsLoading, phase])', i0) // Reancorado 10/12 (MODAL-ANTES-DO-FILME-1012): as deps ganharam phase; mesma guarda, mesma ordem.
const eff = i0 > 0 && i1 > i0 ? G.slice(i0, i1) : ''
// Reancorado 30/10 (KINEO-PLANO-ANTES-DE-GASTAR-3010, vai do fundador): o filme do Studio passa pelo plano antes do crédito; a guarda continua antes.
const CHAMADA_AUTO = "handleAnalyze(sp, mode === 'cinematic_ai' ? { fromTopic: true, structureFirst: true } : { fromTopic: true, skipPreview: true })"
checa('auto-analyze: a guarda outOfCredits roda antes de handleAnalyze', eff.indexOf('if (credits !== null && outOfCredits()) {') > 0 && eff.indexOf('if (credits !== null && outOfCredits()) {') < eff.indexOf(CHAMADA_AUTO))
checa('auto-analyze: parede abre o modal e NÃO chama o roteiro', /outOfCredits\(\)\) \{[\s\S]*?openOutOfCreditsModal\(\)\n\s+return\n\s+\}/.test(eff))
// Reancorado 15/10 (KINEO-STUDIO-FANTASMA-1510, pedido do fundador): "espera 1,5 s e segue sem a guarda" ERA o defeito. Agora o saldo
// ainda não lido ESPERA a leitura (sem relógio: o efeito roda de novo quando credits/creditsLoading mudam) e a leitura que falhou
// NÃO segue — pede "Try again". O resto do contrato (nunca abre parede nem roteiro sem decidir pelo saldo) ficou mais apertado.
checa('auto-analyze: saldo ainda não lido → espera a leitura (sem o teto de 1,5 s) e decide quando ela chega', eff.includes("if (passoAuto === 'checando_saldo') { setAutoanalyzeSaldo('checando_saldo'); return }") && !eff.includes('setTimeout(() => setAutoWaitTick((t) => t + 1), 1500)') && G.includes('}, [searchParams, activeRenderRestoreResolved, credits, autoWaitTick, creditsLoading, phase])'))
checa('auto-analyze: leitura do saldo falhou → NÃO segue às cegas (pede para tentar de novo)', /if \(passoAuto === 'saldo_falhou'\) \{[\s\S]*?return\n\s+\} \/\/ KINEO-STUDIO-FANTASMA-1510/.test(eff) && eff.indexOf("if (passoAuto === 'saldo_falhou') {") < eff.indexOf(CHAMADA_AUTO))
// Execute o efeito real. O aviso de diálogo encerra o pedido. Esperas, descida e consentimento não o encerram.
const load = createOfflineLoader()
const { decidirAutoanalyze } = load('lib/growth/studioFantasma')
const { decidirDescidaFilmeGratis } = load('lib/growth/descidaFilmeGratis')
function acoes(fonte) {
  const codigo = ts.transpile('function executar() {\n' + fonte + '\n}\nexecutar()', { target: ts.ScriptTarget.ES2022 })
  return (op = {}) => {
    const atos = [], key = 'An original story', searchParams = new URLSearchParams('autoanalyze=1&studio=1')
    if (op.literal) searchParams.set('script_mode', 'verbatim')
    const ctx = {
      sp:key, searchParams, porta:'pedido', voltaDoPagamento:false, autoAnalyzeKeyRef:{current:null}, document:{},
      sessionStorage:{ getItem:()=>null }, autoanalyzeSessionKey:()=>key, jaConsumidoNaAba:()=>false, decidirAutoanalyze,
      credits:10, creditsLoading:false, setAutoanalyzeSaldo:v=>{ if (v) atos.push(v) }, autoanalyzeSaldoFalhouLoggedRef:{},
      mode:'cinematic_ai', aiEngine:'seedance', duration:35, scriptMode:'ai', language:'en', voiceMode:'characters',
      trackEvent(){}, outOfCredits:()=>true, freeFilmDownshiftRef:{}, filmeDeOrigemDoLink:()=>null, decidirDescidaFilmeGratis,
      contaPagaNaTela:()=>false, hasPaid:false, isStarter:false, isCreator:false, isStudio:false, planTier:'free',
      activationAccountStatus:'free', trialActive:false, SEEDANCE_SHORT_SECONDS:15, seedance15Ok:true,
      custoSeedance:s=>s===15?10:21, DESCIDA_FILME_GRATIS_EVENT:'', DESCIDA_FILME_GRATIS_VERSION:'',
      setFreeFilmFrom(){}, setDuration:s=>atos.push(s), setAutoWaitTick(){},
      pararDialogoIncompativel:()=>{ atos.push('aviso'); return true },
      consumirAutoanalyze:k=>atos.push(k===key?'consumido':'chave errada'),
      pedidoParadoRef:{}, paredePerguntaRef:{current:{chave:key,respondida:!op.espera,conta:'teste'}},
      currentUserIdRef:{current:'teste'}, filmeEmCursoSeguraParede:()=>!!op.ativo, SEGUNDA_IDEIA_2812:'off',
      serverActiveRenderRef:{}, setAindaNoForno:()=>atos.push('em curso'), openOutOfCreditsModal:()=>atos.push('planos'),
      roteiroCabeNoFilmeCurto:()=>!op.literal, shortChoiceSeen:{}, setShortChoice:()=>atos.push('consentimento'),
      handleAnalyze:()=>atos.push('roteiro'), ...op,
    }
    new Function(...Object.keys(ctx), codigo)(...Object.values(ctx))
    return atos
  }
}
const rodar = acoes(eff)
function confere(atos, esperado) {
  return JSON.stringify(atos) === JSON.stringify(esperado)
}
const narrador = { voiceMode:'narrator' }
const espera = { ...narrador, espera:true }
const saldo = { credits:null, creditsLoading:true }
function marcaDireta(fonte) {
  const arquivo = ts.createSourceFile('auto.ts', fonte, ts.ScriptTarget.Latest)
  function escreveu(no) {
    if (ts.isBinaryExpression(no) && no.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        no.left.getText(arquivo) === 'autoAnalyzeKeyRef.current') return true
    return ts.forEachChild(no, escreveu)
  }
  return Boolean(escreveu(arquivo))
}
checa('a chave só é marcada por consumirAutoanalyze', !marcaDireta(eff))
checa('detecta marca direta na espera', marcaDireta(eff.replace("if (passoAuto === 'checando_saldo') {", "$& autoAnalyzeKeyRef.current = key;")))
for (const [nome, op, esperado] of [
  ['saldo pendente',saldo,['checando_saldo']],
  ['leitura de saldo falhou',{credits:null},['saldo_falhou']],
  ['descida grátis',{trialActive:true},[15]],
  ['filme em consulta',espera,['checando_saldo']],
  ['consentimento para encurtar',{...narrador,outOfCredits:()=>false,duration:15,literal:true},['consentimento']],
  ['aviso de diálogo',{},['aviso','consumido']],
  ['parede',narrador,['consumido','planos']],
  ['filme em curso',{...narrador,ativo:true},['consumido','em curso']],
  ['análise',{outOfCredits:()=>false,duration:15},['consumido','roteiro']],
]) {
  const atos = rodar(op)
  checa(nome + ' esperava ' + JSON.stringify(esperado) + ', recebeu ' + JSON.stringify(atos), confere(atos, esperado))
}
for (const [alvo, op, esperado] of [
  ["if (passoAuto === 'checando_saldo') {",saldo,['checando_saldo']],
  ['if (!pergunta.respondida) {',espera,['checando_saldo']],
  ['freeFilmDownshiftRef.current = true',{trialActive:true},[15]],
]) {
  const mutante = eff.replace(alvo, alvo + (alvo.endsWith('{') ? ' ' : '; ') + 'consumirAutoanalyze(key);')
  checa('consumo prematuro detectado em ' + alvo, !confere(acoes(mutante)(op),esperado))
}
checa('auto-analyze: evento wall_before_script com saldo, motor e duração', /trackEvent\('wall_before_script', \{ surface: 'studio_create_autoanalyze', credits, mode, engine: aiEngine, duration \}\)/.test(eff))
checa('outOfCredits não foi redigitada (fast continua livre da guarda)', G.includes("    if (mode === 'fast') return false\n    if (credits === null) return false"))

// (2) saída Kineo 1 no modal para trial ativo
checa('sem atalhos do modal', !/<UpgradeModal|trialKineo1=|trial-kineo1-offer|onFirstFilmFree=/.test(G))
checa('modal: a saída grátis de sempre ficou como estava', G.includes("  const firstFilmFreeAvailable =\n    freeFilmAvailable &&\n    filmsDelivered === 0 &&\n    !isStarter && !isCreator && !isStudio &&\n    !hasPaid &&\n    trialActive !== true"))
checa('modal: o custo mostrado é a variável, nunca um número', !/Kineo 1 · [0-9]+ credits/.test(G))
checa('sem porta de cartão antiga', !/<CardEntryDoor/.test(G))

console.log(`test-parede-no-clique-2026-09-27: ${ok} ok, ${falhas.length} falha(s)`)
if (falhas.length) process.exit(1)
