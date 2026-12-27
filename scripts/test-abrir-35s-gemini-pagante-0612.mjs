// Guardião offline + mutantes · KINEO-OMNI-PAGANTE-35S-0612 [ABRIR-35S-GEMINI-PAGANTE-0612 · CEO 06/12 13:22]
// Prova:
//   1. Chave OMNI_MULTIBLOCO_PAGANTE_35S_0612 nasce 'off' (origin/main byte a byte) e OMNI_MULTIBLOCO_0612 segue 'internal'.
//   2. As 5 travas obrigatórias (pagante ativo no servidor, 17..35 s, 9:16, Standard sem Estrela, narrador).
//   3. Grátis, *_trial (sem plano pago), 16 s, 36 s, 60 s, 90 s, 16:9, Kling/Veo/Sora, Estrela, Characters talk: TODOS bloqueados.
//   4. Casa exata continua via OMNI_MULTIBLOCO_0612 = 'internal' sem regressão (inclusive 60 s e 16:9, 0 H3).
//   5. Despacho completo nos 4 desfechos:
//      · 3/3 aceitos → usar_omni, selo 'Gemini Omni Flash 1.2', evento com conta (8), duração, blocos, custo previsto, caiu_no_h3:false;
//      · 0 aceitos (pagante_35s) → fallback_h3 na abertura de 06/12. Hoje, estorno sem H3.
//      · 2/3 aceitos + 1 falha após 1× retry sem ref no próprio Gemini → estornar_sem_h3 (crédito de volta + erro claro);
//      · 0 aceitos (casa_internal) → estornar_sem_h3 (preserva SEM-H3-TOTAL-0612).
//   6. Amarração estática em route.ts (lê isPayingPlan(planVal) no servidor, nunca do cliente; preço intacto; dry_run preview).
//   7. Mutantes independentes para as regras antiga e atual.
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

// A abertura de 06/12 precede a retirada do H3 dos assinantes e o bloqueio
// de MiniMax (b7c3087a6). Conservar as contraprovas da antiga reserva, sem
// ativá-la no código atual ou assumir que o formato do evento ficou igual.
const abertura = 'ff2807b27c2faa433f7976c25ac7ceba1b099747'
const pagamento = 'lib/cinematic/omniPagante35s0612.ts'
const rota = 'app/api/generate-video-cinematic/route.ts'
const anterior = f => execFileSync('git', ['show', abertura + ':' + f], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).replace(/\r\n/g, '\n')
const anteriorPag = anterior(pagamento)
const anteriorRota = anterior(rota)

// Reutilizar só a saída imutável do compilador para fonte idêntica.
// Cada leitura de raiz tem um grafo novo, inclusive os mutantes.
const compiled = new Map()
function loadTs(relPath, overrides = {}, graph = new Map()) {
  const full = path.join(ROOT, relPath)
  if (graph.has(full)) return graph.get(full).exports
  const src = overrides[relPath] ?? fs.readFileSync(full, 'utf8')
  const key = full + '\0' + src
  if (!compiled.has(key)) compiled.set(key, ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: full,
  }).outputText)
  const outputText = compiled.get(key)
  const mod = { exports: {} }
  graph.set(full, mod)
  const customRequire = (spec) => {
    if (spec.startsWith('@/')) {
      const target = spec.slice(2)
      const candidates = [target + '.ts', target + '.tsx', path.join(target, 'index.ts')]
      for (const c of candidates) {
        if (fs.existsSync(path.join(ROOT, c))) return loadTs(c, overrides, graph)
      }
    }
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const base = path.resolve(path.dirname(full), spec)
      const rel = path.relative(ROOT, base).replace(/\\/g, '/')
      const candidates = [rel + '.ts', rel + '.tsx', rel]
      for (const c of candidates) {
        if (fs.existsSync(path.join(ROOT, c))) return loadTs(c, overrides, graph)
      }
    }
    return require(spec)
  }
  const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', outputText)
  fn(customRequire, mod, mod.exports, full, path.dirname(full))
  return mod.exports
}

const CENAS_35S = [
  { prompt: 'Clara Mercer and Thomas Vance enter a rainy 1954 clockmaker workshop.', voiceover: 'In 1954, Clara Mercer and Thomas Vance stepped into the quiet clockmaker workshop.', seconds: 8, stillUrl: 'https://cdn.example/s1.png' },
  { prompt: 'Close-up of a brass pocket watch frozen at 3:17 on the workbench.', voiceover: 'On the workbench lay a brass pocket watch stopped at 3:17.', seconds: 8, stillUrl: 'https://cdn.example/s2.png' },
  { prompt: 'Clara and Thomas examine a worn harbor map beside an oil lamp.', voiceover: 'Under an oil lamp they traced a worn harbor map toward the fog.', seconds: 9, stillUrl: 'https://cdn.example/s3.png' },
  { prompt: 'Out on the foggy wooden pier, Clara and Thomas lift a loose plank and uncover an iron key.', voiceover: 'Out on the foggy pier they lifted a plank and found an iron key.', seconds: 10, stillUrl: 'https://cdn.example/s4.png' },
]

const REFS_2 = [
  { url: 'https://cdn.example/clara.png', descricao: 'Clara Mercer' },
  { url: 'https://cdn.example/thomas.png', descricao: 'Thomas Vance' },
]

const BASE_PAGANTE_PUBLIC = {
  modo: 'public',
  casaExata: false,
  paganteAtivo: true,
  segundosAlvo: 35,
  aspecto: '9:16',
  ehStandard: true,
  estrelaAtiva: false,
  modoVoz: 'narrador',
}

async function runSuite(overrides = {}, pag0612 = anteriorPag) {
  const original = loadTs(pagamento, { [pagamento]: pag0612 })
  const pag = loadTs('lib/cinematic/omniPagante35s0612.ts', overrides)
  const desp = loadTs('lib/cinematic/omniMultiBlocoDespacho0612.ts', overrides)
  const label = loadTs('lib/engineLabel.ts', overrides)
  const mrrSrc = fs.readFileSync(path.join(ROOT, 'app/api/admin/_shared/mrr.ts'), 'utf8')
  const routeSrc = overrides[rota] ?? fs.readFileSync(path.join(ROOT, rota), 'utf8')

  const checks = []
  const assert = (name, cond, detail = '') => {
    if (!cond) throw new Error(`FALHA [${name}]${detail ? ': ' + detail : ''}`)
    checks.push(name)
  }

  // 1. Estado das chaves (AUTORIZADO-PUBLIC-35S-PAGANTE-0612: pagante 17..35 s em 'public'; casa segue 'internal')
  assert('chave_pagante_aberta_public', pag.OMNI_MULTIBLOCO_PAGANTE_35S_0612 === 'public')
  assert('chave_casa_segue_internal', desp.OMNI_MULTIBLOCO_0612 === 'internal')

  // 2. OFF = origin/main byte a byte para cliente externo
  const emOff = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, modo: 'off' })
  assert('off_bloqueia_pagante', emOff.admitido === false && emOff.motivo === 'chave_off')
  const viaOff = pag.resolverViaMultiBloco0612({ ...BASE_PAGANTE_PUBLIC, modo: 'off' })
  assert('via_off_inativa_externo', viaOff.ativa === false && viaOff.via === null)

  // 3. Pagante ativo em public: 17..35 s, 9:16, Standard, narrador → ADMITIDO
  for (const dur of [17, 25, 35]) {
    const ok = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, segundosAlvo: dur })
    assert(`pagante_${dur}s_admitido`, ok.admitido === true && ok.via === 'pagante_35s')
  }
  const viaPag = pag.resolverViaMultiBloco0612(BASE_PAGANTE_PUBLIC)
  const viaAntiga = original.resolverViaMultiBloco0612(BASE_PAGANTE_PUBLIC)
  assert('via_pagante_ativa_com_fallback', viaAntiga.ativa === true && viaAntiga.via === 'pagante_35s' && viaAntiga.modoDespacho === 'public' && viaAntiga.fallbackH3EmZeroAceitos === true)
  assert('pagante_atual_nao_cai_em_h3', viaPag.ativa === true && viaPag.via === 'pagante_35s' && viaPag.modoDespacho === 'public' && viaPag.fallbackH3EmZeroAceitos === false)

  // 4. Trava 1: grátis e trial sem plano pago → BLOQUEADOS
  const gratis = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, paganteAtivo: false })
  assert('gratis_ou_trial_bloqueado', gratis.admitido === false && gratis.motivo === 'nao_pagante')

  // Confirma a definição real de isPayingPlan em app/api/admin/_shared/mrr.ts (exclui *_trial e free)
  assert('mrr_isPayingPlan_exclui_trial', /export function isPayingPlan[\s\S]{0,160}return isPaidPlan\(plan\) && !isTrialPlan\(plan\)/.test(mrrSrc))
  assert('mrr_isTrialPlan_endsWith_trial', /export function isTrialPlan[\s\S]{0,120}endsWith\('_trial'\)/.test(mrrSrc))

  // 5. Trava 2: duração fora de 17..35 s → BLOQUEADOS (15, 16, 36, 60, 90, NaN)
  for (const dur of [0, 15, 16, 36, 60, 90, Number.NaN]) {
    const r = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, segundosAlvo: dur })
    assert(`duracao_${String(dur)}_bloqueada`, r.admitido === false && r.motivo === 'duracao_fora_17_35')
  }

  // 6. Trava 3: 16:9, 1:1, 4:5, null → BLOQUEADOS
  for (const asp of ['16:9', '1:1', '4:5', null, undefined]) {
    const r = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, aspecto: asp })
    assert(`aspecto_${String(asp)}_bloqueado`, r.admitido === false && r.motivo === 'aspecto_nao_9_16')
  }

  // 7. Trava 4: não Standard (Kling/Veo/Sora/H3/S25) e Estrela → BLOQUEADOS
  const naoStd = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, ehStandard: false })
  assert('nao_standard_bloqueado', naoStd.admitido === false && naoStd.motivo === 'nao_standard')
  const estrela = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, estrelaAtiva: true })
  assert('estrela_bloqueada', estrela.admitido === false && estrela.motivo === 'estrela_ativa')

  // 8. Trava 5: Characters talk (modoVoz === 'personagens') → BLOQUEADO
  const chars = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, modoVoz: 'personagens' })
  assert('characters_talk_bloqueado', chars.admitido === false && chars.motivo === 'voz_personagens')

  // 9. Modo 'internal' só libera casaExata
  const intExt = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, modo: 'internal', casaExata: false })
  assert('internal_bloqueia_externo', intExt.admitido === false && intExt.motivo === 'fora_da_casa_internal')
  const intCasa = pag.decidirOmniPagante35s0612({ ...BASE_PAGANTE_PUBLIC, modo: 'internal', casaExata: true })
  assert('internal_libera_casa_pagante', intCasa.admitido === true && intCasa.via === 'pagante_35s')

  // 10. Casa continua via OMNI_MULTIBLOCO_0612 = 'internal' (inclusive 60 s e 16:9) sem fallback H3
  const viaCasa60 = pag.resolverViaMultiBloco0612({
    ...BASE_PAGANTE_PUBLIC,
    modo: 'off',
    casaExata: true,
    segundosAlvo: 60,
    aspecto: '16:9',
  })
  assert('casa_continua_60s_16x9_sem_fallback_h3', viaCasa60.ativa === true && viaCasa60.via === 'casa_internal' && viaCasa60.fallbackH3EmZeroAceitos === false)

  // 11. Despacho ponta-a-ponta — CASO 1: sucesso 3/3 blocos em 35 s para pagante
  let seq = 0
  const okDesp = await desp.despacharOmniMultiBloco0612({
    modo: viaPag.modoDespacho,
    casaExata: false,
    ehStandard: true,
    estrelaAtiva: false,
    segundosAlvo: 35,
    aspecto: '9:16',
    cenas: CENAS_35S,
    narracaoCompleta: CENAS_35S.map((c) => c.voiceover).join(' '),
    estiloVisual: 'Photorealistic 35mm film.',
    referencias: REFS_2,
    submit: async (_entrada, model) => ({ requestId: `req-${++seq}`, model, submittedAt: '2026-12-06T16:50:00Z' }),
  })
  assert('despacho_35s_pagante_3_blocos', okDesp && okDesp.ok === true && okDesp.blocosQtd === 3 && JSON.stringify(okDesp.clipSeconds) === '[12,12,11]')
  const acaoOk = pag.resolverDesfechoDespachoMultiBloco0612({ via: viaPag, despacho: okDesp })
  assert('desfecho_sucesso_usar_omni', acaoOk.acao === 'usar_omni' && acaoOk.caiuNoH3 === false && acaoOk.blocosAceitos === 3 && acaoOk.custoPrevistoUsd > 2.5 && acaoOk.custoPrevistoUsd < 4.0)

  // Selo honesto na tela
  const motorSelo = label.engineUsedDoFilmePadrao({ quality: 'cinematic_ai', falModels: acaoOk.models, response: {} })
  assert('selo_motor_omni_real', motorSelo === 'omni' && label.engineLabelFor('cinematic_ai', motorSelo) === 'Gemini Omni Flash 1.2')

  // Evento de medição: conta em 8 chars, sem e-mail, duração, blocos aceitos, custo previsto
  const evOk = pag.montarEventoOmniPagante35s0612({
    userId: 'e92d81bf-1234-5678-9abc-def012345678',
    generationId: 'gen-35s-pag',
    duracao: 35,
    aspecto: '9:16',
    plano: 'creator',
    via: viaPag.via,
    desfecho: acaoOk.desfechoEvento,
    caiuNoH3: acaoOk.caiuNoH3,
    blocosAceitos: acaoOk.blocosAceitos,
    blocosTotal: acaoOk.blocosTotal,
    custoPrevistoUsd: acaoOk.custoPrevistoUsd,
  })
  assert('evento_sucesso_campos_e_privacidade', evOk.conta === 'e92d81bf' && !('email' in evOk) && evOk.duracao === 35 && evOk.blocos_aceitos === 3 && evOk.caiu_no_h3 === false && typeof evOk.custo_previsto_usd === 'number' && evOk.custo_previsto_usd > 0)

  // 12. As duas políticas recebem a mesma falha de provedor sem nenhum recibo.
  const zeroDesp = await desp.despacharOmniMultiBloco0612({
    modo: viaPag.modoDespacho,
    casaExata: false,
    ehStandard: true,
    estrelaAtiva: false,
    segundosAlvo: 35,
    aspecto: '9:16',
    cenas: CENAS_35S,
    narracaoCompleta: CENAS_35S.map((c) => c.voiceover).join(' '),
    estiloVisual: 'Photorealistic 35mm film.',
    referencias: REFS_2,
    submit: async () => {
      const err = new Error('provider down')
      err.http = 503
      throw err
    },
  })
  assert('despacho_zero_aceitos_ok_false', zeroDesp && zeroDesp.ok === false && zeroDesp.idsAceitos.length === 0)
  const acaoFallback = original.resolverDesfechoDespachoMultiBloco0612({ via: viaAntiga, despacho: zeroDesp })
  assert('pagante_zero_aceitos_cai_h3_com_evento', acaoFallback.acao === 'fallback_h3' && acaoFallback.desfechoEvento === 'fallback_h3_zero_aceitos' && acaoFallback.caiuNoH3 === true && acaoFallback.blocosAceitos === 0)
  const estornoAtual = pag.resolverDesfechoDespachoMultiBloco0612({ via: viaPag, despacho: zeroDesp })
  assert('pagante_zero_atual_estorna_sem_h3', estornoAtual.acao === 'estornar_sem_h3' && estornoAtual.desfechoEvento === 'falha_sem_h3' && estornoAtual.caiuNoH3 === false && estornoAtual.blocosAceitos === 0 && estornoAtual.ids.length === 0 && estornoAtual.models.length === 0 && estornoAtual.custoPrevistoUsd === 0)

  // 13. Despacho ponta-a-ponta — CASO 3a: 1 bloco dá 422 com ref → 1× retry sem ref no próprio Gemini Omni → recupera!
  let tentativasBloco2 = 0
  const retryRecupera = await desp.despacharOmniMultiBloco0612({
    modo: viaPag.modoDespacho,
    casaExata: false,
    ehStandard: true,
    estrelaAtiva: false,
    segundosAlvo: 35,
    aspecto: '9:16',
    cenas: CENAS_35S,
    narracaoCompleta: CENAS_35S.map((c) => c.voiceover).join(' '),
    estiloVisual: 'Photorealistic 35mm film.',
    referencias: REFS_2,
    submit: async (entrada, model) => {
      const ehBloco2 = String(entrada.prompt ?? '').includes('Part 2 of 3')
      if (ehBloco2 && Array.isArray(entrada.image_urls)) {
        tentativasBloco2++
        const err = new Error('ref rejected')
        err.http = 422
        throw err
      }
      return { requestId: `rec-${++seq}`, model, submittedAt: '2026-12-06T16:50:00Z' }
    },
  })
  assert('retry_bloco_sem_ref_recupera_no_gemini', retryRecupera && retryRecupera.ok === true && retryRecupera.fallbacksSemRef === 1 && tentativasBloco2 === 1)

  // 14. Despacho ponta-a-ponta — CASO 3b: parte aceita (2/3) e 1 bloco falha mesmo após retry → estorno sem H3!
  const parcialFalha = await desp.despacharOmniMultiBloco0612({
    modo: viaPag.modoDespacho,
    casaExata: false,
    ehStandard: true,
    estrelaAtiva: false,
    segundosAlvo: 35,
    aspecto: '9:16',
    cenas: CENAS_35S,
    narracaoCompleta: CENAS_35S.map((c) => c.voiceover).join(' '),
    estiloVisual: 'Photorealistic 35mm film.',
    referencias: REFS_2,
    submit: async (entrada, model) => {
      if (String(entrada.prompt ?? '').includes('Part 2 of 3')) {
        const err = new Error('bloco 2 falhou')
        err.http = 422
        throw err
      }
      return { requestId: `par-${++seq}`, model, submittedAt: '2026-12-06T16:50:00Z' }
    },
  })
  assert('parcial_falha_tem_2_aceitos', parcialFalha && parcialFalha.ok === false && parcialFalha.idsAceitos.length === 2)
  const acaoParcial = pag.resolverDesfechoDespachoMultiBloco0612({ via: viaPag, despacho: parcialFalha })
  assert('parcial_falha_estorna_sem_h3', acaoParcial.acao === 'estornar_sem_h3' && acaoParcial.ids.length === 0 && acaoParcial.desfechoEvento === 'falha_parcial_estornado' && acaoParcial.caiuNoH3 === false)
  const parcial0612 = original.resolverDesfechoDespachoMultiBloco0612({ via: viaAntiga, despacho: parcialFalha })
  assert('parcial_de_06_12_tambem_estorna_sem_h3', parcial0612.acao === 'estornar_sem_h3' && parcial0612.ids.length === 0 && parcial0612.desfechoEvento === 'falha_parcial_estornado' && parcial0612.caiuNoH3 === false)

  // 15. Despacho ponta-a-ponta — CASO 4: 0 blocos aceitos na via casa_internal → estorna SEM H3 (preserva SEM-H3-TOTAL-0612)
  const acaoCasaZero = pag.resolverDesfechoDespachoMultiBloco0612({ via: viaCasa60, despacho: zeroDesp })
  const casa0612 = original.resolverViaMultiBloco0612({ ...BASE_PAGANTE_PUBLIC, modo: 'off', casaExata: true, segundosAlvo: 60, aspecto: '16:9' })
  const acaoCasa0612 = original.resolverDesfechoDespachoMultiBloco0612({ via: casa0612, despacho: zeroDesp })
  assert('casa_zero_aceitos_nunca_cai_h3', acaoCasa0612.acao === 'estornar_sem_h3' && acaoCasa0612.desfechoEvento === 'falha_casa_sem_h3' && acaoCasa0612.caiuNoH3 === false)
  assert('casa_atual_zero_sem_h3', acaoCasaZero.acao === 'estornar_sem_h3' && acaoCasaZero.desfechoEvento === 'falha_sem_h3' && acaoCasaZero.caiuNoH3 === false && acaoCasaZero.ids.length === 0)

  // 16. Prévia dry_run (só casaExata)
  const dryExt = pag.montarEnsaioOmniPagante35s0612({
    casaExata: false,
    planoServidor: 'creator',
    paganteAtivo: true,
    segundosAlvo: 35,
    aspecto: '9:16',
    ehStandard: true,
    estrelaAtiva: false,
    modoVoz: 'narrador',
    creditos: 21,
  })
  assert('dry_run_nao_vaza_para_externo', dryExt === null)
  const dryCasa = pag.montarEnsaioOmniPagante35s0612({
    casaExata: true,
    planoServidor: 'studio',
    paganteAtivo: true,
    segundosAlvo: 35,
    aspecto: '9:16',
    ehStandard: true,
    estrelaAtiva: false,
    modoVoz: 'narrador',
    creditos: 21,
    blocosSegundos: [12, 12, 11],
    custoPrevistoUsd: 3.21,
  })
  assert('dry_run_casa_mostra_chave_e_simulacao', dryCasa && dryCasa.chave === 'public' && dryCasa.decisao_atual.admitido === true && dryCasa.simulacao_pagante_em_public.admitido === true && dryCasa.creditos_atuais === 21 && dryCasa.motor_selo_esperado === 'Gemini Omni Flash 1.2')

  // 17. Amarração estática em app/api/generate-video-cinematic/route.ts
  assert('rota_le_isPayingPlan_do_servidor', /isPayingPlan\(planVal\)/.test(routeSrc))
  assert('rota_usa_vozPedida2511', /modoVoz:\s*vozPedida2511\(body\)/.test(routeSrc))
  assert('rota_cai_submitAllScenes_em_fallback', /despachoMultiBloco0612 && desfechoMultiBloco0612\.acao !== 'fallback_h3'[\s\S]{0,160}:\s*await submitAllScenes\(usedModel\)/.test(anteriorRota))
  assert('rota_hoje_nao_redespacha_standard_sem_recibo', /: despachoMultiBloco0612\?\.ok\s*\? \{ ids: despachoMultiBloco0612\.ids, models: despachoMultiBloco0612\.models \}\s*: ehStandardMultiBloco0612 \|\| usedModel === SEEDANCE_MODEL \|\| retiredVideoModel\(usedModel\)\s*\? \{ ids: \[\], models: \[\] \}[^\n]*\n\s*: await submitAllScenes\(usedModel\)/.test(routeSrc))
  assert('rota_emite_evento_medicao', /name:\s*OMNI_PAGANTE_35S_EVENTO/.test(routeSrc))
  assert('rota_expoe_dry_run_preview', /omni_multibloco_pagante_35s_0612:\s*ensaioOmniPagante35s0612/.test(routeSrc))
  assert('rota_nao_mexe_no_razao_gratis', !/kling4_trial_films[\s\S]{0,120}OMNI_MULTIBLOCO_PAGANTE_35S_0612/.test(routeSrc))

  return checks
}

const MUTANTS = [
  {
    name: 'M1_chave_volta_para_off',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace("export const OMNI_MULTIBLOCO_PAGANTE_35S_0612: ModoOmniPagante35s0612 = 'public'", "export const OMNI_MULTIBLOCO_PAGANTE_35S_0612: ModoOmniPagante35s0612 = 'off'"),
  },
  {
    name: 'M1b_modo_off_nao_fecha_tudo',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace("if (modo === 'off')", "if (false && modo === 'off')"),
  },
  {
    name: 'M2_libera_gratis_sem_paganteAtivo',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace('if (args.paganteAtivo !== true)', 'if (false && args.paganteAtivo !== true)'),
  },
  {
    name: 'M3_libera_36s_ou_60s',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace('export const OMNI_PAGANTE_35S_MAX_SEGUNDOS = 35', 'export const OMNI_PAGANTE_35S_MAX_SEGUNDOS = 60'),
  },
  {
    name: 'M4_libera_16s',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace('export const OMNI_PAGANTE_35S_MIN_SEGUNDOS = 17', 'export const OMNI_PAGANTE_35S_MIN_SEGUNDOS = 16'),
  },
  {
    name: 'M5_libera_16x9',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace("if (args.aspecto !== '9:16')", "if (args.aspecto !== '9:16' && args.aspecto !== '16:9')"),
  },
  {
    name: 'M6_libera_nao_standard',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace('if (args.ehStandard !== true)', 'if (false && args.ehStandard !== true)'),
  },
  {
    name: 'M7_libera_characters_talk',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace("if (args.modoVoz !== 'narrador')", "if (false && args.modoVoz !== 'narrador')"),
  },
  {
    name: 'M8_sem_fallback_h3_em_zero_aceitos_pagante',
    historico: true,
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace('if (aceitos === 0 && via.fallbackH3EmZeroAceitos)', 'if (false && aceitos === 0 && via.fallbackH3EmZeroAceitos)'),
  },
  {
    name: 'M9_cai_h3_em_falha_parcial',
    historico: true,
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) => s.replace('if (aceitos === 0 && via.fallbackH3EmZeroAceitos)', 'if (via.fallbackH3EmZeroAceitos)'),
  },
  {
    name: 'M10_casa_cai_h3_em_zero_aceitos',
    file: 'lib/cinematic/omniPagante35s0612.ts',
    mutate: (s) =>
      s.replace(
        /via:\s*'casa_internal',\r?\n\s*modoDespacho:\s*modoCasa,\r?\n\s*fallbackH3EmZeroAceitos:\s*false,/,
        "via: 'casa_internal',\n      modoDespacho: modoCasa,\n      fallbackH3EmZeroAceitos: true,",
      ),
  },
  {
    name: 'M11_atual_zero_volta_h3',
    file: pagamento,
    mutate: s => s.replace("acao: 'estornar_sem_h3',", "acao: aceitos === 0 ? 'fallback_h3' : 'estornar_sem_h3',"),
  },
  {
    name: 'M12_atual_parcial_volta_h3',
    file: pagamento,
    mutate: s => s.replace("acao: 'estornar_sem_h3',", "acao: aceitos > 0 ? 'fallback_h3' : 'estornar_sem_h3',"),
  },
  {
    name: 'M13_atual_perde_trava_de_reenvio',
    file: rota,
    mutate: s => s.replace(': ehStandardMultiBloco0612 || usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)', ': usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)'),
  },
]

const baseChecks = await runSuite()
let killed = 0
for (const m of MUTANTS) {
  const orig = m.historico ? anteriorPag : fs.readFileSync(path.join(ROOT, m.file), 'utf8')
  const mutated = m.mutate(orig)
  if (mutated === orig) {
    console.error(`ERRO: mutante ${m.name} não alterou o arquivo`)
    process.exit(1)
  }
  let failed = false
  try {
    if (m.historico) await runSuite({}, mutated)
    else await runSuite({ [m.file]: mutated })
  } catch (err) {
    if (!String(err?.message ?? '').startsWith('FALHA [')) throw err
    failed = true
  }
  if (!failed) {
    console.error(`MUTANTE SOBREVIVEU: ${m.name}`)
    process.exit(1)
  }
  killed++
}

console.log(`PASS test-abrir-35s-gemini-pagante-0612: ${baseChecks.length} ok · 0 falha · ${killed}/${MUTANTS.length} mutantes mortos`)
