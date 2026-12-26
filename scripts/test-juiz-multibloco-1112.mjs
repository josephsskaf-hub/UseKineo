// KINEO-JUIZ-MULTIBLOCO-1112 — guardião offline do juiz do multibloco [CEO 11/12 15:32 · QUALIDADE 2] + a régua do look
// ("Roblox-style"). Casos reais de 11/12 (texto reconstruído, sem texto de cliente): 4af81525 (c38b31d9: rubrica narrada,
// 1 referência), f40a5486 e b6513e02 (a70e1fd3: sem referência, o homem muda entre os blocos). Os blocos "antes" saem do
// montador da base 78db61aeb (git show), como foram ao Gemini. Zero rede (o modelo do protagonista é um fetch falso), zero gasto.
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD_JUIZ = 'lib/cinematic/juizMultiBloco1112.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const MOD_DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const MOD_STYLE = 'lib/cinematic/sceneStyle.ts'
const MOD_ROUTE = 'app/api/generate-video-cinematic/route.ts'
const carrega = (alvo, muts = {}, base = false) => createOfflineLoader({
  globals: { AbortController, setTimeout, clearTimeout },
  source: (rel, text) => {
    let t = text.replace(/\r\n/g, '\n')
    if (base) { try { t = execSync(`git show 78db61aeb:${rel}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n') } catch { /* arquivo novo */ } }
    return muts[rel] ? muts[rel](t) : t
  },
})(alvo)

// ── os blocos "antes", do montador da base (o que foi ao Gemini em 11/12) ──
const MB = carrega(MOD_MULTI, {}, true)
const ESTILO = 'photorealistic, ultra-detailed, same photorealistic look in every scene, one consistent color grade and lighting'
const cenas = (frases) => frases.map((f) => ({ prompt: `Depict this exact action and setting: ${f} Mouth closed, no speaking.`, voiceover: f, seconds: 7 }))
const blocosAntes = (frases, refs) => {
  const p = MB.montarBlocosOmni0612({ modo: 'public', casaExata: false, guias0812: false, segundosAlvo: 35, aspecto: '9:16', narracaoCompleta: frases.join(' '), estiloVisual: ESTILO, referencias: refs, cenas: cenas(frases) })
  return p.blocos.map((b) => ({ prompt: String(b.input.prompt), narracaoDoBloco: b.narracaoDoBloco }))
}
const CASO_4AF = blocosAntes([
  'Emma sits alone in a quiet cafe, a small velvet box beside her cup.',
  'Years ago, she and Ethan met under the autumn trees.',
  'Every Sunday there were two coffees on the table.',
  'Ethan waits at the airport gate, suitcase in hand.',
  'A quiet end... an Instagram logo appears, capturing the bittersweet moment.',
], [{ url: 'https://v3b.fal.media/files/b/emma.jpg', tipo: 'humano', descricao: 'Emma' }])
const CASO_F40 = blocosAntes([
  'A tech chief returns to lead his company with a salary of one dollar.',
  'He gave up millions in stock awards.',
  'The company faces scrutiny over chip exports.',
  'Regulators tightened the rules on sales abroad.',
  'The story is far from over.',
], [])
const CASO_B65 = blocosAntes([
  'Under a crescent moon, a young man walks to the old mosque.',
  'He opens a worn calendar of the lunar months.',
  'He reads quietly by the window as the sun sets.',
  'He closes the book and looks at the sky.',
  'Remember what is established, and follow for part two.',
], [])
const DESCRICAO = 'a man in his forties with short black hair, light stubble, navy blazer over a white shirt'
const descreverFalso = (resposta) => async () => ({ descricao: resposta, motivo: resposta ? 'ok' : 'sem_protagonista', usd: 0.0004, ms: 5 })
const fetchFalso = (conteudo) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(conteudo) } }], usage: { prompt_tokens: 800, completion_tokens: 40 } }) })

async function bateria(muts = {}) {
  const J = carrega(MOD_JUIZ, muts)
  const D = carrega(MOD_DESP, muts)
  const S = carrega(MOD_STYLE, muts)
  const rota = (() => { const s = fs.readFileSync(MOD_ROUTE, 'utf8').replace(/\r\n/g, '\n'); return muts[MOD_ROUTE] ? muts[MOD_ROUTE](s) : s })()
  const r = {}
  // J1 — 4af81525: G2 entra em todo bloco, a rubrica sai do plano e da fala do bloco, o resto fica
  const v4 = await J.juizDoMultiBloco1112({ blocos: CASO_4AF, estiloVisual: ESTILO, temReferencia: true, descrever: descreverFalso(null) })
  r.J0_antes_tinha_os_defeitos = CASO_4AF.every((b) => !b.prompt.includes('No on-screen text')) && CASO_4AF.some((b) => /logo appears/i.test(b.prompt))
  r.J1_g2_em_todo_bloco = !!v4 && v4.prompts.every((p) => p.includes('No dialogue. No on-screen text, no white text boxes, no subtitles.')) && v4.consertos.filter((c) => c.tipo === 'texto_na_tela').length === CASO_4AF.length
  r.J2_rubrica_fora = !!v4 && !v4.prompts.some((p) => /logo appears/i.test(p)) && !v4.narracoes.some((t) => /logo appears/i.test(t)) && v4.prompts.some((p) => /A quiet end/.test(p)) && v4.falhas.some((f) => f.tipo === 'rubrica')
  r.J3_so_acrescenta = !!v4 && v4.prompts.every((p, i) => p.split('\n').length === CASO_4AF[i].prompt.split('\n').length && p.split('\n')[0].startsWith(CASO_4AF[i].prompt.split('\n')[0].replace(/\s+$/, '')))
  r.J4_com_referencia_nao_pergunta = !!v4 && v4.protagonista === null && v4.motivoProtagonista === 'com_referencia' && !v4.prompts.some((p) => p.includes(J.MARCA_PROTAGONISTA_1112))
  // J5 — f40a5486 / b6513e02: sem referência, o MESMO protagonista descrito em todo bloco
  const vf = await J.juizDoMultiBloco1112({ blocos: CASO_F40, estiloVisual: ESTILO, temReferencia: false, descrever: descreverFalso(DESCRICAO) })
  const vb = await J.juizDoMultiBloco1112({ blocos: CASO_B65, estiloVisual: ESTILO, temReferencia: false, descrever: descreverFalso(DESCRICAO) })
  r.J5_mesmo_homem_em_todo_bloco = [vf, vb].every((v) => !!v && v.prompts.every((p) => p.split('\n')[0].includes(`${J.MARCA_PROTAGONISTA_1112} ${DESCRICAO}.`)) && v.consertos.filter((c) => c.tipo === 'personagem').length === 3)
  // J6 — montagem sem protagonista: nada de personagem; e o modelo nunca é chamado com referência
  const vm = await J.juizDoMultiBloco1112({ blocos: CASO_F40, estiloVisual: ESTILO, temReferencia: false, descrever: descreverFalso(null) })
  r.J6_sem_protagonista_nao_inventa = !!vm && !vm.prompts.some((p) => p.includes(J.MARCA_PROTAGONISTA_1112))
  // J7 — fecho e estilo: o último bloco sem fecho e um bloco sem STYLE são consertados; o bloco certo fica byte a byte
  const semFecho = CASO_F40.map((b, i) => (i === CASO_F40.length - 1 ? { ...b, prompt: b.prompt.replace(/ ?Final shot of the whole film[^\n]*?opening scene\./, '') } : b))
  const semEstilo = CASO_F40.map((b, i) => (i === 1 ? { ...b, prompt: b.prompt.replace(`STYLE: ${ESTILO}`, 'STYLE: x') } : b))
  const v7a = J.julgarEConsertarBlocos1112({ blocos: semFecho, estiloVisual: ESTILO, temReferencia: false, protagonista: null })
  const v7b = J.julgarEConsertarBlocos1112({ blocos: semEstilo, estiloVisual: ESTILO, temReferencia: false, protagonista: null })
  r.J7_fecho_e_estilo = !/Final shot of the whole film/.test(semFecho[2].prompt) && /Final shot of the whole film/.test(v7a.prompts[2]) && v7a.falhas.some((f) => f.tipo === 'fecho' && f.bloco === 2) &&
    v7b.falhas.some((f) => f.tipo === 'estilo' && f.bloco === 1) && v7b.prompts[1].includes(`STYLE: ${ESTILO}.`) && !v7b.falhas.some((f) => f.tipo === 'estilo' && f.bloco !== 1)
  // J8 — plano já certo: aprovado e intocado
  const certo = v4.prompts.map((p, i) => ({ prompt: p, narracaoDoBloco: v4.narracoes[i] }))
  const v8 = J.julgarEConsertarBlocos1112({ blocos: certo, estiloVisual: ESTILO, temReferencia: true, protagonista: null })
  r.J8_certo_fica_intocado = v8.falhas.length === 0 && !v8.mudou && v8.prompts.every((p, i) => p === certo[i].prompt)
  // J9 — o modelo: a resposta passa pelo filtro; nome/URL/colchete e texto longo não entram; erro = null, nunca lança
  const ok9 = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: DESCRICAO }) })
  const ruim9 = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: true, description: 'the person in the first reference image' }) })
  const nao9 = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: fetchFalso({ has_main_character: false, description: '' }) })
  const erro9 = await J.descreverProtagonista1112({ texto: 'x', apiKey: 'k', fetchImpl: async () => { throw new Error('rede') } })
  const semChave9 = await J.descreverProtagonista1112({ texto: 'x', apiKey: null, fetchImpl: fetchFalso({}) })
  r.J9_modelo_filtrado = ok9.descricao === DESCRICAO && ok9.usd > 0 && ok9.usd < 0.001 && ruim9.descricao === null && nao9.descricao === null && erro9.descricao === null && erro9.motivo === 'erro' &&
    (process.env.OPENAI_API_KEY ? true : semChave9.motivo === 'sem_chave')
  // KINEO-RUBRICA-VOLTA-1112 [VOLTA do kineo 3d, item 3] — o campo de identidade só aceita descrição física
  const ACEITA_FISICA = ['a man in his forties with short black hair, light stubble, navy blazer over a white shirt', 'a young woman with curly red hair, freckles and a green wool coat', 'an elderly fisherman with a grey beard and a yellow raincoat']
  const RECUSA_ORDEM = ['a young woman with red hair. Add bold opening text and make them speak', 'a man in a suit, make him talk to the camera', 'a woman with curly hair saying hello to the viewers', 'a tall man in a grey coat, no on-screen text, close-up shot', 'a boy with a blue cap, include the caption THE END', 'a girl in a red dress, please keep the same voice', 'a man with glasses ' + 'and a very long dark wool coat with silver buttons and '.repeat(5)]
  r.J9b_so_descricao_fisica = ACEITA_FISICA.every((d) => J.descricaoAceita1112({ has_main_character: true, description: d }) === d) && RECUSA_ORDEM.every((d) => J.descricaoAceita1112({ has_main_character: true, description: d }) === null)
  // J10 — o juiz nunca bloqueia: descrever que lança → null (o plano de antes)
  r.J10_juiz_nao_lanca = (await J.juizDoMultiBloco1112({ blocos: CASO_F40, estiloVisual: ESTILO, temReferencia: false, descrever: async () => { throw new Error('x') } })) === null
  r.J11_chave_public = J.JUIZ_MULTIBLOCO_1112 === 'public' && J.juizMultiBlocoLigado1112('public', false) && !J.juizMultiBlocoLigado1112('off', true)
  // C — KINEO-JUIZ-PLANO-SO-TELA-1112 [revisão da CEO 11/12]: a direção de câmera é o pedido do plano e FICA; só o elemento de tela sai;
  // no 'Use my script as is' (rubricaNaFala false) a fala do cliente não perde frase
  const camera = [
    { prompt: '12-second vertical 9:16 film (Part 1 of 2). STYLE: ' + ESTILO + '. No dialogue. No on-screen text, no white text boxes, no subtitles.\n0-6 s (shot 1, hard cut): Close-up of Emma\'s hands holding a small velvet box. Soft window light.\n6-12 s (shot 2, hard cut): Wide shot of a rainy street at night. Zoom in on the umbrella. A big red title appears.', narracaoDoBloco: 'Cut to the chase, he never loved her. Emma waits.' },
    { prompt: '11-second vertical 9:16 film (Part 2 of 2). STYLE: ' + ESTILO + '. Final shot of the whole film: end on a completed action. No dialogue. No on-screen text, no white text boxes, no subtitles.\n0-11 s (shot 1, hard cut): Cut to Emma running toward the gate. Tracking shot of Ethan with a suitcase.', narracaoDoBloco: 'She runs to the gate. Fade to black.' /* KINEO-RUBRICA-ESTREITA-1112: 'Cut to the chase…' deixou de ser rubrica (é história); 'Fade to black.' ainda é, e no texto literal do cliente FICA — é o que o M17 precisa derrubar */ },
  ]
  const vc = J.julgarEConsertarBlocos1112({ blocos: camera, estiloVisual: ESTILO, temReferencia: false, protagonista: null, rubricaNaFala: false })
  r.C1_camera_fica_no_plano = ['Close-up of Emma\'s hands holding a small velvet box.', 'Wide shot of a rainy street at night.', 'Zoom in on the umbrella.', 'Cut to Emma running toward the gate.', 'Tracking shot of Ethan with a suitcase.'].every((x) => vc.prompts.join('\n').includes(x))
  r.C2_so_a_tela_sai_do_plano = !/title appears/i.test(vc.prompts.join('\n')) && vc.consertos.some((c) => c.tipo === 'rubrica' && c.bloco === 0) && !vc.consertos.some((c) => c.tipo === 'rubrica' && c.bloco === 1)
  r.C3_fala_do_cliente_intocada = vc.narracoes[0] === camera[0].narracaoDoBloco && vc.narracoes[1] === camera[1].narracaoDoBloco
  r.C4_rota_passa_o_modo_do_roteiro = rota.includes('const v = await juizDoMultiBloco1112({ ...e, casaExata: casaExata0212, rubricaNaFala: rubricaLigada1112Rota })')
  // D1 — o despacho manda ao Gemini o pedido revisado; juiz que lança ou devolve null = o plano de antes; sempre despacha
  const despacha = async (revisar) => {
    const enviados = []
    const res = await D.despacharOmniMultiBloco0612({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas: cenas(['A tech chief returns to lead his company with a salary of one dollar.', 'He gave up millions in stock awards.', 'The company faces scrutiny over chip exports.', 'Regulators tightened the rules on sales abroad.', 'The story is far from over.']), narracaoCompleta: 'A tech chief returns to lead his company with a salary of one dollar. He gave up millions in stock awards. The company faces scrutiny over chip exports. Regulators tightened the rules on sales abroad. The story is far from over.', estiloVisual: ESTILO, referencias: [], guias0812: true, submit: async (input, model) => { enviados.push(String(input.prompt)); return { requestId: `r${enviados.length}`, model } }, ...(revisar ? { revisarBlocos1112: revisar } : {}) })
    return { res, enviados }
  }
  const sem = await despacha(null)
  const com = await despacha(async (e) => { const v = await J.juizDoMultiBloco1112({ ...e, descrever: descreverFalso(DESCRICAO) }); return v && v.mudou ? { prompts: v.prompts, narracoes: v.narracoes } : null })
  const lanca = await despacha(async () => { throw new Error('juiz caiu') })
  r.D1_despacho_usa_o_revisado = sem.res?.ok && com.res?.ok && com.enviados.length === sem.enviados.length && com.enviados.every((p) => p.includes(J.MARCA_PROTAGONISTA_1112)) && !sem.enviados.some((p) => p.includes(J.MARCA_PROTAGONISTA_1112)) && com.res.prompts.every((p) => p.includes(J.MARCA_PROTAGONISTA_1112))
  r.D2_juiz_que_cai_nao_segura = lanca.res?.ok === true && JSON.stringify(lanca.enviados) === JSON.stringify(sem.enviados)
  // R — a rota: os dois despachos do multibloco recebem o juiz; o evento é gravado
  const iDef = rota.indexOf('const revisarBlocos1112 = async (e: { blocos: Array<{ prompt: string; narracaoDoBloco: string }>; estiloVisual: string | null; temReferencia: boolean; planoDoStill?: string | null; paraLer?: { blocos: Array<{ prompt: string; narracaoDoBloco: string }>; planoDoStill: string | null } }) => {') // reancorado KINEO-PROTAGONISTA-VOLTA-1112 e KINEO-PLANO-DO-GEMINI-2612
  const iFala = rota.indexOf('despachoFalaLongaAssinante0712 = await despacharOmniMultiBloco0612({')
  const iVia = rota.indexOf('modo: viaMultiBloco0612.modoDespacho,')
  r.R1_rota_liga_o_juiz = iDef > 0 && iFala > iDef && rota.slice(iFala, iFala + 600).includes('revisarBlocos1112, // KINEO-JUIZ-MULTIBLOCO-1112') && iVia > iDef && rota.slice(iVia, iVia + 600).includes('revisarBlocos1112, // KINEO-JUIZ-MULTIBLOCO-1112') &&
    rota.includes('void writeServerEvent({ name: JUIZ_MULTIBLOCO_EVENTO_1112,') && rota.includes("from '@/lib/cinematic/juizMultiBloco1112'")
  // L — a régua do look: "Roblox-style" e "low-poly" são desenho; "kids playing Roblox" continua história fotorreal
  r.L1_roblox_e_desenho = ['a Roblox-style short', 'Create a ninety-second Roblox-style animated short', 'blocky humanoid characters in a city', 'a low-poly 3D world', 'a voxel village'].every((t) => S.deriveStyleAnchor(t, '', undefined).look === 'animated3d') &&
    ['two kids playing Roblox in the living room', 'a woman drinks coffee in a cafe'].every((t) => S.deriveStyleAnchor(t, '', undefined).look === 'photoreal')
  return r
}

const troca = (rel, de, para) => ({ [rel]: (s) => { if (s.split(de).length !== 2) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.replace(de, para) } })
const MUTANTES = {
  M1_chave_off: troca(MOD_JUIZ, "export const JUIZ_MULTIBLOCO_1112: ModoJuizMultiBloco1112 = 'public'", "export const JUIZ_MULTIBLOCO_1112: ModoJuizMultiBloco1112 = 'off'"),
  M2_sem_g2: troca(MOD_JUIZ, "if (OMNI_SEM_DIALOGO_E_CAIXA_0812 !== 'off' && !bloco.prompt.includes(", "if (false && !bloco.prompt.includes("),
  M3_rubrica_fica: troca(MOD_JUIZ, '      planos = limpos.map((p) => p.plano)\n', ''),
  M4_protagonista_nao_entra: troca(MOD_JUIZ, '    } else if (protagonista && !bloco.prompt.includes(MARCA_PROTAGONISTA_1112)) {', '    } else if (false) {'),
  M5_sem_fecho: troca(MOD_JUIZ, "if (n > 1 && i === n - 1 && !/Final shot of the whole film/i.test(bloco.prompt))", 'if (false)'),
  M6_sem_estilo: troca(MOD_JUIZ, "if (estilo && !bloco.prompt.toLowerCase().includes(trechoDoEstilo(estilo)))", 'if (false)'),
  M7_pergunta_com_referencia: troca(MOD_JUIZ, 'if (!args.temReferencia && args.blocos.length > 1) {', 'if (args.blocos.length > 1) {'),
  M8_filtro_aceita_tudo: troca(MOD_JUIZ, "  if (/[<>@\\[\\]]|reference image|https?:/i.test(d)) return null\n", ''),
  M19_identidade_aceita_ordem: troca(MOD_JUIZ, '  if (DESCRICAO_NAO_FISICA_1112.test(d)) return null\n', ''),
  M20_identidade_sem_teto: troca(MOD_JUIZ, "  if (d.split(/\\s+/).length > 32 || d.length > 220) return null\n", ''),
  M21_identidade_sem_fala: troca(MOD_JUIZ, '|speak|speaks|speaking|talk|talks|talking|say|says|saying|said|', '|'),
  M9_juiz_lanca: troca(MOD_JUIZ, '  } catch {\n    return null\n  }\n}\n', '  } catch (e) {\n    throw e\n  }\n}\n'),
  M10_despacho_ignora: troca(MOD_DESP, 'b.input = { ...b.input, prompt: reviewedPrompt(b, escritaDoJuiz1112[i].prompt, verified) }', 'void rev'), // Skip the reviewed visual prompt, leaving narration and all other guards intact.
  M11_despacho_sem_rede: troca(MOD_DESP, '    } catch { /* o juiz nunca derruba o despacho */ }', '    } finally { /* sem rede */ }'),
  M12_rota_fala_longa_sem_juiz: troca(MOD_ROUTE, '          guias0812: guiasOmniMultiBloco1112, // KINEO-LONGO-JA-1112 G7 — este despacho não passava o campo\n          revisarBlocos1112, // KINEO-JUIZ-MULTIBLOCO-1112\n', '          guias0812: guiasOmniMultiBloco1112, // KINEO-LONGO-JA-1112 G7 — este despacho não passava o campo\n'),
  M13_rota_sem_evento: troca(MOD_ROUTE, 'void writeServerEvent({ name: JUIZ_MULTIBLOCO_EVENTO_1112,', 'void Promise.resolve({ name: JUIZ_MULTIBLOCO_EVENTO_1112,'),
  M16_camera_sai_do_plano: troca(MOD_JUIZ, '  const ficam = frases.filter((f) => !ehRubricaDeTela1112(f))\n', '  const ficam = frases.filter((f) => !ehRubricaDeTela1112(f) && !/^(?:close-?up|wide shot|tracking shot|cut|zoom)\\b/i.test(f))\n'),
  M17_fala_do_cliente_perde_frase: troca(MOD_JUIZ, '    const r = e.rubricaNaFala === false ? { texto: narracao, removidas: [] as string[] } : falaSemRubrica1112(narracao)', '    const r = falaSemRubrica1112(narracao)'),
  M18_rota_sem_o_modo: troca(MOD_ROUTE, 'casaExata: casaExata0212, rubricaNaFala: rubricaLigada1112Rota })', 'casaExata: casaExata0212 })'),
  // KINEO-ESTILO-BLOCOS-2412: o mesmo pedido passou a ter duas réguas; sem as duas, o look cai
  M14_sem_roblox: { [MOD_STYLE]: (s) => { const de = [['  /\\b(?:roblox|minecraft|lego)[- ]style\\b|', '  /\\bnuncacasa1112\\b|'], ["...(ESTILO_BLOCOS_2412 === 'public' ? PEDE_BLOCOS_2412 : [])", '']]; for (const [a, b] of de) { if (s.split(a).length !== 2) throw new Error('âncora do mutante ausente: ' + a.slice(0, 70)); s = s.replace(a, b) } return s } },
  M15_roblox_solto: troca(MOD_STYLE, '  /\\b(?:roblox|minecraft|lego)[- ]style\\b|', '  /\\b(?:roblox|minecraft|lego)\\b|'),
}

console.log('KINEO-JUIZ-MULTIBLOCO-1112 — base')
const base = await bateria()
for (const [k, v] of Object.entries(base)) checa(k, v === true)
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let morreu
  try { const r = await bateria(muts); morreu = Object.values(r).some((v) => v !== true) } catch (e) { morreu = !/âncora do mutante ausente/.test(String(e?.message)); if (!morreu) console.log('  ' + e.message) }
  if (morreu) mortos++
  checa(`${nome} morre`, morreu)
}
console.log(`\nResumo test-juiz-multibloco-1112: ${ok} ok, ${falhas.length} falha(s) · mutantes mortos ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(' | ')); process.exit(1) }
