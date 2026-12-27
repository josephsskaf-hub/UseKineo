// KINEO-CENA-COM-ACAO-1112 — guardião offline do conserto A do 5,0 [CEO 11/12 19:40]. Caso real: filme 34d687f4 (Kids Cartoon,
// Leo, 35 s, 3 blocos), com o poema do roteiro como foi (sem ponto final no fim). As ações das cenas são reconstruídas.
// (i) ficha da frente encurta antes do vínculo, e nunca a ação; com o Leo e com um prefixo genérico longo (sem Kids Cartoon).
// (ii) o plano final termina na última palavra do roteiro ("unloaded" e "breathe or to pray").
// (iii) o juiz acha e conserta 'cena_sem_acao' e o evento diz bloco, palavras e se consertou.
// 'off' = a base byte a byte (git show). Zero rede, zero gasto.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { withPhotoInstruction } from './test-support/photo-instruction-1812.mjs'

const BASE = '36566e0f0e1b657cd490a69ba129f5a0d31fde32' // as duas chaves de cenaComAcao1112 em 'off' = a escrita v3, de que o ramo nasce
let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD_CENA = 'lib/cinematic/cenaComAcao1112.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const MOD_LONGO = 'lib/cinematic/omniLongoContinuidade0912.ts'
const MOD_JUIZ = 'lib/cinematic/juizMultiBloco1112.ts'
const MOD_KIDS = 'lib/kidsCartoon/kidsCartoon.ts'
const MOD_ROUTE = 'app/api/generate-video-cinematic/route.ts'
// Congele apenas as provas históricas. Nenhuma divergência de git show
// pode cair silenciosamente no código atual. O teste vivo usa uma segunda
// referência, com as chamadas das chaves substituídas por false no consumidor.
const ENTREGA = 'cfb649c53a704a4649f919c6d836f2bd281bdda5'
const cacheHistorico = new Map()
const historico = (rev, rel) => {
  const chave = rev + ':' + rel
  if (!cacheHistorico.has(chave)) {
    const raw = execFileSync('git', ['show', chave], { encoding: 'utf8', maxBuffer: 64 << 20 })
    cacheHistorico.set(chave, raw.replace(/\r\n/g, '\n'))
  }
  return cacheHistorico.get(chave)
}
const cortaChamadas = (nome, total) => (t) => {
  const chamada = nome + '()'
  if (t.split(chamada).length !== total + 1) throw Error('Mudou o consumidor de ' + nome)
  return t.split(chamada).join('false')
}
const SEM_CAMINHO = {
  [MOD_MULTI]: cortaChamadas('cenaComAcaoLigada1112', 2),
  [MOD_LONGO]: cortaChamadas('fimFilmavelLigado1112', 2),
  [MOD_JUIZ]: cortaChamadas('cenaComAcaoLigada1112', 1),
}
const carrega = (alvo, muts = {}, rev = null) => createOfflineLoader({
  globals: { AbortController, setTimeout, clearTimeout },
  source: (rel, text) => {
    const t = rev ? historico(rev, rel) : text.replace(/\r\n/g, '\n')
    return muts[rel] ? muts[rel](t) : t
  },
})(alvo)
const troca = (de, para) => (t) => {
  const n = t.split(de).length - 1
  if (n !== 1) throw new Error(`âncora do mutante achada ${n}x: ${de.slice(0, 70)}`)
  return t.split(de).join(para)
}
// as duas chaves do módulo desligadas (a do plano final, commit anterior, e a desta peça): o montador volta a ser a base
const DESLIGA = { [MOD_CENA]: (t) => troca("export const CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'public'", "export const CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'off'")(troca("export const FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'public'", "export const FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'off'")(t)) }
const cps = (s) => Array.from(String(s)).length
const corpoDe = (linha) => String(linha).replace(/^\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\s*\([^)]*\):\s*/, '')
const planosDe = (prompt) => String(prompt).split('\n').filter((l) => /^\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\s*\(/.test(l))

// ── o caso real: o poema como foi ao motor (sem ponto final no fim) ──
const POEMA = 'Twas a week (more or less) before Christmas and panic set in Momma knew that the baking prep had to begin There was butter to buy, nuts and chocolate in bulk and to bring it inside she would need that great hulk. So Pops would play chauffeur, cart pusher and bank and Momma would lead him, sometimes with a yank The aisles would be crowded with people in need and yet most were friendly, like brothers indeed When supplies are unloaded but not put away Momma takes just a moment, to breathe or to pray'
const VERSOS = [
  'Twas a week (more or less) before Christmas and panic set in Momma knew that the baking prep had to begin',
  'There was butter to buy, nuts and chocolate in bulk and to bring it inside she would need that great hulk.',
  'So Pops would play chauffeur, cart pusher and bank and Momma would lead him, sometimes with a yank The aisles would be crowded with people in need and yet most were friendly, like brothers indeed',
  'When supplies are unloaded but not put away Momma takes just a moment, to breathe or to pray',
]
const ACOES = [
  'Momma studies a long baking list at the kitchen counter a week before Christmas, flour bags and empty cookie jars around her.',
  'Momma lists butter, nuts and chocolate on a notepad while Pops jingles the car keys by the front door.',
  'Pops pushes an overflowing shopping cart down a crowded supermarket aisle as Momma tugs his sleeve toward the shelves.',
  'Back home, grocery bags sit unloaded on the kitchen table and Momma pauses with closed eyes for a quiet breath.',
]
const MARCAS = ['baking list', 'notepad', 'shopping cart', 'grocery bags']

const K = carrega(MOD_KIDS)
const LEO = K.KIDS_CHARACTERS ? K.KIDS_CHARACTERS.find((c) => c.id === 'leo') : null
const REFS_LEO = [
  { url: 'https://v3b.fal.media/files/b/leo.png', tipo: 'humano', descricao: 'Leo' },
  { url: 'https://v3b.fal.media/files/b/momma.jpg', tipo: 'humano', descricao: 'Momma' },
]
// o formato do pedido real: estilo, o prefixo do Kids Cartoon (prefixoDoProtagonista) e a ação
const cenasLeo = () => ACOES.map((a, i) => ({ prompt: `3D animated film. ${K.prefixoDoProtagonista(LEO)}${a} Mouth closed, no speaking.`, voiceover: VERSOS[i], seconds: 9 }))
const monta = (MB, cenas, narracao, refs) => MB.montarBlocosOmni0612({
  modo: 'public', casaExata: false, guias0812: true, modosGuias0812: { g1: 'public' }, segundosAlvo: 35, aspecto: '9:16',
  narracaoCompleta: narracao, estiloVisual: null, referencias: refs, cenas,
})

// ── prefixo genérico longo (não é Kids Cartoon) ──
const FICHA_MARA = 'Hero of the film, always the same person: Captain Mara Ellison, a 45-year-old weathered sea captain with silver-streaked auburn hair tied back, a deep scar across her left eyebrow, piercing grey eyes, a long navy wool coat with brass buttons, fingerless leather gloves, a silver pocket watch on a chain, a coiled rope over one shoulder and salt-stained knee-high black boots.'
const VERSOS_MARA = [
  'The storm rolled in faster than anyone on the island expected that night.',
  'Mara climbed the lighthouse stairs with a lantern swinging in her hand.',
  'At the top she found the great lamp dark and the keeper gone.',
  'She lit the wick herself and the beam swept out over the black water.',
]
const ACOES_MARA = [
  'Black storm clouds roll over a rocky island harbor as fishing boats strain against their ropes in crashing waves.',
  'She climbs a narrow spiral staircase inside an old stone lighthouse, a brass lantern swinging in her gloved hand.',
  'At the lamp room she finds the giant lens dark, an empty chair and a cold mug of tea beside the keeper logbook.',
  'She strikes a match and lights the wick, and the lighthouse beam sweeps across the stormy black sea.',
]
const MARCAS_MARA = ['storm clouds', 'spiral staircase', 'lamp room', 'strikes a match']
const cenasMara = () => ACOES_MARA.map((a, i) => ({ prompt: `Photoreal film. ${FICHA_MARA} ${a} Mouth closed, no speaking.`, voiceover: VERSOS_MARA[i], seconds: 9 }))
const REFS_MARA = [{ url: 'https://v3b.fal.media/files/b/mara.jpg', tipo: 'humano', descricao: 'Mara Ellison' }]

// ── o que o juiz recebeu no filme real (planos do pedido, reconstruídos do claim; a fala do bloco é o poema) ──
const VINC2 = 'Both Leo (the person in the first reference image) and Momma (the person in the second reference image) clearly visible together in the foreground performing the action.'
const FICHA_LEO_REAL = 'Main character in the foreground of this shot, clearly visible and doing the action: Leo, a cheerful 5-year-old boy 3D cartoon character with curly brown hair, big round green eyes, rosy cheeks, a bright yellow raincoat over a blue striped shirt and red rubber boots.'
const BLOCOS_REAIS = [
  { prompt: `3D animated film, one continuous Part 1 of 3.\n0-12 s (shot 1, hard cut): 3D animated film. ${FICHA_LEO_REAL} ${VINC2} Mouth closed, no speaking.`,
    narracaoDoBloco: 'Twas a week (more or less) before Christmas and panic set in Momma knew that the baking prep had to begin There was butter to buy, nuts and chocolate in bulk and to bring it inside she would need that great hulk.' },
  { prompt: `3D animated film, one continuous Part 2 of 3.\n0-4 s (shot 1, hard cut): 3D animated film. Main character in the foreground of this shot, clearly visible and doing the action: Leo, a cheerful 5-year-old boy 3D cartoon character with curly brown hair, big round green eyes, rosy cheeks, a bright yellow raincoat over a blue striped shirt and red rubber boots. Any animal or other character in this scene is secondary, no readable text, letters, numbers, labels or signage. Leo (the person in the first reference image) clearly visible in the foreground. Mouth closed, no speaking.\n4-12 s (shot 2, hard cut): 3D animated film. Extreme close-up on a telling detail of the subject. Main character in the foreground of this shot, clearly visible and doing the action: Leo, a cheerful 5-year-old boy 3D cartoon character with curly brown hair, big round green eyes, rosy cheeks, no readable text, letters, numbers, labels or. ${VINC2} Mouth closed, no speaking.`,
    narracaoDoBloco: 'So Pops would play chauffeur, cart pusher and bank and Momma would lead him, sometimes with a yank The aisles would be crowded with people in need and yet most were friendly, like brothers indeed' },
  { prompt: `3D animated film, one continuous Part 3 of 3.\n0-11 s (shot 1, hard cut): 3D animated film. Final shot, medium-wide framing so the whole action and its object are visible: When supplies are unloaded but not put away Momma takes just a moment, to breathe or to pray. ${VINC2} Mouth closed, no speaking.`,
    narracaoDoBloco: 'When supplies are unloaded but not put away Momma takes just a moment, to breathe or to pray' },
]
// planos com ação (dos filmes de 11/12, reconstruídos): o juiz não pode acusar nenhum
const BLOCOS_COM_ACAO = [
  { prompt: 'Photoreal film, Part 1 of 2.\n0-6 s (shot 1, hard cut): Photoreal film. Depict this exact action and setting: A tech chief returns to lead his company with a salary of one dollar. Mouth closed, no speaking.\n6-12 s (shot 2, hard cut): Photoreal film. Depict this exact action and setting: Fresh start? Bigger crisis? Unfolding... Mouth closed, no speaking.', narracaoDoBloco: 'A tech chief returns to lead his company with a salary of one dollar. Fresh start? Bigger crisis? Unfolding...' },
  { prompt: 'Photoreal film, Part 2 of 2.\n0-4 s (shot 1, hard cut): Photoreal film. Medium shot, subject centered and clearly readable. Place: the airport. A close-up of Emma, her eyes reflecting sadness as she sips coffee, a blue velvet box resting beside her on the table. no readable text, letters, numbers, labels or signage anywhere in the frame. Identity: Emma, a woman in her early thirties with messy brown hair and freckles. Emma (<IMAGE_REF_0>) clearly visible in the foreground. Mouth closed, no speaking.\n4-8 s (shot 2, hard cut): Photoreal film. Everyone shown has the natural features of Muslim people. A close-up of a fasting calendar with dates marked, showing anticipation for upcoming fasts. photorealistic, ultra-detailed, dramatic cinematic lighting, smooth camera motion, no readable text, letters, numbers, labels or signage. Mouth closed, no speaking.\n8-11 s (shot 3, hard cut): Photoreal film. Depict this exact action and setting: Ethan, at the airport, suitcase in hand... Mouth closed, no speaking.', narracaoDoBloco: 'Emma sips coffee at the airport. A fasting calendar waits. Ethan, at the airport, suitcase in hand...' },
]

// Compare a interface atual inteira e confira separadamente a instrução
// fotográfica em cada bloco. Há instruções novas depois da nota de 18/12.
const mesmosPrompts = (a, b, fotos = 0) => {
  const lista = p => p.blocos.map(x => x.input.prompt)
  const texto = lista(a)
  const nota = withPhotoInstruction('\n', fotos).trim()
  return texto.length > 0 && JSON.stringify(texto) === JSON.stringify(lista(b)) &&
    (!fotos || texto.every(t => t.split('\n')[0].split(nota).length === 2))
}
// Reproduz o par exato de 11/12 antes de alterações independentes de câmera,
// memória visual e fotografia. Os mutantes continuam rodando no código atual.
const MBhistorico = carrega(MOD_MULTI, DESLIGA, ENTREGA)
const MBantes = carrega(MOD_MULTI, {}, BASE)
const MBreferencia = carrega(MOD_MULTI, SEM_CAMINHO)

async function bateria(muts = {}) {
  const C = carrega(MOD_CENA, muts)
  const MB = carrega(MOD_MULTI, muts)
  const L = carrega(MOD_LONGO, muts)
  const J = carrega(MOD_JUIZ, muts)
  const MBoff = carrega(MOD_MULTI, { ...muts, ...DESLIGA })
  const rota = (() => { const s = fs.readFileSync(MOD_ROUTE, 'utf8').replace(/\r\n/g, '\n'); return muts[MOD_ROUTE] ? muts[MOD_ROUTE](s) : s })()
  const r = {}

  // ── (i) Leo ──
  const pLeo = monta(MB, cenasLeo(), POEMA, REFS_LEO)
  const pLeoOff = monta(MBoff, cenasLeo(), POEMA, REFS_LEO)
  const planosLeo = pLeo.blocos.flatMap((b) => planosDe(b.input.prompt))
  const planosLeoOff = pLeoOff.blocos.flatMap((b) => planosDe(b.input.prompt))
  // só nos planos (o cabeçalho do bloco resume a ação anterior e não conta)
  const todoLeo = planosLeo.join('\n')
  const todoLeoOff = planosLeoOff.join('\n')
  r.C0_off_reproduz_o_defeito = MARCAS.filter((m) => todoLeoOff.includes(m)).length <= 1 && !/unloaded/.test(planosLeoOff[planosLeoOff.length - 1] ?? '')
  r.C1_toda_acao_chega_ao_motor = MARCAS.every((m) => todoLeo.includes(m))
  r.C2_todo_plano_tem_cena = planosLeo.length > 0 && planosLeo.every((l) => C.palavrasDeCena1112(corpoDe(l)).length >= C.MIN_PALAVRAS_DE_CENA_1112)
  r.C3_teto_de_512 = planosLeo.every((l) => cps(corpoDe(l)) <= 512)
  r.C4_leo_nome_e_traco = planosLeo.filter((l) => !/Final shot/.test(l)).every((l) => l.includes('Leo (bright yellow raincoat)')) && !planosLeo.some((l) => l.includes('curly brown hair, big round green eyes'))
  r.C4b_vinculo_da_referencia_fica = planosLeo.every((l) => /first reference image/.test(l) && /clearly visible/.test(l) && /Mouth closed, no speaking\.$/.test(l))
  // ── (ii) o fim do roteiro ──
  const finalLeo = planosLeo[planosLeo.length - 1] ?? ''
  r.C5_final_termina_no_roteiro = /Final shot/.test(finalLeo) && /\bunloaded\b/.test(finalLeo) && /breathe or to pray\./.test(finalLeo) && cps(corpoDe(finalLeo)) <= 512
  r.C15_final_cauda_curta_e_acao_da_cena = /visible: When supplies are unloaded/.test(finalLeo) && !/brothers/.test(finalLeo) && finalLeo.includes('grocery bags sit unloaded on the kitchen table')
  r.C5b_final_off_tinha_a_cabeca = /So Pops would play chauffeur/.test(planosLeoOff[planosLeoOff.length - 1] ?? '') || !/unloaded/.test(planosLeoOff[planosLeoOff.length - 1] ?? '')
  // sem referência (sem vínculo no fim) o teto da frase é maior; a cauda continua curta para caber a ação da última cena
  const planosSemRef = monta(MB, cenasLeo(), POEMA, []).blocos.flatMap((b) => planosDe(b.input.prompt))
  const finalSemRef = planosSemRef[planosSemRef.length - 1] ?? ''
  r.C15b_sem_ref_cauda_curta = /visible: When supplies are unloaded/.test(finalSemRef) && /breathe or to pray\./.test(finalSemRef) && !/brothers/.test(finalSemRef) && finalSemRef.includes('grocery bags')
  const cauda = C.caudaDaFrase1112(POEMA, 200)
  r.C5c_cauda_termina_na_ultima_palavra = /breathe or to pray\.$/.test(cauda) && cps(cauda) <= 200 && /^\p{Lu}/u.test(cauda) && C.caudaDaFrase1112('Short line here', 200) === 'Short line here.'
  // o plano que já tem a CABEÇA da última frase (e não o fim) é refeito com o fim
  const ultimaLonga = VERSOS.slice(2).join(' ')
  const comCabeca = `3D animated film. ${ultimaLonga.slice(0, 120)} ${VINC2} Mouth closed, no speaking.`
  const refeito = L.planoFinalComUltimaFrase0912(comCabeca, ultimaLonga, 512)
  r.C13_cabeca_nao_basta = /breathe or to pray\./.test(refeito) && /Final shot/.test(refeito) && cps(refeito) <= 512
  // frase curta e pontuada: o plano final como antes
  const curta = 'She lit the wick herself and the beam swept out over the black water.'
  const pfCurta = `Photoreal film. A lighthouse on a cliff at night. Mara (<IMAGE_REF_0>) clearly visible in the foreground. Mouth closed, no speaking.`
  const Loff = carrega(MOD_LONGO, { ...muts, ...DESLIGA })
  r.C12_frase_curta_igual_a_antes = L.planoFinalComUltimaFrase0912(pfCurta, curta, 512) === Loff.planoFinalComUltimaFrase0912(pfCurta, curta, 512)

  // ── (i) prefixo genérico, com e sem referência ──
  const narrMara = VERSOS_MARA.join(' ')
  for (const [nome, refs] of [['com_ref', REFS_MARA], ['sem_ref', []]]) {
    const p = monta(MB, cenasMara(), narrMara, refs)
    const pOff = monta(MBoff, cenasMara(), narrMara, refs)
    const planos = p.blocos.flatMap((b) => planosDe(b.input.prompt))
    const todo = planos.join('\n')
    const todoOff = pOff.blocos.flatMap((b) => planosDe(b.input.prompt)).join('\n')
    r[`C6_generico_${nome}_acao_chega`] = MARCAS_MARA.every((m) => todo.includes(m)) && MARCAS_MARA.filter((m) => todoOff.includes(m)).length < MARCAS_MARA.length
    r[`C6_generico_${nome}_nome_e_traco`] = planos.slice(0, -1).every((l) => l.includes('Captain Mara Ellison (long navy wool coat)')) && planos.every((l) => cps(corpoDe(l)) <= 512)
  }

  // ── a ordem do CEO: 1º a ficha, 2º o vínculo, nunca a ação ──
  const acaoLonga = 'Momma and Leo carry heavy paper grocery bags from the car trunk up the snowy porch steps, Pops holding the front door open with one foot while balancing three boxes of chocolate, a tin of butter cookies and a sack of walnuts, the porch light glowing warm.'
  const base1 = `3D animated film. ${FICHA_LEO_REAL} Any animal or other character in this scene is secondary, smaller and beside Leo, never replacing Leo. ${acaoLonga} Mouth closed, no speaking.`
  const v1 = MB.vincularReferenciasNoPlano0612(base1.replace('Leo,', 'Leo,').replace(/\s+/g, ' '), 'Momma and Leo carry the bags', REFS_LEO, true)
  r.C7_ficha_antes_e_acao_inteira = v1.includes(acaoLonga) && v1.includes('Leo (bright yellow raincoat)') && cps(v1) <= 512
  const acaoMedia = 'Momma and Leo carry heavy grocery bags from the car up the snowy porch steps while Pops holds the door.'
  const base2 = `3D animated film. ${FICHA_LEO_REAL} ${acaoMedia} Mouth closed, no speaking.`
  const v2 = MB.vincularReferenciasNoPlano0612(base2, 'Momma and Leo carry the bags', REFS_LEO, true)
  r.C7b_so_a_ficha_quando_basta = v2.includes(acaoMedia) && /performing the action\./.test(v2) && /the person in the first reference image/.test(v2)
  r.C7c_vinculo_encurta_quando_a_ficha_nao_basta = /first reference image/.test(v1) && !/performing the action\./.test(v1) && !/the person in the first reference image/.test(v1)
  // o que já cabia: igual ao de antes, byte a byte
  const base3 = `Photoreal film. Leo and Momma bake cookies in a warm kitchen. Mouth closed, no speaking.`
  const MBoffMod = carrega(MOD_MULTI, { ...muts, ...DESLIGA })
  r.C8_o_que_cabe_fica_igual = MB.vincularReferenciasNoPlano0612(base3, 'Leo and Momma bake', REFS_LEO, true) === MBoffMod.vincularReferenciasNoPlano0612(base3, 'Leo and Momma bake', REFS_LEO, true)

  // ── (iii) o juiz ──
  const v = await J.juizDoMultiBloco1112({ blocos: BLOCOS_REAIS, estiloVisual: null, temReferencia: true, descrever: async () => ({ descricao: null, motivo: 'x', usd: 0, ms: 0 }) })
  const achados = v?.cenaSemAcao ?? []
  const chave = (a) => `${a.bloco}:${a.plano}`
  r.C10_acha_os_3_planos_sem_cena = !!v && ['0:0', '1:0', '1:1'].every((k) => achados.some((a) => chave(a) === k)) && !achados.some((a) => a.bloco === 2) && v.falhas.filter((f) => f.tipo === 'cena_sem_acao').length === 2
  r.C10b_conserta_com_o_trecho_certo = !!v && achados.every((a) => a.consertou && a.palavras < 3) && (() => {
    const b0 = planosDe(v.prompts[0])[0] ?? ''
    const b1 = planosDe(v.prompts[1])
    const acaoAntes = (l) => l.indexOf('Depict this exact action') >= 0 && l.indexOf('Depict this exact action') < l.indexOf('Main character')
    return /Depict this exact action and setting: .*(?:Christmas|Momma|baking)/.test(b0) && /yank|aisles|crowded|friendly|brothers/.test(b1[1] ?? '') && /chauffeur|Pops/.test(b1[0] ?? '')
      && !/brothers/.test(b1[0] ?? '') && !/So Pops/.test(b1[1] ?? '') && [b0, ...b1].every(acaoAntes)
  })()
  r.C10c_consertado_cabe_e_guarda_vinculo = !!v && [planosDe(v.prompts[0])[0], ...planosDe(v.prompts[1])].every((l) => cps(corpoDe(l)) <= 512 && /clearly visible/.test(l) && /Mouth closed, no speaking\.$/.test(l) && C.palavrasDeCena1112(corpoDe(l)).length >= 3)
  r.C10d_bloco_final_intocado_pelo_check = !!v && planosDe(v.prompts[2])[0] === planosDe(BLOCOS_REAIS[2].prompt)[0]
  const vOk = await J.juizDoMultiBloco1112({ blocos: BLOCOS_COM_ACAO, estiloVisual: null, temReferencia: true, descrever: async () => ({ descricao: null, motivo: 'x', usd: 0, ms: 0 }) })
  r.C11_sem_alarme_falso = !!vOk && vOk.cenaSemAcao.length === 0 && !vOk.falhas.some((f) => f.tipo === 'cena_sem_acao')
  // ficha genérica sozinha no plano (sem referência): é plano sem cena
  const vMara = await J.juizDoMultiBloco1112({ blocos: [{ prompt: `Photoreal film, Part 1 of 1.\n0-8 s (shot 1, hard cut): Photoreal film. ${FICHA_MARA} Mouth closed, no speaking.`, narracaoDoBloco: VERSOS_MARA.slice(0, 2).join(' ') }], estiloVisual: null, temReferencia: false, descrever: async () => ({ descricao: null, motivo: 'x', usd: 0, ms: 0 }) })
  r.C10e_ficha_generica_nao_e_cena = !!vMara && vMara.cenaSemAcao.length === 1 && vMara.cenaSemAcao[0].consertou && /Depict this exact action and setting: The storm/.test(vMara.prompts[0])
  r.C14_evento_leva_o_numero = /cena_sem_acao: v\.cenaSemAcao \?\? \[\]/.test(rota) && J.JUIZ_MULTIBLOCO_VERSAO_1112 === 'juiz_multibloco_1112_v2'

  r.C9_off_igual_a_base = mesmosPrompts(pLeoOff, monta(MBreferencia, cenasLeo(), POEMA, REFS_LEO), REFS_LEO.length) &&
    mesmosPrompts(monta(MBoff, cenasMara(), narrMara, REFS_MARA), monta(MBreferencia, cenasMara(), narrMara, REFS_MARA), REFS_MARA.length)
  const Joff = carrega(MOD_JUIZ, { ...muts, ...DESLIGA })
  const vOff = await Joff.juizDoMultiBloco1112({ blocos: BLOCOS_REAIS, estiloVisual: null, temReferencia: true, descrever: async () => ({ descricao: null, motivo: 'x', usd: 0, ms: 0 }) })
  const Jbase = carrega(MOD_JUIZ, SEM_CAMINHO)
  const vBase = await Jbase.juizDoMultiBloco1112({ blocos: BLOCOS_REAIS, estiloVisual: null, temReferencia: true, descrever: async () => ({ descricao: null, motivo: 'x', usd: 0, ms: 0 }) })
  r.C9b_juiz_off_igual_a_base = !!vOff && !!vBase && JSON.stringify(vOff.prompts) === JSON.stringify(vBase.prompts) && vOff.cenaSemAcao.length === 0
  // KINEO-APOSTO-COM-ACAO-1112 [VOLTA da CEO 22:47] — a frase que é ficha E ação perde só o aposto, nunca a ação
  const LEO_ACAO = "Leo, a brave six-year-old boy with curly red hair, round freckled cheeks, big green eyes, a yellow raincoat with wooden buttons, blue rubber boots and a small brown backpack with a star patch, jumps over the broken bridge and catches the falling kitten with both hands."
  const MARA_ACAO = "Mara, a tall woman with silver-streaked black hair, a navy wool coat, a red scarf, worn leather gloves and a canvas satchel, slams the ledger shut, grabs the lantern and runs down the flooded corridor toward the screaming."
  const ESTILO_LONGO = "Soft 3D cartoon look, rounded friendly shapes, warm saturated palette, gentle rim light, shallow depth of field, smooth camera motion, storybook framing, consistent character design across every shot, expressive faces, clean silhouettes, no text on screen, cinematic composition with clear subject separation and soft volumetric light."
  const PRED_LEO = 'Leo (yellow raincoat) jumps over the broken bridge and catches the falling kitten with both hands.'
  const PRED_MARA = 'Mara (navy wool coat) slams the ledger shut, grabs the lantern and runs down the flooded corridor toward the screaming.'
  const semRef1 = C.cabeNoPlano1112(`${LEO_ACAO} ${ESTILO_LONGO}`, 512)
  const semRef2 = C.cabeNoPlano1112(`${MARA_ACAO} ${ESTILO_LONGO}`, 512)
  r.C16_aposto_com_acao_sem_ref = semRef1.startsWith(PRED_LEO) && semRef2.startsWith(PRED_MARA) && cps(semRef1) <= 512 && cps(semRef2) <= 512 && !/Main character: Leo \(yellow raincoat\)\./.test(semRef1)
  const comVinc = C.encaixaComVinculo1112(`${LEO_ACAO} ${ESTILO_LONGO}`, 'Leo (the person in the first reference image) is clearly visible in the foreground performing the action.', ' Mouth closed, no speaking.', 512).texto
  r.C16b_aposto_com_acao_com_vinculo = comVinc.startsWith(PRED_LEO) && /first reference image/.test(comVinc) && comVinc.endsWith('Mouth closed, no speaking.') && cps(comVinc) <= 512
  r.C16c_aposto_com_acao_no_final_vai_na_frente = C.acaoAntesDaFicha1112(`${MARA_ACAO} The rain keeps falling.`) === `${PRED_MARA} The rain keeps falling.`
  r.C16d_rotulada_com_acao = C.fichaCurta1112('Main character: Leo, a brave six-year-old boy with curly red hair, a yellow raincoat and blue rubber boots, jumps into the muddy puddle.') === 'Leo (yellow raincoat) jumps into the muddy puddle.' &&
    C.fichaDaFrase1112('Leo (yellow raincoat) jumps into the muddy puddle.') === null &&
    C.acaoAntesDaFicha1112('The rain keeps falling. Main character: Leo, a brave six-year-old boy with curly red hair, a yellow raincoat and blue rubber boots, jumps into the muddy puddle.') === 'The rain keeps falling. Leo (yellow raincoat) jumps into the muddy puddle. ' .trim() &&
    C.palavrasDeCena1112('Main character: Leo, a brave six-year-old boy with curly red hair, a yellow raincoat and blue rubber boots, jumps into the muddy puddle.').includes('puddle')
  r.C16e_so_ficha_continua_ficha = C.fichaDaFrase1112('Leo, a brave boy with curly red hair, big green eyes, a yellow raincoat, boots with silver buckles, gloves in his pocket.')?.tipo === 'aposta' &&
    C.fichaDaFrase1112('Leo, a brave boy with curly red hair, big green eyes, a yellow raincoat and blue boots, has a small scar on his chin.')?.tipo === 'aposta'
  const deCena = C.palavrasDeCena1112(LEO_ACAO)
  r.C16f_juiz_conta_o_predicado = ['jumps', 'bridge', 'kitten'].every((w) => deCena.includes(w)) && !deCena.includes('raincoat')
  // KINEO-APOSTO-V2-1112 [sonda da CEO 23:25] — (g) o contínuo e (f) a roupa antes da ação também guardam o predicado
  const LEO_G = 'Leo, a brave six-year-old boy with curly red hair, a yellow raincoat, blue rubber boots and a small red backpack, is running across the wet field toward the old barn.'
  const ANA_F = 'Ana, a young nurse with short black hair, a white uniform, round glasses and a silver watch, wears a blue mask and checks the heart monitor beside the bed.'
  r.C18_continuo_guarda_a_acao = C.acaoAntesDaFicha1112(LEO_G) === 'Leo (yellow raincoat) is running across the wet field toward the old barn.' &&
    C.cabeNoPlano1112(`${LEO_G} ${ESTILO_LONGO} ${ESTILO_LONGO}`, 512).startsWith('Leo (yellow raincoat) is running across the wet field toward the old barn.')
  r.C18b_veste_e_age_guarda_a_acao = C.acaoAntesDaFicha1112(ANA_F) === 'Ana (white uniform) wears a blue mask and checks the heart monitor beside the bed.' &&
    C.palavrasDeCena1112(ANA_F).includes('monitor')
  r.C18c_so_ficha_segue_ficha = ['Leo, a brave six-year-old boy with curly red hair, big green eyes, a yellow raincoat and blue boots, is wearing a red scarf with white stripes.',
    'Ana, a young nurse with short black hair, a white uniform, round glasses and a silver watch, wears a blue mask and white sneakers with thick soles.',
    'Ana, a young nurse with short black hair, a white uniform, round glasses and a silver watch, has a scar that runs across her left cheek.'].every((f) => C.fichaDaFrase1112(f)?.tipo === 'aposta')
  r.C17_sentimento_nao_se_filma = C.naoFilmavel1112('Courage is a quiet thing.') === 'abstrato' && C.naoFilmavel1112('Hope is stubborn.') === 'abstrato' && C.naoFilmavel1112('Leo is soaked to the bone.') === null
  return { r, pLeo, v }
}

checa('C9 entrega 11/12 desligada = SHA da base, Leo e Mara',
  mesmosPrompts(monta(MBhistorico, cenasLeo(), POEMA, REFS_LEO), monta(MBantes, cenasLeo(), POEMA, REFS_LEO)) &&
  mesmosPrompts(monta(MBhistorico, cenasMara(), VERSOS_MARA.join(' '), REFS_MARA), monta(MBantes, cenasMara(), VERSOS_MARA.join(' '), REFS_MARA)))
const julgaArquivo = (J) => J.juizDoMultiBloco1112({ blocos: BLOCOS_REAIS, estiloVisual: null, temReferencia: true, descrever: async () => ({ descricao: null, motivo: 'x', usd: 0, ms: 0 }) })
const antigoOff = await julgaArquivo(carrega(MOD_JUIZ, DESLIGA, ENTREGA))
const antigoBase = await julgaArquivo(carrega(MOD_JUIZ, {}, BASE))
checa('C9b juiz de 11/12 desligado = SHA da base', !!antigoOff && !!antigoBase && JSON.stringify(antigoOff.prompts) === JSON.stringify(antigoBase.prompts) && antigoOff.cenaSemAcao.length === 0)
const { r, pLeo, v } = await bateria()
for (const [k, val] of Object.entries(r)) checa(k, val)
if (process.env.DRYRUN) {
  console.log('\n--- planos do Leo (on) ---')
  for (const b of pLeo.blocos) for (const l of planosDe(b.input.prompt)) console.log(`[${cps(corpoDe(l))}] ${l}`)
  console.log('\n--- juiz: planos consertados ---')
  for (const p of v.prompts) for (const l of planosDe(p)) console.log(`[${cps(corpoDe(l))}] ${l}`)
  console.log(JSON.stringify(v.cenaSemAcao))
}

// ── mutantes: cada um tem de derrubar ao menos um item ──
const MUTANTES = {
  M1_vincular_sem_a_regra: { [MOD_MULTI]: troca('  if (cenaComAcaoLigada1112()) return encaixaComVinculo1112(semBoca, clausula, cauda, OMNI_SHOT_MAX_CODEPOINTS, cortaNoTeto).texto\n', '') },
  M2_ficha_nao_encurta: { [MOD_CENA]: troca('    const e = encurtaFichasAteCaber1112(c, espaco(v))\n', '    const e = { texto: c, encurtadas: 0 }\n') },
  M3_vinculo_antes_da_ficha: { [MOD_CENA]: (t) => troca('  if (cps(c) > espaco(v)) {\n    const e = encurtaFichasAteCaber1112', '  if (v && cps(c) > 0) { const curto0 = vinculoCurto1112(v); if (curto0 !== v) { v = curto0; vinculoEncurtado = true } }\n  if (cps(c) > espaco(v)) {\n    const e = encurtaFichasAteCaber1112')(t) },
  M4_ficha_curta_sem_traco: { [MOD_CENA]: troca("  return `${rotulo}: ${nome}${traco ? ` (${traco})` : ''}.`", '  return `${rotulo}: ${nome}.`') },
  M5_final_pela_cabeca: { [MOD_LONGO]: troca('    ? caudaDaFrase1112(ultimaFrase, cps(ultimaFrase) + 1 <= tetoFrase ? tetoFrase : Math.min(TETO_DA_CAUDA_1112, tetoFrase))', '    ? cortaPorFrase(/[.!?]$/.test(ultimaFrase) ? ultimaFrase : `${ultimaFrase}.`, tetoFrase)') },
  M6_confere_pela_cabeca: { [MOD_LONGO]: troca('  const alvoConfere = cauda1112 ? chaveComparacao(ultimaFrase).slice(-40) : alvo', '  const alvoConfere = alvo') },
  M7_juiz_sem_o_check: { [MOD_JUIZ]: troca('    if (!e.manualShots && cenaComAcaoLigada1112()) {\n      const c = conferirCenaComAcao1112', '    if (false) {\n      const c = conferirCenaComAcao1112') },
  M8_limiar_zero: { [MOD_CENA]: troca('export const MIN_PALAVRAS_DE_CENA_1112 = 3', 'export const MIN_PALAVRAS_DE_CENA_1112 = 0') },
  M9_juiz_nao_aplica: { [MOD_JUIZ]: troca('if (c.achados.some((a) => a.consertou)) { planos = c.planos;', 'if (c.achados.some((a) => a.consertou)) {') },
  M10_evento_sem_o_numero: { [MOD_ROUTE]: troca('cena_sem_acao: v.cenaSemAcao ?? [], ', '') },
  M11_sem_ref_corta_cego: { [MOD_MULTI]: troca('cenaComAcaoLigada1112() ? cabeNoPlano1112(texto, OMNI_SHOT_MAX_CODEPOINTS, cortaNoTeto) :', 'false ? cabeNoPlano1112(texto, OMNI_SHOT_MAX_CODEPOINTS, cortaNoTeto) :') },
  M12_trecho_sempre_do_inicio: { [MOD_CENA]: troca('  let de = Math.floor((Math.max(0, inicio) / duracao) * ws.length)', '  let de = 0') },
  M13_ficha_rotulada_nao_reconhecida: { [MOD_CENA]: troca('  if (rot && cps(rot[3]) >= 40 && TRACO_FISICO_RE.test(rot[3])) return', '  if (false) return') },
  M14_cena_conta_a_ficha: { [MOD_CENA]: troca("    if (fi && fi.tipo !== 'com_acao') continue\n", '') },
  // KINEO-APOSTO-COM-ACAO-1112
  M18_aposto_com_acao_vira_ficha: { [MOD_CENA]: troca("return { tipo: apostoEPredicado1112(f) ? 'com_acao' : 'aposta',", "return { tipo: 'aposta',") },
  M19_rotulada_com_acao_vira_ficha: { [MOD_CENA]: troca("apostoEPredicado1112(rot[3]) ? 'com_acao' : 'rotulada'", "'rotulada'") },
  M20_verbo_sem_exclusao: { [MOD_CENA]: troca("  return !!m && !/ss$/.test(m[1]) && !NAO_E_VERBO_1112_RE.test(m[1])", "  return !!m && !/ss$/.test(m[1])") }, // reancorado (KINEO-APOSTO-V2-1112)
  M21_juiz_ignora_o_predicado: { [MOD_CENA]: troca("    if (fi && fi.tipo !== 'com_acao') continue\n", '    if (fi) continue\n') },
  M22_final_ficha_e_acao_atras: { [MOD_CENA]: troca("    else if (fi.tipo === 'com_acao') acao.push(fichaCurta1112(f))", "    else if (false) acao.push(fichaCurta1112(f))") },
  M23_sentimento_filmavel: { [MOD_CENA]: troca(' || (VIRTUDE_RE.test(f) && nPalavras(f) <= 7)', '') },
  M25_sem_continuo: { [MOD_CENA]: troca('  if (c && verboDeAcao1112(trecho.slice(c[0].length))) return true\n', '') },
  M26_sem_veste_e_age: { [MOD_CENA]: troca('  return !!v && verboDeAcao1112(v[1])', '  return false') },
  M24_aposto_inteiro_no_curto: { [MOD_CENA]: troca('    const tracoAp = tracoVisual1112(ap.aposto)', '    const tracoAp = ap.aposto') },
  M16_final_ficha_antes_da_acao: { [MOD_LONGO]: troca('cortaPorFrase(cauda1112 ? acaoAntesDaFicha1112(resto) : resto,', 'cortaPorFrase(resto,') },
  M17_cauda_longa: { [MOD_LONGO]: troca('Math.min(TETO_DA_CAUDA_1112, tetoFrase)', 'tetoFrase') },
  M15_acao_entra_no_fim: { [MOD_CENA]: troca('    const novaFrente = [...frases.slice(0, k), acao, ...frases.slice(k)].join(\' \')', '    const novaFrente = [...frases, acao].join(\' \')') },
}
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let caiu = []
  try {
    const { r: rm } = await bateria(muts)
    caiu = Object.entries(rm).filter(([, val]) => !val).map(([k]) => k)
  } catch (e) { caiu = [`erro: ${String(e?.message ?? e).slice(0, 90)}`] }
  if (caiu.length) { mortos++; console.log(`  morto ${nome} → ${caiu.slice(0, 3).join(', ')}`) } else { falhas.push(`mutante vivo: ${nome}`); console.log(`  VIVO  ${nome}`) }
}
console.log(`\n${ok} ok, ${falhas.length} falha(s); mutantes ${mortos}/${Object.keys(MUTANTES).length}`)
process.exit(falhas.length ? 1 : 0)
