#!/usr/bin/env node
// Guardião + mutantes anti-H3: KINEO-ASSINANTE-SEM-H3-0712 (ASSINANTE-SEM-H3-TERCEIRO-DEGRAU-0712 · Faixa 3)
// Prova offline ($0):
//   1. Chave ASSINANTE_SEM_H3_0712 em 'public' desde CEO 08/12 (prova 8/8 de imagem e áudio): assinante da porta paga
//      entra; 1º filme grátis e grátis repetido ficam fora; mutantes que voltam a chave para 'internal'/'off' morrem.
//   2. Porta paga (15 s) com fala > 15,5 s NÃO cai no H3:
//      · Ritmo 1,08x (15,6..16,5 s) salva o caso Pago 1 (~16 s) sem cortar 1 palavra.
//      · Encurtador com insiste:true + ritmo 1,15x (15,6..17,8 s) salva o caso Pago 2 (~17,5 s) no Gemini 15 s.
//      · Fala ainda > 15,5 s (18..30 s, verbatim ou encurtador esgotado) → 1º degrau Gemini Omni Multi-Bloco (2 blocos)
//        → 2º degrau Kling 4 (16..30 s) → 3º degrau SEM FILME + ESTORNO (NUNCA H3!).
//   3. Bloqueio duro anti-H3: com a chave ligada, NENHUM caminho do assinante de 15 a 30 s despacha submitAllScenes (H3) —
//      nem falha dupla <= 15,5 s, nem falha dupla 16..30 s, nem falha parcial Omni, nem 16:9 sem Gemini, nem teto Kling 4,
//      nem fala > 30 s, nem fala sem medida, nem 0 blocos no multi-bloco 17..30 s: todos caem em { ids: [], models: [] }
//      (estorno oficial via releaseBirthClaim + mensagem honesta + evento assinante_sem_h3_recusado_0712).
//   4. Nada de "made with MiniMax H3 Turbo"; compose/status e GenerateClient intocados.
//   5. Mutantes cirúrgicos (14/14, incluindo mutantes anti-H3, 100% mortos).
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import ts from 'typescript'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const req = createRequire(import.meta.url)

const ler = (p) => readFileSync(resolve(ROOT, p), 'utf8').replace(/\r\n/g, '\n')

// Como no CommonJS, uma instância por módulo. Cada contraprova começa com um mapa novo.
function carregarTs(relPath, overrides = {}, sourcePatch = null, modules = new Map()) {
  const full = resolve(ROOT, relPath)
  if (modules.has(full)) return modules.get(full).exports
  const baseRaw = readFileSync(full, 'utf8').replace(/\r\n/g, '\n')
  const raw = sourcePatch ? sourcePatch(baseRaw) : baseRaw
  const js = ts.transpileModule(raw, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
  const mod = { exports: {} }
  modules.set(full, mod)
  const customRequire = (spec) => {
    if (Object.prototype.hasOwnProperty.call(overrides, spec)) return overrides[spec]
    if (spec.startsWith('@/')) {
      const target = spec.slice(2) + (spec.endsWith('.ts') ? '' : '.ts')
      return carregarTs(target, overrides, null, modules)
    }
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const targetAbs = resolve(dirname(full), spec + (spec.endsWith('.ts') ? '' : '.ts'))
      return carregarTs(targetAbs, overrides, null, modules)
    }
    return req(spec)
  }
  new Function('module', 'exports', 'require', js)(mod, mod.exports, customRequire)
  return mod.exports
}

const MOD_PATH = 'lib/cinematic/assinanteSemH3_0712.ts'
const M = carregarTs(MOD_PATH)
const DESPACHO = carregarTs('lib/cinematic/omniMultiBlocoDespacho0612.ts')
const ROTA = ler('app/api/generate-video-cinematic/route.ts')

let ok = 0
let falhas = 0
function checa(nome, cond, detalhe = '') {
  if (cond) {
    ok++
    console.log(`  OK   ${nome}`)
  } else {
    falhas++
    console.error(`  FAIL ${nome}${detalhe ? ' — ' + detalhe : ''}`)
  }
}

console.log('=== Guardião KINEO-ASSINANTE-SEM-H3-0712 (3º degrau SEM H3) ===')

// 1. Chave virada para 'public' (CEO 08/12, prova 8/8 de imagem e áudio): todo assinante na porta paga; grátis fora
const planoPagoPadrao = M.planoFalaLongaAssinante0712({ casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' })
const ensaioCasaPadrao = M.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'casa', verbatim: true, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 52, palavrasPorSegundo: 2.5, falaMedidaSegundos: 17.184 })
checa(
  '1. Chave ASSINANTE_SEM_H3_0712 está em "public" (assinante da porta paga ligado; 1º filme grátis e grátis repetido fora; H3 proibido)',
  M.ASSINANTE_SEM_H3_0712 === 'public' &&
    M.assinanteSemH3Ligado0712({ casaExata: true, porta: 'casa' }) === true &&
    M.assinanteSemH3Ligado0712({ casaExata: false, porta: 'pago' }) === true &&
    M.assinanteSemH3Ligado0712({ casaExata: false, porta: null }) === false &&
    M.assinanteSemH3Ligado0712({ casaExata: false, porta: 'gratis_repetido' }) === false &&
    M.decidirRitmoAssinante15s0712({ casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 }, fase: 'antes_do_encaixe' }).tentar === true &&
    M.insistirNoEncaixeAssinante0712({ casaExata: false, porta: 'pago', verbatim: false }) === true &&
    planoPagoPadrao.ativo === true &&
    planoPagoPadrao.ordemMotores.join(',') === 'gemini_omni_flash,kling4,sem_filme_estorno' &&
    !planoPagoPadrao.ordemMotores.some((m) => String(m).includes('h3')) &&
    M.decidirBloqueioH3Assinante0712({ casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === true &&
    // conta free: 1º filme grátis (porta null, sem plano) e grátis repetido nunca entram no caminho nem no bloqueio
    M.decidirBloqueioH3Assinante0712({ casaExata: false, porta: null, paganteAtivo: false, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false &&
    M.decidirBloqueioH3Assinante0712({ casaExata: false, porta: 'gratis_repetido', paganteAtivo: false, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false &&
    M.decidirBloqueioH3Assinante0712({ casaExata: false, porta: null, paganteAtivo: false, duracao: 25, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false &&
    M.planoFalaLongaAssinante0712({ casaExata: false, porta: 'gratis_repetido', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' }).ativo === false &&
    // ensaio da casa com a chave padrão: decisão real = public, plano de fala longa ATIVO e h3_permitido:false
    ensaioCasaPadrao?.chave === 'public' &&
    ensaioCasaPadrao?.ativa_neste_pedido === true &&
    ensaioCasaPadrao?.decisao_neste_pedido?.plano_se_ainda_acima_15_5s?.ativo === true &&
    ensaioCasaPadrao?.decisao_neste_pedido?.h3_permitido === false &&
    ensaioCasaPadrao?.simulacao_em_public?.h3_permitido === false,
)

// 2. Matriz de ativação por porta e modo
checa(
  '2. Matriz assinanteSemH3Ligado0712 (internal=só casa; public=pago+casa; grátis e gratis_repetido nunca entram)',
  M.assinanteSemH3Ligado0712({ modo: 'internal', casaExata: true, porta: 'casa' }) === true &&
    M.assinanteSemH3Ligado0712({ modo: 'internal', casaExata: true, porta: 'pago' }) === true &&
    M.assinanteSemH3Ligado0712({ modo: 'internal', casaExata: false, porta: 'pago' }) === false &&
    M.assinanteSemH3Ligado0712({ modo: 'public', casaExata: false, porta: 'pago' }) === true &&
    M.assinanteSemH3Ligado0712({ modo: 'public', casaExata: false, porta: null }) === false &&
    M.assinanteSemH3Ligado0712({ modo: 'public', casaExata: false, porta: 'gratis_repetido' }) === false,
)

// 3. Ritmo 1,08x (antes do encurtador, 15,6..16,5 s) e 1,15x (pós-encurtador, 15,6..17,8 s)
const r1 = M.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 }, fase: 'antes_do_encaixe' })
const r2 = M.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 17.5 }, fase: 'antes_do_encaixe' })
const r3 = M.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 17.5 }, fase: 'pos_encaixe' })
const r4 = M.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 19.0 }, fase: 'pos_encaixe' })
const r5 = M.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 16.0 }, scriptSpeedAtual: 1.05, fase: 'antes_do_encaixe' })
checa(
  '3. decidirRitmoAssinante15s0712: 16,0 s→1,08x antes; 17,5 s→encurta antes e 1,15x depois; 19,0 s→false; speed>1→false',
  r1.tentar === true && r1.novoSpeed === 1.08 &&
    r2.tentar === false &&
    r3.tentar === true && r3.novoSpeed === 1.15 &&
    r4.tentar === false &&
    r5.tentar === false,
)

// 4. Insistência no encurtador: só não-verbatim na porta paga
checa(
  '4. insistirNoEncaixeAssinante0712: true para pago não-verbatim; false para verbatim e grátis',
  M.insistirNoEncaixeAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', verbatim: false }) === true &&
    M.insistirNoEncaixeAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', verbatim: true }) === false &&
    M.insistirNoEncaixeAssinante0712({ modo: 'public', casaExata: false, porta: null, verbatim: false }) === false,
)

// 5. Plano de fala longa (16..30 s): Gemini Omni Multi-Bloco → Kling 4 → SEM FILME + ESTORNO (ZERO H3!)
const p916 = M.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' })
const p169 = M.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '16:9', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' })
const p35 = M.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 35.0 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' })
const pEstrela = M.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: true, modoVoz: 'narrador' })
const pVozPers = M.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'personagens' })
checa(
  '5. planoFalaLongaAssinante0712: 9:16 = Gemini→Kling4→sem_filme_estorno; 16:9 = Gemini→sem_filme_estorno; ZERO h3_max_turbo',
  p916.ativo === true && p916.segundosNecessarios === 19 && p916.tentarOmniMultiBloco === true && p916.tentarKling4Reserva === true &&
    JSON.stringify(p916.ordemMotores) === '["gemini_omni_flash","kling4","sem_filme_estorno"]' &&
    !p916.ordemMotores.includes('h3_max_turbo') &&
    p169.ativo === true && p169.tentarOmniMultiBloco === true && p169.tentarKling4Reserva === false &&
    JSON.stringify(p169.ordemMotores) === '["gemini_omni_flash","sem_filme_estorno"]' &&
    p35.ativo === false && p35.motivo === 'acima_teto_30s' &&
    pEstrela.ativo === false &&
    pVozPers.ativo === true && pVozPers.tentarOmniMultiBloco === false && pVozPers.tentarKling4Reserva === true,
)

// 6. Trava dura anti-H3 (3º degrau): NENHUM caminho do assinante de 15 a 30 s cai no H3 com a chave ligada
const cenariosSemH3 = [
  ['15 s <= 15,5 s, Gemini e Kling 4 falharam', { modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true, kling4Tentado: true, falaSegundos: 14.8 }, 'gemini_e_kling4_falharam'],
  ['15 s com fala 18,4 s, Gemini Multi-Bloco e Kling 4 falharam', { modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true, kling4Tentado: true, falaSegundos: 18.4 }, 'gemini_e_kling4_falharam'],
  ['15 s com falha parcial Omni (1/2 blocos)', { modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, falhaParcialOmni: true, geminiTentado: true, falaSegundos: 20.0 }, 'falha_parcial_omni'],
  ['15 s teto diário Kling 4 estourado', { modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, tetoKling4Estourou: true, geminiTentado: true, falaSegundos: 15.0 }, 'teto_kling4_0212'],
  ['15 s fala > 30 s', { modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, falaSegundos: 34.0 }, 'fala_acima_30s'],
  ['15 s fala sem medida (TTS falhou)', { modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, motivoAnterior: 'narration_unmeasured_kling4' }, 'fala_sem_medida'],
  ['20 s pagante multi-bloco com 0 blocos aceitos', { modo: 'public', casaExata: false, porta: null, paganteAtivo: true, duracao: 20, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true }, 'omni_multibloco_zero_aceitos'],
  ['30 s pagante multi-bloco com 0 blocos aceitos', { modo: 'public', casaExata: false, porta: null, paganteAtivo: true, duracao: 30, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true }, 'omni_multibloco_zero_aceitos'],
  ['15 s casa em modo internal', { modo: 'internal', casaExata: true, porta: 'casa', paganteAtivo: false, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true, kling4Tentado: true, falaSegundos: 19.0 }, 'gemini_e_kling4_falharam'],
]
const todosBloqueados = cenariosSemH3.every(([, inp, espMotivo]) => {
  const r = M.decidirBloqueioH3Assinante0712(inp)
  return r.bloquearH3 === true && r.acao === 'sem_filme_estorno' && r.motivo === espMotivo && r.evento.caiu_no_h3 === false
})
const foraDoEscopoNaoBloqueia =
  M.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: null, paganteAtivo: false, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false && // 1º filme grátis fora
  M.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: true, temOmniMultiBlocoAceito: false }).bloquearH3 === false && // Gemini/Kling aceito
  M.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: true }).bloquearH3 === false && // Omni multi-bloco aceito
  M.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: null, paganteAtivo: true, duracao: 35, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false && // 35 s é Onda 2
  M.decidirBloqueioH3Assinante0712({ modo: 'internal', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false // internal não pega cliente
checa(
  '6. Trava dura anti-H3 (decidirBloqueioH3Assinante0712): 9/9 cenários de falha 15..30 s bloqueiam H3 (caiu_no_h3=false); grátis/aceitos/35s/internal-cliente intactos',
  todosBloqueados && foraDoEscopoNaoBloqueia,
)

// 7. Execução REAL do trecho medirFalaDoKling4Trial extraído de route.ts
const iMed = ROTA.indexOf('    const medirFalaDoKling4Trial = async (')
const jMed = ROTA.indexOf('\n    let kling4Posts = 0', iMed)
const jsMed = ts.transpileModule(ROTA.slice(iMed, jMed), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText

async function rodarMedirReal({ porta0212, verbatim, segundosBase, encaixeRetorna, modoTeste }) {
  const chamadas = []
  const ritmoFatia16s0612 = { speed: null }
  const scenes = [{ voiceover: 'Mike stands outside a luxury mall.' }, { voiceover: 'Valet hands keys to Lamborghini.' }, { voiceover: 'Mike drives off calmly.' }]
  const parsedScript = { narration: scenes.map((s) => s.voiceover).join(' '), speed: undefined }
  const kling4Timing = { voiceovers: scenes.map((s) => s.voiceover) }
  const medirFalaK4Crua = async (a) => {
    const spd = typeof a.scriptSpeed === 'number' ? a.scriptSpeed : 1
    const s = Math.round((segundosBase / spd) * 100) / 100
    chamadas.push({ tipo: 'medir', speed: spd, s })
    return { seconds: s, maxSeconds: 15.5, cabe: s <= 15.5, reason: s <= 15.5 ? 'fits' : 'narration_over_kling4_15s' }
  }
  const encaixarFalaNoKling4 = async (opts) => {
    chamadas.push({ tipo: 'encaixar', insiste: Boolean(opts.insiste) })
    return encaixeRetorna
  }
  const deps = {
    velocidadeFixada1911: false,
    medirFalaK4Crua,
    falaCurtaSemEscala: (f) => f,
    parsedScript,
    tentarRitmoFatia16s0612: () => ({ tentar: false }),
    casaExata0212: false,
    ritmoFatia16s0612,
    decidirRitmoAssinante15s0712: (x) => M.decidirRitmoAssinante15s0712({ ...x, modo: modoTeste }),
    insistirNoEncaixeAssinante0712: (x) => M.insistirNoEncaixeAssinante0712({ ...x, modo: modoTeste }),
    porta0212,
    verbatim,
    encaixarFalaNoKling4,
    kling4Timing,
    reguaDoFechoLigada: () => false,
    K4_REGUA_DO_FECHO_1911: 'off',
    isDryRunAccount: () => false,
    writeServerEvent: async () => true,
    ENCAIXE_FALHOU_EVENTO: 'kling4_encaixe_falhou',
    user: { id: '9123117e', email: 'cliente@example.com' },
    generationId: 'gen-9123117e',
    kling4Encaixe: { r: null },
    scenes,
    console: { log: () => {}, warn: () => {} },
  }
  const names = Object.keys(deps)
  const fn = new Function(...names, jsMed + '\nreturn medirFalaDoKling4Trial')(...names.map((k) => deps[k]))
  const fala = await fn({ voiceoverScript: parsedScript.narration, language: 'en' })
  return { fala, chamadas, speedFinal: ritmoFatia16s0612.speed }
}

const simPago1 = await rodarMedirReal({ porta0212: 'pago', verbatim: false, segundosBase: 16.0, encaixeRetorna: null, modoTeste: 'public' })
const simPago2 = await rodarMedirReal({ porta0212: 'pago', verbatim: false, segundosBase: 17.5, encaixeRetorna: null, modoTeste: 'public' })
const simPagoVerb19 = await rodarMedirReal({ porta0212: 'pago', verbatim: true, segundosBase: 19.0, encaixeRetorna: null, modoTeste: 'public' })
const simPagoOff = await rodarMedirReal({ porta0212: 'pago', verbatim: false, segundosBase: 16.0, encaixeRetorna: null, modoTeste: 'off' })
checa(
  '7. Execução real de medirFalaDoKling4Trial (route.ts): Pago 1 (16s)→1,08x; Pago 2 (17,5s)→insiste:true+1,15x; Verbatim 19s→sem reescrita; OFF→legado',
  simPago1.fala.cabe === true && simPago1.speedFinal === 1.08 && !simPago1.chamadas.some((c) => c.tipo === 'encaixar') &&
    simPago2.fala.cabe === true && simPago2.speedFinal === 1.15 && simPago2.chamadas.some((c) => c.tipo === 'encaixar' && c.insiste === true) &&
    simPagoVerb19.fala.cabe === false && !simPagoVerb19.chamadas.some((c) => c.tipo === 'encaixar') &&
    simPagoOff.fala.cabe === false && simPagoOff.speedFinal === null,
)

// 8. Execução REAL da linha `const submittedScenes = ...` extraída de route.ts — prova que submitAllScenes (H3) NUNCA é chamado com bloqueioH3=true
const iSub = ROTA.indexOf('    const submittedScenes = kling4Trial?.job')
const jSub = ROTA.indexOf('\n    if (desfechoMultiBloco0612.desfechoEvento !== null)', iSub)
const jsSub = ts.transpileModule(ROTA.slice(iSub, jSub), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText

async function rodarDespachoReal({ kling4Trial, despachoMultiBloco0612, desfechoMultiBloco0612, bloqueioH3Assinante0712 }) {
  let chamouH3 = 0
  const submitAllScenes = async () => { chamouH3++; return { ids: ['h3-1', 'h3-2', 'h3-3'], models: ['minimax/h3-max-turbo/image-to-video'] } }
  const fn = new Function(
    'kling4Trial', 'despachoMultiBloco0612', 'desfechoMultiBloco0612', 'bloqueioH3Assinante0712', 'submitAllScenes', 'usedModel', 'ehStandardMultiBloco0612',
    `return (async () => { const tempos2912 = { aceito() {} }; ${jsSub}\nreturn submittedScenes; })()`,
  )
  const res = await fn(kling4Trial, despachoMultiBloco0612, desfechoMultiBloco0612, bloqueioH3Assinante0712, submitAllScenes, 'minimax/h3-max-turbo/image-to-video', true)
  return { res, chamouH3 }
}

const dBloq15 = await rodarDespachoReal({
  kling4Trial: null,
  despachoMultiBloco0612: null,
  desfechoMultiBloco0612: { acao: 'seguir_hoje' },
  bloqueioH3Assinante0712: M.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true, kling4Tentado: true, falaSegundos: 19.0 }),
})
const dBloq25 = await rodarDespachoReal({
  kling4Trial: null,
  despachoMultiBloco0612: { ok: false, idsAceitos: [], blocosFalhos: [1, 2] },
  desfechoMultiBloco0612: { acao: 'fallback_h3' },
  bloqueioH3Assinante0712: M.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: null, paganteAtivo: true, duracao: 25, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true }),
})
const dOff = await rodarDespachoReal({
  kling4Trial: null,
  despachoMultiBloco0612: null,
  desfechoMultiBloco0612: { acao: 'seguir_hoje' },
  bloqueioH3Assinante0712: M.decidirBloqueioH3Assinante0712({ modo: 'off', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }),
})
checa(
  '8. Execução real de submittedScenes (route.ts): chave ON → 0 chamadas a submitAllScenes (H3) em 15 s e 25 s ({ ids: [], models: [] } → estorno); chave antiga OFF → bloqueio global',
  dBloq15.chamouH3 === 0 && dBloq15.res.ids.length === 0 && dBloq15.res.models.length === 0 &&
    dBloq25.chamouH3 === 0 && dBloq25.res.ids.length === 0 && dBloq25.res.models.length === 0 &&
    dOff.chamouH3 === 0 && dOff.res.ids.length === 0,
)

// 9. Execução offline ($0) do despacho Gemini Omni Multi-Bloco para 18,2 s + dry_run ($0)
const enviosOmni = []
const despacho19s = await DESPACHO.despacharOmniMultiBloco0612({
  modo: 'public',
  casaExata: false,
  ehStandard: true,
  estrelaAtiva: false,
  segundosAlvo: p916.segundosNecessarios,
  aspecto: '9:16',
  cenas: [
    { prompt: 'Photoreal film. Mike stands outside a luxury mall in a worn gray hoodie.', voiceover: 'Mike stands outside a luxury mall in his worn gray hoodie.', seconds: 6 },
    { prompt: 'Photoreal film. A valet hands Mike keys to a sleek black Lamborghini.', voiceover: 'Two stylish women walk by sneering. A valet hands Mike keys to a Lamborghini.', seconds: 7 },
    { prompt: 'Photoreal film. Mike calmly drives away in the black Lamborghini.', voiceover: 'Mike calmly drives away reminding everyone respect is not about wealth.', seconds: 6 },
  ],
  narracaoCompleta: 'Mike stands outside a luxury mall in his worn gray hoodie. Two stylish women walk by sneering. A valet hands Mike keys to a Lamborghini. Mike calmly drives away reminding everyone respect is not about wealth.',
  estiloVisual: 'Photoreal film.',
  referencias: [{ url: 'https://cdn.example.com/mike-sheet.png', tipo: 'humano', descricao: 'Mike' }],
  submit: async (entrada, model) => {
    enviosOmni.push({ model, duration: entrada.duration, aspect_ratio: entrada.aspect_ratio })
    return { requestId: `omni-req-${enviosOmni.length}`, model, submittedAt: '2026-12-07T21:45:00Z' }
  },
})
const dry16 = M.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'pago', verbatim: false, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 40, palavrasPorSegundo: 2.5 })
const dry18 = M.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'pago', verbatim: false, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 45, palavrasPorSegundo: 2.5 })
const dry20Verb = M.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'pago', verbatim: true, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 50, palavrasPorSegundo: 2.5 })
checa(
  '9. Ensaio offline ($0) 18,2 s→[10, 9] Gemini Omni (0 H3) + dry_run ($0) com terceiro_degrau=sem_filme_estorno e h3_permitido=false',
  despacho19s !== null && despacho19s.ok === true && JSON.stringify(despacho19s.clipSeconds) === '[10,9]' &&
    despacho19s.models.every((m) => m.startsWith('google/gemini-omni-flash/')) &&
    dry16?.simulacao_em_public.estrategia === 'ritmo_1_08x_gemini_15s' &&
    dry16?.simulacao_em_public.h3_permitido === false &&
    dry18?.simulacao_em_public.terceiro_degrau === 'sem_filme_estorno' &&
    dry20Verb?.simulacao_em_public.estrategia === 'omni_multibloco_depois_kling4_sem_h3' &&
    dry20Verb?.simulacao_em_public.h3_permitido === false,
)

// 10. Ligações reais em route.ts + âncoras antigas preservadas + zero selo "made with MiniMax H3 Turbo"
checa(
  '10. Ligações reais em route.ts + âncoras antigas preservadas + zero "made with MiniMax H3 Turbo"',
  ROTA.includes('decidirRitmoAssinante15s0712') &&
    ROTA.includes('insistirNoEncaixeAssinante0712') &&
    ROTA.includes('planoFalaLongaAssinante0712') &&
    ROTA.includes('decidirBloqueioH3Assinante0712') &&
    ROTA.includes('ASSINANTE_SEM_H3_0712_EVENTO') &&
    ROTA.includes('bloqueioH3Assinante0712.bloquearH3') &&
    ROTA.includes('if (porta0212 && verbatim) return fala') &&
    ROTA.includes('if (porta0212 && !kling4Trial?.job) kling4Trial = null') &&
    ROTA.includes('const submittedScenes = kling4Trial?.job') &&
    ROTA.split('return submitKling4TrialVideo(kling4PorSecao({').length === 2 &&
    !ler(MOD_PATH).includes('made with MiniMax H3 Turbo') &&
    !ROTA.includes('made with MiniMax H3 Turbo'),
)

// 11. ASSINANTE-SEM-H3-PLANO-NAO-VALE-NA-PORTA-DA-CASA-0812 (item 1): na porta 'casa' em 'internal',
//     o degrau de filme mais longo liga igual à porta 'pago' em 'public' (cliente externo segue intocado).
const dryCasa52Medida = M.relatoEnsaioAssinanteSemH3_0712({
  casaExata: true,
  duration: 15,
  porta: 'casa',
  verbatim: true,
  aspecto: '9:16',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrador',
  palavrasFala: 52,
  palavrasPorSegundo: 2.5,
  falaMedidaSegundos: 17.184,
})
const dryPago52Medida = M.relatoEnsaioAssinanteSemH3_0712({
  modo: 'public',
  casaExata: true,
  duration: 15,
  porta: 'pago',
  verbatim: true,
  aspecto: '9:16',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrador',
  palavrasFala: 52,
  palavrasPorSegundo: 2.5,
  falaMedidaSegundos: 17.184,
})
const dryClienteExterno = M.relatoEnsaioAssinanteSemH3_0712({
  casaExata: false,
  duration: 15,
  porta: 'pago',
  verbatim: true,
  aspecto: '9:16',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrador',
  palavrasFala: 52,
  palavrasPorSegundo: 2.5,
  falaMedidaSegundos: 17.184,
})
checa(
  '11. Porta casa em internal liga plano de fala longa igual à porta pago em public (52 pal / 17,18 s -> 18 s Omni->Kling4->estorno); cliente intocado',
  dryCasa52Medida !== null &&
    dryCasa52Medida.ativa_neste_pedido === true &&
    dryCasa52Medida.porta === 'casa' &&
    dryCasa52Medida.fonte_fala === 'medida' &&
    dryCasa52Medida.fala_estimada_s === 20.8 &&
    dryCasa52Medida.fala_medida_s === 17.18 &&
    dryCasa52Medida.fala_usada_s === 17.18 &&
    dryCasa52Medida.decisao_neste_pedido.estrategia === 'omni_multibloco_depois_kling4_sem_h3' &&
    dryCasa52Medida.decisao_neste_pedido.plano_se_ainda_acima_15_5s.ativo === true &&
    dryCasa52Medida.decisao_neste_pedido.plano_se_ainda_acima_15_5s.segundosNecessarios === 18 &&
    dryCasa52Medida.simulacao_em_public.estrategia === 'omni_multibloco_depois_kling4_sem_h3' &&
    dryCasa52Medida.simulacao_em_public.plano_se_ainda_acima_15_5s.ativo === true &&
    dryCasa52Medida.simulacao_em_public.plano_se_ainda_acima_15_5s.segundosNecessarios === 18 &&
    JSON.stringify(dryCasa52Medida.decisao_neste_pedido) === JSON.stringify(dryPago52Medida.decisao_neste_pedido) &&
    dryClienteExterno === null,
)

// 12. ASSINANTE-SEM-H3-PLANO-NAO-VALE-NA-PORTA-DA-CASA-0812 (item 2): fala MEDIDA prevalece sobre estimativa no ensaio + ligação em route.ts
const dryCasa43Medida = M.relatoEnsaioAssinanteSemH3_0712({
  casaExata: true,
  duration: 15,
  porta: 'casa',
  verbatim: true,
  aspecto: '9:16',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrador',
  palavrasFala: 43,
  palavrasPorSegundo: 2.5,
  falaMedidaSegundos: 13.9,
})
const dryCasa43SemMedida = M.relatoEnsaioAssinanteSemH3_0712({
  casaExata: true,
  duration: 15,
  porta: 'casa',
  verbatim: true,
  aspecto: '9:16',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrador',
  palavrasFala: 43,
  palavrasPorSegundo: 2.5,
})
checa(
  '12. Fala medida no ensaio bate com o render real (43 pal / 13,9 s -> cabe_direto_gemini_15s; sem medida -> estimada 17,2 s) e route.ts liga falaMedidaEnsaio0712',
  dryCasa43Medida !== null &&
    dryCasa43Medida.fonte_fala === 'medida' &&
    dryCasa43Medida.fala_estimada_s === 17.2 &&
    dryCasa43Medida.fala_medida_s === 13.9 &&
    dryCasa43Medida.passou_de_15_5s === false &&
    dryCasa43Medida.decisao_neste_pedido.estrategia === 'cabe_direto_gemini_15s' &&
    dryCasa43Medida.simulacao_em_public.estrategia === 'cabe_direto_gemini_15s' &&
    dryCasa43SemMedida !== null &&
    dryCasa43SemMedida.fonte_fala === 'estimada' &&
    dryCasa43SemMedida.fala_medida_s === null &&
    dryCasa43SemMedida.fala_usada_s === 17.2 &&
    dryCasa43SemMedida.decisao_neste_pedido.estrategia === 'omni_multibloco_depois_kling4_sem_h3' &&
    ROTA.includes('const falaMedidaEnsaio0712: number | null =') &&
    ROTA.includes('falaMedidaSegundos: falaMedidaEnsaio0712') &&
    ROTA.includes('assinanteSemH3Ligado0712({ casaExata: casaExata0212, porta: porta0212 })'),
)

// ═══ 11. Mutantes cirúrgicos (14/14, incluindo 4 mutantes anti-H3, 100% têm de morrer) ══════════════════════════════════════
console.log('=== Mutantes cirúrgicos (incl. anti-H3) ===')
const mutantes = [
  {
    nome: 'M1 [PUBLIC 08/12]: chave volta para "internal" (assinante externo cairia de novo no H3)',
    patch: (s) => s.replace("ASSINANTE_SEM_H3_0712: ModoAssinanteSemH3_0712 = 'public'", "ASSINANTE_SEM_H3_0712: ModoAssinanteSemH3_0712 = 'internal'"),
    checar: (X) => X.ASSINANTE_SEM_H3_0712 === 'public' &&
      X.decidirBloqueioH3Assinante0712({ casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === true,
  },
  {
    nome: 'M1b [PUBLIC 08/12]: chave volta para "off"',
    patch: (s) => s.replace("ASSINANTE_SEM_H3_0712: ModoAssinanteSemH3_0712 = 'public'", "ASSINANTE_SEM_H3_0712: ModoAssinanteSemH3_0712 = 'off'"),
    checar: (X) => X.ASSINANTE_SEM_H3_0712 === 'public' &&
      X.assinanteSemH3Ligado0712({ casaExata: false, porta: 'pago' }) === true,
  },
  {
    nome: 'M1c [PUBLIC 08/12]: "public" vaza para a conta free (grátis repetido entra no caminho)',
    patch: (s) => s.replace("return args.porta === 'pago' || (args.casaExata === true && args.porta === 'casa')", "return args.porta === 'pago' || args.porta === 'gratis_repetido' || (args.casaExata === true && args.porta === 'casa')"),
    checar: (X) => X.assinanteSemH3Ligado0712({ casaExata: false, porta: 'gratis_repetido' }) === false,
  },
  {
    nome: 'M1d [PUBLIC 08/12]: bloqueio 16..30 s pega conta sem plano pago',
    patch: (s) => s.replace("(modo === 'public' && (args.paganteAtivo === true || args.casaExata === true))", "(modo === 'public')"),
    checar: (X) => X.decidirBloqueioH3Assinante0712({ casaExata: false, porta: null, paganteAtivo: false, duracao: 25, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false }).bloquearH3 === false,
  },
  {
    nome: 'M1e [PUBLIC 08/12 · ANTI-H3]: ensaio passa a dizer h3_permitido:true',
    patch: (s) => s.replace('      h3_permitido: false,\n      evento_recusa', '      h3_permitido: true,\n      evento_recusa'),
    checar: (X) => X.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'casa', verbatim: true, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 52, palavrasPorSegundo: 2.5, falaMedidaSegundos: 17.184 })?.decisao_neste_pedido?.h3_permitido === false,
  },
  {
    nome: 'M2: modo "off" vaza para porta paga',
    patch: (s) => s.replace("if (modo === 'off') return false", "if (modo === 'off') return args.porta === 'pago'"),
    checar: (X) => X.assinanteSemH3Ligado0712({ modo: 'off', casaExata: false, porta: 'pago' }) === false,
  },
  {
    nome: 'M3: modo "public" vaza para 1º filme grátis (porta=null)',
    patch: (s) => s.replace("return args.porta === 'pago' || (args.casaExata === true && args.porta === 'casa')", "return true"),
    checar: (X) => X.assinanteSemH3Ligado0712({ modo: 'public', casaExata: false, porta: null }) === false,
  },
  {
    nome: 'M4: modo "internal" vaza para cliente externo',
    patch: (s) => s.replace("if (modo === 'internal') return args.casaExata === true && (args.porta === 'casa' || args.porta === 'pago')", "if (modo === 'internal') return args.porta === 'pago'"),
    checar: (X) => X.assinanteSemH3Ligado0712({ modo: 'internal', casaExata: false, porta: 'pago' }) === false,
  },
  {
    nome: 'M5: decidirRitmoAssinante15s0712 aceita fala 19 s no 1,15x',
    patch: (s) => s.replace("if (s > ASSINANTE_15S_RITMO_FORTE_TETO_S) return { tentar: false }", "if (s > 25) return { tentar: false }"),
    checar: (X) => X.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 19.0 }, fase: 'pos_encaixe' }).tentar === false,
  },
  {
    nome: 'M6: decidirRitmoAssinante15s0712 aceita fala 17,5 s antes do encurtador',
    patch: (s) => s.replace("if (s > ASSINANTE_15S_RITMO_SUAVE_TETO_S) return { tentar: false }", "if (s > 18) return { tentar: false }"),
    checar: (X) => X.decidirRitmoAssinante15s0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 17.5 }, fase: 'antes_do_encaixe' }).tentar === false,
  },
  {
    nome: 'M7: insistirNoEncaixeAssinante0712 ativa para verbatim:true',
    patch: (s) => s.replace("if (args.verbatim) return false", "if (false && args.verbatim) return false"),
    checar: (X) => X.insistirNoEncaixeAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', verbatim: true }) === false,
  },
  {
    nome: 'M8: planoFalaLongaAssinante0712 manda 16:9 para Kling 4 9:16',
    patch: (s) => s.replace("const tentarKling4Reserva = args.aspecto === '9:16'", "const tentarKling4Reserva = true"),
    checar: (X) => X.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '16:9', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' }).tentarKling4Reserva === false,
  },
  {
    nome: 'M9: planoFalaLongaAssinante0712 ignora teto de 30 s',
    patch: (s) => s.replace("if (s > ASSINANTE_15S_MULTIBLOCO_TETO_S)", "if (s > 90)"),
    checar: (X) => X.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 35.0 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' }).ativo === false,
  },
  {
    nome: 'M10 [ANTI-H3]: 3º degrau volta a colocar h3_max_turbo em ordemMotores',
    patch: (s) => s.replace("ordemMotores.push('sem_filme_estorno')", "ordemMotores.push('h3_max_turbo' as never)"),
    checar: (X) => X.planoFalaLongaAssinante0712({ modo: 'public', casaExata: false, porta: 'pago', fala: { cabe: false, reason: 'narration_over_kling4_15s', seconds: 18.2 }, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador' }).ordemMotores.at(-1) === 'sem_filme_estorno',
  },
  {
    nome: 'M11 [ANTI-H3]: decidirBloqueioH3Assinante0712 libera H3 na falha dupla 15 s',
    patch: (s) => s.replace("return {\n    bloquearH3: true,", "return {\n    bloquearH3: false as never,"),
    checar: (X) => X.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true, kling4Tentado: true, falaSegundos: 18.4 }).bloquearH3 === true,
  },
  {
    nome: 'M12 [ANTI-H3]: decidirBloqueioH3Assinante0712 deixa vazar H3 no pagante 17..30 s (0 blocos Omni)',
    patch: (s) => s.replace("const ehPagante16a30s =\n    args.duracao > 15 &&", "const ehPagante16a30s =\n    false && args.duracao > 15 &&"),
    checar: (X) => X.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: null, paganteAtivo: true, duracao: 24, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, geminiTentado: true }).bloquearH3 === true,
  },
  {
    nome: 'M13 [ANTI-H3]: decidirBloqueioH3Assinante0712 deixa vazar H3 quando fala > 30 s ou sem medida',
    patch: (s) => s.replace("if (!ehPortaPaga15s && !ehPagante16a30s) return { bloquearH3: false }", "if ((!ehPortaPaga15s && !ehPagante16a30s) || (args.falaSegundos ?? 0) > 30) return { bloquearH3: false }"),
    checar: (X) => X.decidirBloqueioH3Assinante0712({ modo: 'public', casaExata: false, porta: 'pago', paganteAtivo: true, duracao: 15, ehStandard: true, estrelaAtiva: false, temJobKling4OuGemini: false, temOmniMultiBlocoAceito: false, falaSegundos: 34.0 }).bloquearH3 === true,
  },
  {
    nome: 'M14 [ANTI-H3]: route.ts remove a guarda global e chama submitAllScenes (H3)',
    tipo: 'route',
    checar: async () => {
      const rotaMutada = ROTA.replace(
        ": ehStandardMultiBloco0612 || usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)\n          ? { ids: [], models: [] }",
        ": false\n          ? { ids: [], models: [] }",
      )
      if (rotaMutada === ROTA) return true
      const iS = rotaMutada.indexOf('    const submittedScenes = kling4Trial?.job')
      const jS = rotaMutada.indexOf('\n    if (desfechoMultiBloco0612.desfechoEvento !== null)', iS)
      const jsMut = ts.transpileModule(rotaMutada.slice(iS, jS), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
      let chamouH3 = 0
      const submitAllScenes = async () => { chamouH3++; return { ids: ['h3-1'], models: ['minimax/h3-max-turbo/image-to-video'] } }
      const fn = new Function('kling4Trial', 'despachoMultiBloco0612', 'desfechoMultiBloco0612', 'bloqueioH3Assinante0712', 'submitAllScenes', 'usedModel', `return (async () => { const tempos2912 = { aceito() {} }; ${jsMut}\nreturn submittedScenes; })()`)
      await fn(null, null, { acao: 'seguir_hoje' }, { bloquearH3: true }, submitAllScenes, 'minimax/h3-max-turbo/image-to-video')
      return chamouH3 === 0
    },
  },
  {
    nome: 'M15 [ITEM 1 PORTA CASA]: relatoEnsaioAssinanteSemH3_0712 passa casaExata=false na simulação da porta casa',
    patch: (s) => s.replace("const simulacaoPublic = simularCom('public', args.casaExata, portaSim)", "const simulacaoPublic = simularCom('public', false, portaSim)"),
    checar: (X) => {
      const r = X.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'casa', verbatim: true, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 52, palavrasPorSegundo: 2.5, falaMedidaSegundos: 17.184 })
      return r?.simulacao_em_public?.plano_se_ainda_acima_15_5s?.ativo === true
    },
  },
  {
    nome: 'M16 [ITEM 2 FALA MEDIDA]: relatoEnsaioAssinanteSemH3_0712 ignora falaMedidaSegundos e usa só estimativa',
    patch: (s) => s.replace('const falaUsadaS = medidaS ?? estimadaS', 'const falaUsadaS = estimadaS'),
    checar: (X) => {
      const r = X.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'casa', verbatim: true, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 43, palavrasPorSegundo: 2.5, falaMedidaSegundos: 13.9 })
      return r?.decisao_neste_pedido?.estrategia === 'cabe_direto_gemini_15s' && r?.passou_de_15_5s === false
    },
  },
  {
    nome: 'M17 [ITEM 1+2 VERBATIM]: relatoEnsaioAssinanteSemH3_0712 aplica 1,15x pos_encaixe em verbatim 17,18 s (diverge de route.ts:9022)',
    patch: (s) => s.replace('const ritmoDepois = args.verbatim\n      ? { tentar: false as const }\n      :', 'const ritmoDepois = false && args.verbatim\n      ? { tentar: false as const }\n      :'),
    checar: (X) => {
      const r = X.relatoEnsaioAssinanteSemH3_0712({ casaExata: true, duration: 15, porta: 'casa', verbatim: true, aspecto: '9:16', ehStandard: true, estrelaAtiva: false, modoVoz: 'narrador', palavrasFala: 52, palavrasPorSegundo: 2.5, falaMedidaSegundos: 17.184 })
      return r?.decisao_neste_pedido?.estrategia === 'omni_multibloco_depois_kling4_sem_h3'
    },
  },
  {
    nome: 'M18 [ITEM 2 ROTA]: route.ts deixa de passar falaMedidaSegundos ao relatoEnsaioAssinanteSemH3_0712',
    tipo: 'route',
    checar: async () => {
      const rotaMut = ROTA.replace('        falaMedidaSegundos: falaMedidaEnsaio0712,', '')
      return rotaMut.includes('falaMedidaSegundos: falaMedidaEnsaio0712')
    },
  },
]

let mutantesMortos = 0
for (const m of mutantes) {
  let sobreviveu
  if (m.tipo === 'route') {
    sobreviveu = Boolean(await m.checar())
  } else {
    const X = carregarTs(MOD_PATH, {}, m.patch)
    sobreviveu = Boolean(m.checar(X))
  }
  if (!sobreviveu) {
    mutantesMortos++
    console.log(`  MORTO ${m.nome}`)
  } else {
    falhas++
    console.error(`  VIVO! ${m.nome}`)
  }
}

console.log('\n=== Prévia dry_run ($0) ===')
console.log(JSON.stringify({ caso_16s_pago1: dry16, caso_18s_pago2: dry18, caso_20s_verbatim: dry20Verb, despacho_19s_omni_blocos: despacho19s.clipSeconds, despacho_19s_omni_modelos: despacho19s.models }, null, 2))
console.log(`\nRESUMO: ${ok} ok · ${falhas} falha(s) · ${mutantesMortos}/${mutantes.length} mutantes mortos`)
process.exit(falhas === 0 && mutantesMortos === mutantes.length ? 0 : 1)
