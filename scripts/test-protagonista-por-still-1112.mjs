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
// reancorado KINEO-PROTAGONISTA-VOLTA-1112 — o juiz (falso) também responde se é pessoa e se está no still do bloco 1; o texto que ele leu fica em lidos
const lidos = []
const revisor = (J, naParte1 = true, descricao = DESCRICAO, pessoa = true, noStill = true) => async (e) => {
  const v = await J.juizDoMultiBloco1112({ ...e, descrever: async (texto) => { lidos.push(texto); return { descricao, motivo: descricao ? 'ok' : 'sem_protagonista', usd: 0.0004, ms: 5, naParte1, pessoa, noStill } } })
  return v ? { prompts: v.prompts, narracoes: v.narracoes, protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1, pessoa: v.protagonistaPessoa, noStill: v.protagonistaNoStill } : null } : null
}

async function bateria(muts = {}) {
  const P = carrega(MOD, muts), D = carrega(DESP, muts), J = carrega(JUIZ, muts)
  const rota = (() => { const s = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'); return muts[ROTA] ? muts[ROTA](s) : s })()
  const r = {}
  // reancorado KINEO-PROTAGONISTA-PUBLIC-1112 [CEO 11/12 19:12]: a chave vai a 'public'; os modos 'internal' e 'off' continuam provados pela função
  r.P1_chave_public = P.PROTAGONISTA_POR_STILL_1112 === 'public' && !P.protagonistaPorStillLigado1112('internal', false) && P.protagonistaPorStillLigado1112('public', false) && !P.protagonistaPorStillLigado1112('off', true) && P.protagonistaPorStillLigado1112('internal', true) && !P.protagonistaPorStillLigado1112('internal', false)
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
  r.P5_portas = P.blocosComStillDoProtagonista1112(base3, { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, CASA)?.trocados.join() === '1,2' &&
    P.blocosComStillDoProtagonista1112([{ model: REF, input: { prompt: 'H', image_urls: [still(9)] } }, ...base3.slice(1)], { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112([...base3.slice(0, 2), { model: REF, input: { prompt: 'H\nz', image_urls: [still(9)] } }], { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112([b({ prompt: 'H\nx' }), ...base3.slice(1)], { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112([b({ prompt: 'H\nx', image_url: 'http://inseguro/x.png' }), ...base3.slice(1)], { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, { modo: 'off', casaExata: true }) === null &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: '', naParte1: true, pessoa: true, noStill: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112(base3.slice(0, 1), { descricao: DESCRICAO, naParte1: true, pessoa: true, noStill: true }, CASA) === null
  // P9 — reancorado KINEO-PROTAGONISTA-PUBLIC-1112: com a chave 'public' o cliente (conta fora da casa) recebe o MESMO conserto da casa —
  // o bloco 1 com o seu still, os blocos 2 e 3 com o still do bloco 1 como referência (era: o cliente seguia com o despacho de antes)
  const cliente = await despacha(D, F40, revisor(J), false, false)
  r.P9_cliente_recebe_o_conserto = cliente.res?.ok === true && cliente.res.stillComoReferencia1112 === 2 && cliente.enviados[0].model === I2V &&
    cliente.enviados.slice(1).every((x) => x.model === REF && JSON.stringify(x.input.image_urls) === JSON.stringify([cliente.enviados[0].input.image_url]))
  // P6 — a fal recusa a referência (4xx): o bloco volta ao SEU still (i2v) e só a linha REFERENCES sai; G2 e a ficha do juiz ficam
  const recusa = await despacha(D, F40, revisor(J), true)
  // reancorado KINEO-PROTAGONISTA-VOLTA-1112 (c): o bloco trocado volta ao pedido ORIGINAL (o mesmo que o despacho sem troca mandaria), byte a byte
  const semTroca = await despacha(D, F40, revisor(J, true, DESCRICAO, true, false))
  const ordena = (xs) => xs.map((x) => JSON.stringify({ model: x.model, input: x.input })).sort()
  r.P6_recusa_volta_ao_pedido_original = recusa.res?.ok === true && recusa.res.fallbacksSemRef === 2 && recusa.enviados.length === 3 && semTroca.res.stillComoReferencia1112 === 0 &&
    recusa.enviados.every((x) => x.model === I2V) && new Set(recusa.enviados.map((x) => x.input.image_url)).size === 3 &&
    JSON.stringify(ordena(recusa.enviados)) === JSON.stringify(ordena(semTroca.enviados)) &&
    recusa.enviados.slice(1).every((x) => !/REFERENCES:/.test(x.input.prompt) && x.input.prompt.includes('No on-screen text, no white text boxes') && x.input.prompt.includes(J.MARCA_PROTAGONISTA_1112))
  // P10 — o caso do kineo 3d (17:08): uma cena vazia no meio (o planejador a descarta) deslocava o still do fallback — o 3º bloco caía no still
  // da cena anterior. Na recusa 4xx, cada bloco volta ao still que o despacho SEM troca usaria: com o still do protagonista e com referência de cliente
  const comVazia = () => { const c = cenas(F40); c.splice(1, 0, { prompt: '   ', voiceover: '', seconds: 0, stillUrl: 'https://v3b.fal.media/files/b/still-VAZIA.png' }); return c }
  const despachaVazia = async (revisar, falhaRef, referencias = []) => { const enviados = []; const res = await D.despacharOmniMultiBloco0612({ ...args(F40), cenas: comVazia(), referencias, submit: async (input, model) => { if (falhaRef && model === REF) { const e = new Error('422'); e.http = 422; throw e } enviados.push({ model, input: JSON.parse(JSON.stringify(input)) }); return { requestId: `r${enviados.length}`, model } }, ...(revisar ? { revisarBlocos1112: revisar } : {}) }); return { res, enviados } }
  const vaziaSem = await despachaVazia(revisor(J, true, DESCRICAO, true, false), false)
  const vaziaRecusa = await despachaVazia(revisor(J), true)
  const vaziaCliente = await despachaVazia(null, true, [{ url: 'https://v3b.fal.media/files/b/ref-cliente.png', tipo: 'humano' }])
  const stills = (x) => x.enviados.map((y) => y.input.image_url ?? null)
  r.P10_recusa_nunca_cai_no_still_errado = vaziaRecusa.res?.ok === true && vaziaRecusa.res.stillComoReferencia1112 === 2 && vaziaRecusa.res.fallbacksSemRef === 2 &&
    JSON.stringify(ordena(vaziaRecusa.enviados)) === JSON.stringify(ordena(vaziaSem.enviados)) && !stills(vaziaRecusa).includes('https://v3b.fal.media/files/b/still-VAZIA.png') &&
    vaziaCliente.res?.ok === true && vaziaCliente.res.fallbacksSemRef === 3 && JSON.stringify(stills(vaziaCliente).sort()) === JSON.stringify(stills(vaziaSem).sort())
  // P11 — (a) prova no still e (b) só pessoa: sem prova, bicho ou coisa, o still do bloco 1 não vira referência
  const semProva = await despacha(D, F40, revisor(J, true, DESCRICAO, true, false))
  const bicho = await despacha(D, F40, revisor(J, true, 'a brown and white collie with a red collar and a fluffy tail', false, true))
  const bichoQueOJuizChamouDePessoa = await despacha(D, F40, revisor(J, true, 'a brown and white collie with a red collar and a fluffy tail', true, true))
  r.P11_so_com_prova_e_so_pessoa = [semProva, bicho, bichoQueOJuizChamouDePessoa].every((x) => x.res?.ok === true && x.res.stillComoReferencia1112 === 0 && x.enviados.every((y) => y.model === I2V)) &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: DESCRICAO, naParte1: true, pessoa: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: DESCRICAO, naParte1: true, noStill: true }, CASA) === null &&
    P.blocosComStillDoProtagonista1112(base3, { descricao: 'a small grey robot with round blue eyes and dented arms', naParte1: true, pessoa: true, noStill: true }, CASA) === null
  // P12 — o juiz lê o plano da cena de onde saiu o still do bloco 1 (achada pela URL) e só confirma com esse plano
  lidos.length = 0
  const comTexto = await despacha(D, F40, revisor(J))
  const s0 = comTexto.enviados[0].input.image_url
  const cenaS0 = cenas(F40).find((c) => c.stillUrl === s0)
  const semPlano = await J.juizDoMultiBloco1112({ blocos: [{ prompt: 'H\n0-5 s (shot 1, hard cut): x', narracaoDoBloco: 'a' }, { prompt: 'H\n0-5 s (shot 1, hard cut): y', narracaoDoBloco: 'b' }], temReferencia: false, casaExata: true, modo: 'public', planoDoStill: null, descrever: async () => ({ descricao: DESCRICAO, motivo: 'ok', usd: 0, ms: 1, naParte1: true, pessoa: true, noStill: true }) })
  r.P12_juiz_le_o_plano_do_still = Boolean(cenaS0) && lidos.length === 1 && lidos[0].startsWith(J.blocoDoStill1112(cenaS0.prompt)) && J.blocoDoStill1112(cenaS0.prompt).includes(cenaS0.prompt.replace(/\s+/g, ' ').trim()) /* reancorado KINEO-PROTAGONISTA-VOLTA-1112 (kineo 3d 17:42): o still vai ANTES do corpo */ && semPlano?.protagonistaNoStill === false && semPlano?.protagonistaPessoa === true
  // P7 — o juiz: o modelo também diz se o protagonista aparece na Parte 1 (campo obrigatório); sem o campo = false
  const fetchFalso = (c) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(c) } }], usage: { prompt_tokens: 800, completion_tokens: 40 } }) })
  const sim = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO, shown_in_part_1: true }) })
  const nao = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO, shown_in_part_1: false }) })
  const semCampo = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO }) })
  r.P7_juiz_diz_parte1 = sim.naParte1 === true && nao.naParte1 === false && semCampo.naParte1 === false && J.PROTAGONISTA_SCHEMA_1112.schema.required.includes('shown_in_part_1')
  const comCampos = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO, shown_in_part_1: true, main_character_is_person: true, main_character_in_still: true }) })
  const camposFalsos = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO, shown_in_part_1: true, main_character_is_person: false, main_character_in_still: false }) })
  r.P7b_juiz_diz_pessoa_e_still = comCampos.pessoa === true && comCampos.noStill === true && camposFalsos.pessoa === false && camposFalsos.noStill === false && sim.pessoa === false && sim.noStill === false &&
    ['main_character_is_person', 'main_character_in_still'].every((k) => J.PROTAGONISTA_SCHEMA_1112.schema.required.includes(k))
  // P8 — a rota: o juiz passa o protagonista ao despacho (mesmo com o plano aprovado) e o marcador do filme conta os blocos trocados
  // P13 — plano longo (kineo 3d 17:42): 5 partes com ~7.000 caracteres; o still continua no texto enviado e o texto cabe no teto
  const longo = Array.from({ length: 5 }, (_, i) => ({ prompt: `H\n0-5 s (shot 1, hard cut): ${'a fisherman walks on the wet pier at dawn, '.repeat(22)}${i}`, narracaoDoBloco: `${'The sea was calm that morning and nobody saw him. '.repeat(13)}${i}` }))
  const PLANO = 'Depict this exact action and setting: a young fisherman in a yellow raincoat stands at the end of the pier.'
  const lidosLongo = []
  const vLongo = await J.juizDoMultiBloco1112({ blocos: longo, temReferencia: false, casaExata: true, modo: 'public', planoDoStill: PLANO, descrever: async (t) => { lidosLongo.push(t); return { descricao: DESCRICAO, motivo: 'ok', usd: 0, ms: 1, naParte1: true, pessoa: true, noStill: true } } })
  const bruto7000 = J.textoParaOProtagonista1112(longo, null)
  const fetchLe = (guarda) => async (_u, init) => { guarda.push(JSON.parse(init.body).messages[1].content); return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ has_main_character: true, description: DESCRICAO, shown_in_part_1: true, main_character_is_person: true, main_character_in_still: true }) } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) } }
  const foiAoModelo = []
  const real = await J.descreverProtagonista1112({ texto: lidosLongo[0] ?? '', apiKey: 'k', fetchImpl: fetchLe(foiAoModelo) })
  r.P13_still_no_plano_de_7000 = longo.reduce((n, b) => n + b.prompt.length + b.narracaoDoBloco.length, 0) > 7000 && bruto7000.length === J.PROTAGONISTA_TEXTO_MAX_1112 && lidosLongo.length === 1 && lidosLongo[0].length <= J.PROTAGONISTA_TEXTO_MAX_1112 && lidosLongo[0].startsWith(J.blocoDoStill1112(PLANO)) &&
    vLongo?.planoDoStillEnviado === true && vLongo?.protagonistaNoStill === true && foiAoModelo[0] === real.textoEnviado && real.textoEnviado.includes(J.blocoDoStill1112(PLANO))
  // P14 — o modelo diz main_character_in_still sem ter recebido o still (o texto enviado não tem o bloco): não vale
  const vSemStill = await J.juizDoMultiBloco1112({ blocos: longo, temReferencia: false, casaExata: true, modo: 'public', planoDoStill: PLANO, descrever: async (t) => ({ descricao: DESCRICAO, motivo: 'ok', usd: 0, ms: 1, naParte1: true, pessoa: true, noStill: true, textoEnviado: bruto7000.slice(0, J.PROTAGONISTA_TEXTO_MAX_1112) }) })
  r.P14_nao_aceita_still_fora_do_pedido = vSemStill?.planoDoStillEnviado === false && vSemStill?.protagonistaNoStill === false && vSemStill?.protagonistaPessoa === true
  r.P8_rota = rota.includes('plano_do_still_enviado: v.planoDoStillEnviado') && rota.includes('return { prompts: v.prompts, narracoes: v.narracoes, protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1, pessoa: v.protagonistaPessoa, noStill: v.protagonistaNoStill } : null }') && // reancorado KINEO-PROTAGONISTA-VOLTA-1112
    rota.includes('protagonista_pessoa: v.protagonistaPessoa, protagonista_no_still: v.protagonistaNoStill, plano_do_still: Boolean(e.planoDoStill)') &&
    rota.includes('still_como_referencia_1112: despachoMultiBloco0612.stillComoReferencia1112 ?? 0')
  return r
}

const troca = (rel, de, para) => ({ [rel]: (s) => { if (s.split(de).length !== 2) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.replace(de, para) } })
const MUTANTES = {
  M13_volta_a_internal_sem_a_casa: troca(MOD, "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'public'", "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'internal'"),
  M1_chave_off: troca(MOD, "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'public'", "export const PROTAGONISTA_POR_STILL_1112: ModoProtagonistaPorStill1112 = 'off'"),
  M2_ignora_parte1: troca(MOD, 'if (!descricao || protagonista.naParte1 !== true || blocos.length < 2) return null', 'if (!descricao || blocos.length < 2) return null'),
  M3_mantem_still_proprio: troca(MOD, "    return { model: GEMINI_OMNI_REF_MODEL_0212, input: { ...resto, prompt: novoPrompt, image_urls: [still] } }", "    return { model: GEMINI_OMNI_REF_MODEL_0212, input: { ...b.input, prompt: novoPrompt, image_urls: [still] } }"),
  M4_sem_ficha_no_texto: troca(MOD, "const novoPrompt = [`${cabecalho.replace(/\\s+$/, '')} ${clausula}`, ...planos].join('\\n')", 'const novoPrompt = prompt'),
  M5_troca_o_bloco1: troca(MOD, '    if (i === 0) return b\n', ''),
  M6_aceita_com_referencia: troca(MOD, '  if (blocos.some((b) => Array.isArray(b.input.image_urls) && (b.input.image_urls as unknown[]).length > 0)) return null // já tem referência\n', ''),
  M7_aceita_http: troca(MOD, 'if (!/^https:\\/\\/\\S+$/.test(still)) return null', 'if (!still) return null'),
  M8_clausula_no_meio: troca(MOD, "const novoPrompt = [`${cabecalho.replace(/\\s+$/, '')} ${clausula}`, ...planos].join('\\n')", "const novoPrompt = [`${clausula} ${cabecalho}`, ...planos].join('\\n')"),
  M9_despacho_ignora: troca(DESP, '      if (porStill) { plano.blocos.forEach((b, i) => { b.model = porStill.blocos[i].model; b.input = porStill.blocos[i].input }); stillComoReferencia1112 = porStill.trocados.length; originaisDoStill1112 = porStill.originais }\n', ''), // reancorado KINEO-PROTAGONISTA-VOLTA-1112
  M14_sem_prova_no_still: troca(MOD, '  if (protagonista.noStill !== true) return null // KINEO-PROTAGONISTA-VOLTA-1112 (a) sem prova de que ele está no still do bloco 1, não usa\n', ''),
  M15_aceita_bicho: troca(MOD, '  if (protagonista.pessoa !== true || BICHO_OU_COISA_1112.test(descricao)) return null // KINEO-PROTAGONISTA-VOLTA-1112 (b) só pessoa\n', ''),
  M16_confia_so_no_juiz_para_bicho: troca(MOD, 'if (protagonista.pessoa !== true || BICHO_OU_COISA_1112.test(descricao)) return null', 'if (protagonista.pessoa !== true) return null'),
  M21_fallback_le_cenas_cruas: troca(DESP, '      const primeiraCena = cenasDoPlano1112[bloco.cenasIndices[0]]\n', '      const primeiraCena = args.cenas[bloco.cenasIndices[0]]\n'),
  M17_recusa_cai_na_primeira_cena: troca(DESP, '          const alt = original1112 ? { model: original1112.model, input: original1112.input } : fallbackBlocoSemRef0612(bloco, stillFallback)\n', '          const alt = fallbackBlocoSemRef0612(bloco, stillFallback)\n'),
  M18_still_pela_cena_errada: troca(DESP, 'args.cenas.find((c) => typeof c.stillUrl === \'string\' && c.stillUrl === stillDoBloco1)', 'args.cenas[args.cenas.length - 1]'),
  M19_still_no_fim_com_plano_de_7000: troca(JUIZ, '  return still + corpo.slice(0, Math.max(0, PROTAGONISTA_TEXTO_MAX_1112 - still.length))\n', "  return still ? `${corpo}\\n\\n${still}` : corpo\n"), // reancorado KINEO-PROTAGONISTA-VOLTA-1112 (kineo 3d 17:42)
  M22_aceita_noStill_sem_o_still_no_pedido: troca(JUIZ, 'protagonistaNoStill = Boolean(d.descricao) && planoDoStillEnviado && d.noStill === true', 'protagonistaNoStill = Boolean(d.descricao) && Boolean(args.planoDoStill) && d.noStill === true'),
  M23_ignora_o_texto_enviado: troca(JUIZ, "typeof d.textoEnviado === 'string' ? d.textoEnviado :", 'false ? d.textoEnviado :'),
  M24_corpo_sem_reserva: troca(JUIZ, 'corpo.slice(0, Math.max(0, PROTAGONISTA_TEXTO_MAX_1112 - still.length))', 'corpo'),
  M25_rota_sem_plano_enviado: troca(ROTA, 'plano_do_still_enviado: v.planoDoStillEnviado, ', ''),
  M20_juiz_campo_ausente_vira_sim: troca(JUIZ, "(bruto as { main_character_in_still?: unknown } | null)?.main_character_in_still === true", "(bruto as { main_character_in_still?: unknown } | null)?.main_character_in_still !== false"),
  M10_juiz_parte1_sempre: troca(JUIZ, "const naParte1 = Boolean(descricao) && (bruto as { shown_in_part_1?: unknown } | null)?.shown_in_part_1 === true", 'const naParte1 = Boolean(descricao)'),
  M11_rota_some_protagonista: troca(ROTA, 'protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1, pessoa: v.protagonistaPessoa, noStill: v.protagonistaNoStill } : null }', 'protagonista: null }') /* reancorado KINEO-PROTAGONISTA-VOLTA-1112 */,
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
