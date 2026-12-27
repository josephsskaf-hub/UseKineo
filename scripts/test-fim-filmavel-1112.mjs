// KINEO-FIM-FILMAVEL-1112 — guardião offline do PLANO FINAL [CEO 11/12 19:44]: (a) fecho abstrato não vira plano — o último plano
// mostra a última ação filmável da narração; (b) a última frase que não cabe vai pela CAUDA, terminando na última palavra do roteiro.
// Os 3 casos reais de 11/12 (narração como foi): a70e1fd3 Nvidia ("The story is far from over…"), a70e1fd3 Rajab ("Remember, Rajab is
// sacred, but distinguish…") e 34d687f4 Leo (o poema sem ponto final). Mecânico: zero modelo, zero rede, zero gasto.
// 'off' = a base byte a byte (git show), mais a regra de fotos de 0d847b7f7.
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { withPhotoInstruction } from './test-support/photo-instruction-1812.mjs'

const BASE = '36566e0f0e1b657cd490a69ba129f5a0d31fde32' // a escrita v3 (KINEO-ESCRITA-V3-1112), de que este ramo nasce
let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD_CENA = 'lib/cinematic/cenaComAcao1112.ts'
const MOD_MULTI = 'lib/cinematic/omniMultiBloco0612.ts'
const MOD_LONGO = 'lib/cinematic/omniLongoContinuidade0912.ts'
const MOD_KIDS = 'lib/kidsCartoon/kidsCartoon.ts'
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
const encadeia = (...fs) => (t) => fs.reduce((acc, f) => f(acc), t)
// desliga as duas chaves do módulo (a do plano final e a da ficha/juiz, que vem por cima): o montador volta a ser a base
const DESLIGA = {
  [MOD_CENA]: encadeia(
    troca("export const FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'public'", "export const FIM_FILMAVEL_1112: ModoFimFilmavel1112 = 'off'"),
    (t) => t.replace("export const CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'public'", "export const CENA_COM_ACAO_1112: ModoCenaComAcao1112 = 'off'"),
  ),
}
const cps = (s) => Array.from(String(s)).length
const corpoDe = (linha) => String(linha).replace(/^\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\s*\([^)]*\):\s*/, '')
const planosDe = (prompt) => String(prompt).split('\n').filter((l) => /^\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\s*\(/.test(l))

// ── as narrações reais ──
const NVIDIA = "Jensen Huang's $1 salary — what's really happening at Nvidia? Just when you thought the controversy was over, Nvidia reveals more! Huang returns as CEO with an annual salary of just one dollar. He forfeited 189 million dollars in unvested stock awards. Nvidia faces scrutiny over chip exports and potential penalties. The U.S. government has tightened restrictions on sales to certain countries. Fresh start? Bigger crisis? Unfolding... The story is far from over — Nvidia's next move remains crucial. Follow for more."
const RAJAB = "Did you know that Rajab is a sacred month many Muslims overlook? Islam follows a lunar calendar of twelve months, and in Surah At-Tawbah, verse 36, Allah tells us that four of these months are sacred. They are Dhul-Qa'dah, Dhul-Hijjah, Muharram, and Rajab. Unlike the other three, Rajab stands alone, between Jumada al-Thani and Sha'ban. Even before Islam, Arabs recognized Rajab as a sacred month, traditionally avoiding fighting during this period. But what about fasting during Rajab? Is there a special reward? Voluntary fasts. Mondays. Thursdays. While fasting is a virtuous act, there's no authentic evidence of a special reward for fasting specifically because it is Rajab... Remember, Rajab is sacred, but distinguish between established Sunnah and practices based on unsupported traditions. Follow for Part 2."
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
const REFS_LEO = [
  { url: 'https://v3b.fal.media/files/b/leo.png', tipo: 'humano', descricao: 'Leo' },
  { url: 'https://v3b.fal.media/files/b/momma.jpg', tipo: 'humano', descricao: 'Momma' },
]
const VINC2 = 'Both Leo (the person in the first reference image) and Momma (the person in the second reference image) clearly visible together in the foreground performing the action.'
const VERSOS_MARA = [
  'The storm rolled in faster than anyone on the island expected that night.',
  'Mara climbed the lighthouse stairs with a lantern swinging in her hand.',
  'At the top she found the great lamp dark and the keeper gone.',
  'She lit the wick herself and the beam swept out over the black water.',
]

// as cenas do filme falado, como o planejador as escreve (uma frase por cena, "Depict this exact action and setting: …")
const cenasDaFala = (MB, narracao, estilo = 'Photoreal film.') => MB.frasesDeAcaoDaCena0612(narracao).map((f) => ({ prompt: `${estilo} Depict this exact action and setting: ${f} Mouth closed, no speaking.`, voiceover: f, seconds: 5 }))
const monta = (MB, cenas, narracao, refs) => MB.montarBlocosOmni0612({
  modo: 'public', casaExata: false, guias0812: true, modosGuias0812: { g1: 'public' }, segundosAlvo: 35, aspecto: '9:16',
  narracaoCompleta: narracao, estiloVisual: null, referencias: refs, cenas,
})
const ultimoPlano = (p) => { const ps = p.blocos.flatMap((b) => planosDe(b.input.prompt)); return ps[ps.length - 1] ?? '' }

const NAO_FILMAVEIS = [
  "The story is far from over — Nvidia's next move remains crucial.",
  'Remember, Rajab is sacred, but distinguish between established Sunnah and practices based on unsupported traditions.',
  'But what about fasting during Rajab?',
  'Only time will tell what happens to the old mill.',
  'The real question is who pays the bill.',
  'In my opinion, this was the best decision of his life.',
  "Don't forget to share this with a friend.",
  "There's no evidence the treasure was ever found.",
]
const FILMAVEIS = [
  'She lit the wick herself and the beam swept out over the black water.',
  'Even before Islam, Arabs recognized Rajab as a sacred month, traditionally avoiding fighting during this period.',
  'The old man rows his boat into the fog at dawn.',
  'Huang returns as CEO with an annual salary of just one dollar.',
  'When supplies are unloaded but not put away Momma takes just a moment, to breathe or to pray',
  'The story of the fisherman begins on a cold pier at sunrise.',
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
  const K = carrega(MOD_KIDS, muts)
  const MBoff = carrega(MOD_MULTI, { ...muts, ...DESLIGA })
  const Loff = carrega(MOD_LONGO, { ...muts, ...DESLIGA })
  const r = {}
  const ultima = (narr) => L.ultimaFraseNarrada0912(MB.frasesDeAcaoDaCena0612(narr))

  // ── (a) qual frase o plano final mostra ──
  r.F1_nvidia_ultima_acao_filmavel = ultima(NVIDIA) === 'The U.S. government has tightened restrictions on sales to certain countries.'
  r.F2_rajab_ultima_acao_filmavel = ultima(RAJAB) === 'Even before Islam, Arabs recognized Rajab as a sacred month, traditionally avoiding fighting during this period.'
  r.F3_poema_fica_a_ultima = ultima(POEMA) === VERSOS.slice(2).join(' ')
  r.F0_off_era_nulo = Loff.ultimaFraseNarrada0912(MB.frasesDeAcaoDaCena0612(NVIDIA)) === null && Loff.ultimaFraseNarrada0912(MB.frasesDeAcaoDaCena0612(RAJAB)) === null
  r.F7_classifica = NAO_FILMAVEIS.every((f) => C.naoFilmavel1112(f) !== null) && FILMAVEIS.every((f) => C.naoFilmavel1112(f) === null)
  r.F7b_motivos = C.naoFilmavel1112(NAO_FILMAVEIS[0]) === 'abstrato' && C.naoFilmavel1112(NAO_FILMAVEIS[1]) === 'imperativo' && C.naoFilmavel1112(NAO_FILMAVEIS[2]) === 'pergunta' && C.naoFilmavel1112(NAO_FILMAVEIS[5]) === 'opiniao'
  r.F8b_frase_inteira_filmavel_fica_inteira = L.ultimaFraseNarrada0912(['He opens the heavy door. She smiles at the grey sea.']) === 'He opens the heavy door. She smiles at the grey sea.'
  r.F9_fecho_colado_sai = L.ultimaFraseNarrada0912(['She lit the wick herself and the beam swept out over the black water. Follow for more.']) === 'She lit the wick herself and the beam swept out over the black water.'

  // ── (a) de ponta a ponta no montador ──
  const fimNv = ultimoPlano(monta(MB, cenasDaFala(MB, NVIDIA), NVIDIA, []))
  const fimNvOff = ultimoPlano(monta(MBoff, cenasDaFala(MBoff, NVIDIA), NVIDIA, []))
  r.F4_nvidia_plano_final = /Final shot/.test(fimNv) && /government has tightened restrictions/.test(fimNv) && !/far from over|remains crucial|Follow for more|Fresh start/.test(fimNv) && cps(corpoDe(fimNv)) <= 512 && /far from over/.test(fimNvOff)
  const fimRj = ultimoPlano(monta(MB, cenasDaFala(MB, RAJAB), RAJAB, []))
  const fimRjOff = ultimoPlano(monta(MBoff, cenasDaFala(MBoff, RAJAB), RAJAB, []))
  r.F5_rajab_plano_final = /Final shot/.test(fimRj) && /Arabs recognized Rajab/.test(fimRj) && !/Remember|distinguish|Follow for Part 2|no authentic evidence/.test(fimRj) && cps(corpoDe(fimRj)) <= 512 && /Remember/.test(fimRjOff)

  // ── (b) o poema: termina na última palavra, e a ação da última cena entra ──
  const cenasLeo = ACOES.map((a, i) => ({ prompt: `3D animated film. ${K.prefixoDoProtagonista(K.KIDS_CHARACTERS.find((c) => c.id === 'leo'))}${a} Mouth closed, no speaking.`, voiceover: VERSOS[i], seconds: 9 }))
  for (const [nome, refs] of [['com_ref', REFS_LEO], ['sem_ref', []]]) {
    const fim = ultimoPlano(monta(MB, cenasLeo, POEMA, refs))
    const fimOff = ultimoPlano(monta(MBoff, cenasLeo, POEMA, refs))
    r[`F6_leo_${nome}_termina_no_roteiro`] = /Final shot/.test(fim) && /\bunloaded\b/.test(fim) && /breathe or to pray\./.test(fim) && cps(corpoDe(fim)) <= 512 && !/breathe or to pray/.test(fimOff)
    // KINEO-CENA-COM-ACAO-1112 — com a peça (i) o vínculo encurta e a ação da última cena cabe também com referência
    r[`F6_leo_${nome}_cauda_curta_e_acao`] = /visible: When supplies are unloaded/.test(fim) && !/brothers/.test(fim) && fim.includes('grocery bags sit unloaded on the kitchen table')
  }
  const cauda = L.planoFinalComUltimaFrase0912 && C.caudaDaFrase1112(POEMA, 200)
  r.F10_cauda_unidade = /breathe or to pray\.$/.test(cauda) && cps(cauda) <= 200 && /^\p{Lu}/u.test(cauda) && C.caudaDaFrase1112('Short line here', 200) === 'Short line here.'
  const ultimaLonga = VERSOS.slice(2).join(' ')
  const comCabeca = `3D animated film. ${ultimaLonga.slice(0, 120)} ${VINC2} Mouth closed, no speaking.`
  const refeito = L.planoFinalComUltimaFrase0912(comCabeca, ultimaLonga, 512)
  r.F11_cabeca_nao_basta = /breathe or to pray\./.test(refeito) && /Final shot/.test(refeito) && cps(refeito) <= 512

  // ── o fim filmável de sempre fica igual a antes, e 'off' = base ──
  const narrMara = VERSOS_MARA.join(' ')
  const cenasMara = VERSOS_MARA.map((v) => ({ prompt: `Photoreal film. Depict this exact action and setting: ${v} Mouth closed, no speaking.`, voiceover: v, seconds: 9 }))
  const REFS_MARA = [{ url: 'https://v3b.fal.media/files/b/mara.jpg', tipo: 'humano', descricao: 'Mara' }]
  const iguais = mesmosPrompts
  r.F8_fim_filmavel_igual_a_antes = iguais(monta(MB, cenasMara, narrMara, []), monta(MBoff, cenasMara, narrMara, [])) && iguais(monta(MB, cenasMara, narrMara, REFS_MARA), monta(MBoff, cenasMara, narrMara, REFS_MARA))
  const curta = 'She lit the wick herself and the beam swept out over the black water.'
  const pfCurta = 'Photoreal film. A lighthouse on a cliff at night. Mara (<IMAGE_REF_0>) clearly visible in the foreground. Mouth closed, no speaking.'
  r.F8c_frase_curta_igual_a_antes = L.planoFinalComUltimaFrase0912(pfCurta, curta, 512) === Loff.planoFinalComUltimaFrase0912(pfCurta, curta, 512)
  r.F12_off_igual_a_base = iguais(monta(MBoff, cenasDaFala(MBoff, NVIDIA), NVIDIA, []), monta(MBreferencia, cenasDaFala(MBreferencia, NVIDIA), NVIDIA, []))
    && iguais(monta(MBoff, cenasDaFala(MBoff, RAJAB), RAJAB, []), monta(MBreferencia, cenasDaFala(MBreferencia, RAJAB), RAJAB, []))
    && iguais(monta(MBoff, cenasLeo, POEMA, REFS_LEO), monta(MBreferencia, cenasLeo, POEMA, REFS_LEO), REFS_LEO.length)
  r.F12b_historico = iguais(monta(MBhistorico, cenasDaFala(MBhistorico, NVIDIA), NVIDIA, []), monta(MBantes, cenasDaFala(MBantes, NVIDIA), NVIDIA, []))
    && iguais(monta(MBhistorico, cenasDaFala(MBhistorico, RAJAB), RAJAB, []), monta(MBantes, cenasDaFala(MBantes, RAJAB), RAJAB, []))
    && iguais(monta(MBhistorico, cenasLeo, POEMA, REFS_LEO), monta(MBantes, cenasLeo, POEMA, REFS_LEO))
  return { r, fimNv, fimRj, fimLeo: ultimoPlano(monta(MB, cenasLeo, POEMA, REFS_LEO)) }
}

const { r, fimNv, fimRj, fimLeo } = await bateria()
for (const [k, val] of Object.entries(r)) checa(k, val)
if (process.env.DRYRUN) console.log(`\n--- planos finais ---\n[Nvidia] ${fimNv}\n[Rajab] ${fimRj}\n[Leo] ${fimLeo}`)

const MUTANTES = {
  MF1_sem_andar_para_tras: { [MOD_LONGO]: troca("  if (fimFilmavelLigado1112()) return ultimaFraseFilmavel1112(frases, (f) => FECHO_NAO_VISUAL_RE.test(f) || FECHO_NARRADOR_RE.test(f))\n", '') },
  MF2_pergunta_filma: { [MOD_CENA]: troca("  if (/\\?/.test(f)) return 'pergunta'\n", '') },
  MF3_imperativo_filma: { [MOD_CENA]: troca("  if (IMPERATIVO_RE.test(f)) return 'imperativo'\n", '') },
  MF4_abstrato_filma: { [MOD_CENA]: troca("  if (ABSTRATO_SUJEITO_RE.test(f) || ABSTRATO_ESTADO_RE.test(f) || (VIRTUDE_RE.test(f) && nPalavras(f) <= 7)) return 'abstrato'\n", '') /* reancorado (KINEO-APOSTO-V2-1112) */ },
  MF5_opiniao_filma: { [MOD_CENA]: troca("  if (OPINIAO_RE.test(f)) return 'opiniao'\n", '') },
  MF6_so_pedacos: { [MOD_CENA]: troca('    if (serve(inteira)) return inteira\n', '') },
  MF7_meio_guarda_o_abstrato: { [MOD_CENA]: troca('    if (!fi && naoFilmavel1112(f)) continue', '    if (false) continue') },
  MF8_sem_a_abreviacao: { [MOD_CENA]: troca("ABREV_NO_FIM_RE.test(sobra) && nPalavras(sobra) <= 3 ? `${sobra} ` : ''", "false ? `${sobra} ` : ''") },
  MF9_final_pela_cabeca: { [MOD_LONGO]: troca('    ? caudaDaFrase1112(ultimaFrase, cps(ultimaFrase) + 1 <= tetoFrase ? tetoFrase : Math.min(TETO_DA_CAUDA_1112, tetoFrase))', '    ? cortaPorFrase(/[.!?]$/.test(ultimaFrase) ? ultimaFrase : `${ultimaFrase}.`, tetoFrase)') },
  MF10_confere_pela_cabeca: { [MOD_LONGO]: troca('  const alvoConfere = cauda1112 ? chaveComparacao(ultimaFrase).slice(-40) : alvo', '  const alvoConfere = alvo') },
  MF11_meio_ficha_antes: { [MOD_LONGO]: troca('cortaPorFrase(cauda1112 ? acaoAntesDaFicha1112(resto) : resto,', 'cortaPorFrase(resto,') },
  MF12_cauda_longa: { [MOD_LONGO]: troca('Math.min(TETO_DA_CAUDA_1112, tetoFrase)', 'tetoFrase') },
  MF13_inicio_natural_mais_cedo: { [MOD_CENA]: troca('  for (let j = pegou.length - 1; j >= 1; j--) {', '  for (let j = 1; j < pegou.length; j++) {') },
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
