// KINEO-PROTAGONISTA-POR-STILL-1112 — guardião offline [CEO 11/12 16:01 (3b) · 16:05 (4)]. Casos reais de 11/12 (texto reconstruído, sem texto
// de cliente): f40a5486 e b6513e02 (assinante a70e1fd3) — sem referência, cada bloco nascia do seu still e o homem trocava na virada de bloco.
// Agora o still do bloco 1 é a referência dos blocos 2+, com a ficha curta do protagonista no texto. Zero rede, zero gasto.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD = 'lib/cinematic/protagonistaPorStill1112.ts'
const DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const JUIZ = 'lib/cinematic/juizMultiBloco1112.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (alvo, muts = {}) => createOfflineLoader({
  globals: { AbortController, setTimeout, clearTimeout },
  source: (rel, text) => { const t = text.replace(/\r\n/g, '\n'); return muts[rel] ? muts[rel](t) : t },
})(alvo)

const ESTILO = 'photorealistic, ultra-detailed, same photorealistic look in every scene, one consistent color grade and lighting'
const REF = 'google/gemini-omni-flash/v1.2/reference-to-video'
const I2V = 'google/gemini-omni-flash/v1.2/image-to-video'
const DESCRICAO = 'a man in his forties with short black hair, light stubble, navy blazer over a white shirt'
const CASA = { casaExata: true }
const still = (i) => `https://v3b.fal.media/files/b/still-${i}.png`
const cenas = (frases) => frases.map((f, i) => ({ prompt: `Depict this exact action and setting: ${f} Mouth closed, no speaking.`, voiceover: f, seconds: 7, stillUrl: still(i) }))
const F40 = ['A tech chief returns to lead his company with a salary of one dollar.', 'He gave up millions in stock awards.', 'The company faces scrutiny over chip exports.', 'Regulators tightened the rules on sales abroad.', 'The story is far from over.']
const B65 = ['Under a crescent moon, a young man walks to the old mosque.', 'He opens a worn calendar of the lunar months.', 'He reads quietly by the window as the sun sets.', 'He closes the book and looks at the sky.', 'Remember what is established, and follow for part two.']
const args = (frases, extra = {}) => ({ modo: 'public', casaExata: true, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas: cenas(frases), narracaoCompleta: frases.join(' '), estiloVisual: ESTILO, referencias: [], guias0812: true, ...extra })
const despacha = async (D, frases, revisar, falhaRef = false, casa = true) => {
  const enviados = []
  const res = await D.despacharOmniMultiBloco0612({ ...args(frases, { casaExata: casa }), submit: async (input, model) => {
    if (falhaRef && model === REF) { const e = new Error('422'); e.http = 422; throw e }
    enviados.push({ model, input: JSON.parse(JSON.stringify(input)) }); return { requestId: `r${enviados.length}`, model }
  }, ...(revisar ? { revisarBlocos1112: revisar } : {}) })
  return { res, enviados }
}
const revisor = (J, naParte1 = true, descricao = DESCRICAO) => async (e) => {
  const v = await J.juizDoMultiBloco1112({ ...e, descrever: async () => ({ descricao, motivo: descricao ? 'ok' : 'sem_protagonista', usd: 0.0004, ms: 5, naParte1 }) })
  return v ? { prompts: v.prompts, narracoes: v.narracoes, protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1 } : null } : null
}

async function bateria(muts = {}) {
  const P = carrega(MOD, muts), D = carrega(DESP, muts), J = carrega(JUIZ, muts)
  const rota = (() => { const s = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'); return muts[ROTA] ? muts[ROTA](s) : s })()
  const r = {}
  r.P1_chave_internal = P.PROTAGONISTA_POR_STILL_1112 === 'internal' && !P.protagonistaPorStillLigado1112('internal', false) && P.protagonistaPorStillLigado1112('public', false) && !P.protagonistaPorStillLigado1112('off', true) && P.protagonistaPorStillLigado1112('internal', true) && !P.protagonistaPorStillLigado1112('internal', false)
  // P2 — o defeito de hoje: sem o conserto, 3 blocos i2v com 3 stills diferentes
  const antes = await despacha(D, F40, null)
  r.P2_antes_cada_bloco_seu_still = antes.enviados.length === 3 && antes.enviados.every((x) => x.model === I2V) && new Set(antes.enviados.map((x) => x.input.image_url)).size === 3
  // P3 — f40a5486 e b6513e02: o bloco 1 fica; os blocos 2 e 3 usam o still do bloco 1 como referência, com a ficha no texto
  for (const [nome, frases] of [['f40a5486', F40], ['b6513e02', B65]]) {
    const semJuiz = await despacha(D, frases, null)
    const com = await despacha(D, frases, revisor(J))
    const s0 = semJuiz.enviados[0].input.image_url
    r[`P3_${nome}_mesmo_homem`] = com.res?.ok === true && com.res.stillComoReferencia1112 === 2 &&
      com.enviados[0].model === I2V && com.enviados[0].input.image_url === s0 &&
      com.enviados.slice(1).every((x) => x.model === REF && JSON.stringify(x.input.image_urls) === JSON.stringify([s0]) && !('image_url' in x.input) &&
        x.input.prompt.split('\n')[0].endsWith(P.clausulaDoStill1112(DESCRICAO)) && x.input.prompt.includes(`(${DESCRICAO})`)) &&
      com.enviados.every((x, i) => JSON.stringify(x.input.prompt.split('\n').slice(1)) === JSON.stringify(semJuiz.enviados[i].input.prompt.split('\n').slice(1))) &&
      com.enviados.every((x) => x.input.duration && x.input.aspect_ratio === '9:16' && x.input.resolution === '720p')
  }
  // P4 — não se aplica: protagonista fora da Parte 1, sem protagonista, com referência, bloco 1 sem still, chave off
  const fora = await despacha(D, F40, revisor(J, false))
  const semProt = await despacha(D, F40, revisor(J, true, null))
  r.P4_fora_da_parte1_ou_sem_protagonista = fora.res.stillComoReferencia1112 === 0 && fora.enviados.every((x) => x.model === I2V) && semProt.res.stillComoReferencia1112 === 0 && semProt.enviados.every((x) => x.model === I2V)
  const b = (input) => ({ model: I2V, input })
  const base3 = [b({ prompt: 'H\n0-5 s (shot 1, hard cut): x', image_url: still(0) }), b({ prompt: 'H\n0-5 s (shot 1, hard cut): y', image_url: still(1) }), b({ prompt: 'H\n0-5 s (shot 1, hard cut): z', image_url: still(2) })]
  r.P5_portas = P.blocosComStillDoProtagonista1112(base3, { descricao: DESCRICAO, naParte1: true }, CASA)?.trocados.join() === '1,2' &&
    P.blocosComStillDoProtagonista1112([{ model: REF, input: { prompt: 'H', image_urls: [still(9)] } }, ...base3.slice(1)], { descricao: DESCRICAO, naParte1: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112([...base3.slice(0, 2), { model: REF, input: { prompt: 'H\nz', image_urls: [still(9)] } }], { descricao: DESCRICAO, naParte1: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112([b({ prompt: 'H\nx' }), ...base3.slice(1)], { descricao: DESCRICAO, naParte1: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112([b({ prompt: 'H\nx', image_url: 'http://inseguro/x.png' }), ...base3.slice(1)], { descricao: DESCRICAO, naParte1: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: DESCRICAO, naParte1: true }, { modo: 'off', casaExata: true }) === null &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: '', naParte1: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112(base3.slice(0, 1), { descricao: DESCRICAO, naParte1: true }, CASA) === null
  // P9 — chave 'internal': o cliente (conta fora da casa) segue com o despacho de antes — cada bloco com o seu still
  const cliente = await despacha(D, F40, revisor(J), false, false)
  r.P9_cliente_fica_como_antes = cliente.res?.ok === true && cliente.res.stillComoReferencia1112 === 0 && cliente.enviados.every((x) => x.model === I2V) && new Set(cliente.enviados.map((x) => x.input.image_url)).size === 3
  // P6 — a fal recusa a referência (4xx): o bloco volta ao SEU still (i2v) e só a linha REFERENCES sai; G2 e a ficha do juiz ficam
  const recusa = await despacha(D, F40, revisor(J), true)
  r.P6_recusa_volta_ao_still_proprio = recusa.res?.ok === true && recusa.res.fallbacksSemRef === 2 && recusa.enviados.length === 3 &&
    recusa.enviados.every((x) => x.model === I2V) && new Set(recusa.enviados.map((x) => x.input.image_url)).size === 3 &&
    recusa.enviados.slice(1).every((x) => !/REFERENCES:/.test(x.input.prompt) && x.input.prompt.includes('No on-screen text, no white text boxes') && x.input.prompt.includes(J.MARCA_PROTAGONISTA_1112))
  // P7 — o juiz: o modelo também diz se o protagonista aparece na Parte 1 (campo obrigatório); sem o campo = false
  const fetchFalso = (c) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(c) } }], usage: { prompt_tokens: 800, completion_tokens: 40 } }) })
  const sim = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO, shown_in_part_1: true }) })
  const nao = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO, shown_in_part_1: false }) })
  const semCampo = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO }) })
  r.P7_juiz_diz_parte1 = sim.naParte1 === true && nao.naParte1 === false && semCampo.naParte1 === false && J.PROTAGONISTA_SCHEMA_1112.schema.required.includes('shown_in_part_1')
  // P8 — a rota: o juiz passa o protagonista ao despacho (mesmo com o plano aprovado) e o marcador do filme conta os blocos trocados
  r.P8_rota = rota.includes('return { prompts: v.prompts, narracoes: v.narracoes, protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1 } : null }') &&
    rota.includes('still_como_referencia_1112: despachoMultiBloco0612.stillComoReferencia1112 ?? 0')
  return r
}

const troca = (rel, de, para) => ({ [rel]: (s) => { if (s.split(de).length !== 2) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.replace(de, para) } })
const MUTANTES = {
  M13_chave_public_sem_prova: troca(MOD, "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'internal'", "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'public'"),
  M1_chave_off: troca(MOD, "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'internal'", "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'off'"),
  M2_ignora_parte1: troca(MOD, 'if (!descricao || protagonista.naParte1 !== true || blocos.length < 2) return null', 'if (!descricao || blocos.length < 2) return null'),
  M3_mantem_still_proprio: troca(MOD, "    return { model: GEMINI_OMNI_REF_MODEL_0212, input: { ...resto, prompt: novoPrompt, image_urls: [still] } }", "    return { model: GEMINI_OMNI_REF_MODEL_0212, input: { ...b.input, prompt: novoPrompt, image_urls: [still] } }"),
  M4_sem_ficha_no_texto: troca(MOD, "const novoPrompt = [`${cabecalho.replace(/\\s+$/, '')} ${clausula}`, ...planos].join('\\n')", 'const novoPrompt = prompt'),
  M5_troca_o_bloco1: troca(MOD, '    if (i === 0) return b\n', ''),
  M6_aceita_com_referencia: troca(MOD, '  if (blocos.some((b) => Array.isArray(b.input.image_urls) && (b.input.image_urls as unknown[]).length > 0)) return null // já tem referência\n', ''),
  M7_aceita_http: troca(MOD, 'if (!/^https:\\/\\/\\S+$/.test(still)) return null', 'if (!still) return null'),
  M8_clausula_no_meio: troca(MOD, "const novoPrompt = [`${cabecalho.replace(/\\s+$/, '')} ${clausula}`, ...planos].join('\\n')", "const novoPrompt = [`${clausula} ${cabecalho}`, ...planos].join('\\n')"),
  M9_despacho_ignora: troca(DESP, '      if (porStill) { plano.blocos.forEach((b, i) => { b.model = porStill.blocos[i].model; b.input = porStill.blocos[i].input }); stillComoReferencia1112 = porStill.trocados.length }\n', ''),
  M10_juiz_parte1_sempre: troca(JUIZ, "const naParte1 = Boolean(descricao) && (bruto as { shown_in_part_1?: unknown } | null)?.shown_in_part_1 === true", 'const naParte1 = Boolean(descricao)'),
  M11_rota_some_protagonista: troca(ROTA, 'protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1 } : null }', 'protagonista: null }'),
  M12_juiz_nao_passa: troca(JUIZ, '      protagonistaNaParte1 = Boolean(d.descricao) && d.naParte1 === true // KINEO-PROTAGONISTA-POR-STILL-1112\n', ''),
}

console.log('KINEO-PROTAGONISTA-POR-STILL-1112 — base')
const base = await bateria()
for (const [k, v] of Object.entries(base)) checa(k, v === true)
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let morreu
  try { const r = await bateria(muts); morreu = Object.values(r).some((v) => v !== true) } catch (e) { morreu = !/âncora do mutante ausente/.test(String(e?.message)); if (!morreu) console.log('  ' + e.message) }
  if (morreu) mortos++
  checa(`${nome} morre`, morreu)
}
console.log(`\nResumo test-protagonista-por-still-1112: ${ok} ok, ${falhas.length} falha(s) · mutantes mortos ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(' | ')); process.exit(1) }
