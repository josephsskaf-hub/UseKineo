// KINEO-FICHA-INTEIRA-2912, KINEO-ULTIMA-ACAO-2912 e QUEM-NO-PLANO-CURTO-2912 — a ficha de quem não está no plano sai inteira, ou não sai; o começo de cada bloco diz a última ação do bloco anterior,
// ou não diz nada; e, no modo 'vale' de quem aparece, cada plano curto leva só a ficha de quem está nele.
// Offline, histórias inventadas, as peças de verdade. Cada contraprova troca uma linha e tem de reprovar. Sem o defeito (ficha de uma frase só), o texto sai igual ao de antes, letra por letra.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { blocosDoFilme, cenasDoFilme, decidirQuemAparece } from './test-support/filme-em-planos-2912.mjs'

const FICHA = 'lib/cinematic/fichaInteira2912.ts', TIRA = 'lib/cinematic/fichaReprovada1911.ts', FIEL = 'lib/cinematic/planoFiel2612.ts', CABECALHO = 'lib/cinematic/ultimaAcao2912.ts', BLOCOS = 'lib/cinematic/omniMultiBloco0612.ts', CURTO = 'lib/cinematic/filmQuality.ts', ORDEM = 'lib/cinematic/omniLongoContinuidade0912.ts', PASSE = 'lib/cinematic/fichaSoOndeCita3011.ts', CURTO_2912 = 'lib/cinematic/quemNoPlanoCurto2912.ts'
const carrega = (...trocas) => createOfflineLoader({ source: (rel, t) => trocas.filter(([f]) => f === rel).reduce((s, [, de, para]) => { assert.equal(s.split(de).length, 2, `contraprova sem alvo único em ${rel}: ${de.slice(0, 70)}`); return s.replace(de, () => para) }, t.replace(/\r\n/g, '\n')) })
const igual = (tem, quer, o_que) => (tem === quer ? [] : [`${o_que}\n     deu:  ${tem}\n     quer: ${quer}`])

// ─── 1 · onde a ficha acaba ───
const PECAS = "; origin: an American woman, with the natural features of American people; drawn in the film's own look (3D look, dark), the same character design in every scene; period look: a person of 1987 with clothing true to their own place"
const TRAVADA = 'The same main character appears in this scene, consistent design: ', LISTA = 'Recurring characters, identical face, hair and costume in every scene where they appear: ', FIM = '. 9:16 vertical framing, subject framed. no readable text, letters'
const RITA = `Rita Valen, a woman in her thirties, wearing a coat. A distinctive detail is a silver necklace${PECAS}`, NORA = `Nora Quill, a woman in her twenties, wearing a hat. She has a thin scar${PECAS}`, BOLT = `Bolt, a dog. He has a red collar${PECAS}`
const TOMAS = `Tomas Reis, a postman in his fifties. He walks with a cane. A distinctive detail is a brass whistle${PECAS}`, ROSE = `Dr. Rose Hale, a botanist in a coat. She has a silver necklace${PECAS}`, STONE = `J. R. Stone, a man in a coat. He has a cane${PECAS}`, LIA = `Lia, a six-year-old girl with two braids. She is missing a front tooth${PECAS}`
const TODAS = [NORA, RITA, BOLT, TOMAS, ROSE, STONE, LIA]
const SEM_A_FICHA = [
  ['uma frase, rótulo longo', `A. ${TRAVADA}Rita Valen, a woman in a coat${PECAS}${FIM}`, [], `A${FIM}`],
  ['duas frases, rótulo longo, sem a ficha à mão', `A. ${TRAVADA}${RITA}${FIM}`, [], `A${FIM}`],
  ['três frases', `A. ${TRAVADA}${TOMAS}${FIM}`, [], `A${FIM}`],
  ['três frases, rótulo curto', `Film. Identity: ${TOMAS}. He stops. no readable text`, TODAS, 'Film. He stops. no readable text'],
  ['nome com ponto', `A. ${TRAVADA}${ROSE}${FIM}`, [], `A${FIM}`],
  ['nome com ponto, rótulo curto', `Film. Identity: ${ROSE}. She walks. no readable text`, TODAS, 'Film. She walks. no readable text'],
  ['iniciais no nome', `Film. Identity: ${STONE}. He walks. no readable text`, TODAS, 'Film. He walks. no readable text'],
  ['iniciais na lista', `A. ${LISTA}the owen pike is a mechanic${PECAS}; the j. r. stone is a man in a coat. He has a cane${PECAS}${FIM}`, [], `A${FIM}`],
  ['criança', `Film. Visible: ${LIA}. She laughs. no readable text`, TODAS, 'Film. She laughs. no readable text'],
  ['animal', `Film. Identity: ${BOLT}. He barks. no readable text`, TODAS, 'Film. He barks. no readable text'],
  ['duas pessoas na lista, as duas com duas frases', `A. ${LISTA}the bolt is a dog. He has a red collar${PECAS}; the nora quill is a woman in her twenties, wearing a hat. She has a thin scar${PECAS}. Period setting: 1987.`, TODAS, 'A. Period setting: 1987.'],
  ['duas fichas seguidas', `Film. Identity: ${RITA}. Identity: ${NORA}. They talk. no readable text`, TODAS, 'Film. They talk. no readable text'],
  ['duas pessoas que abrem igual', `Film. Identity: ${RITA}. She walks. no readable text`, [NORA, RITA], 'Film. She walks. no readable text'],
  ['a segunda frase com uma peça a menos', `Film. Visible: Rita Valen, a woman in her thirties, wearing a coat. A distinctive detail is a silver necklace; origin: an American woman, with the natural features of American people; period look: a person of 1987 with clothing true to their own place. She walks. no readable text`, TODAS, 'Film. She walks. no readable text'],
  ['a ficha cortada pelo teto', `A. ${LISTA}the nora quill is a woman in her twenties, wearing a hat. She has a thin, no readable text`, TODAS, 'A. no readable text'],
  // o que NÃO é da ficha fica
  ['a ação que começa como a ficha', `Film. Identity: Bolt, a dog. He has a bone in his mouth and runs. no readable text`, TODAS, 'Film. He has a bone in his mouth and runs. no readable text'],
  ['a ação que continua a segunda frase da ficha', `Film. Identity: ${TOMAS.split('. A distinctive')[0]} along the muddy road to the church. no readable text`, TODAS, 'Film. He walks with a cane along the muddy road to the church. no readable text'],
  ['a ação que tem outra ficha dentro', 'Film. Identity: Rita Valen, a woman in her thirties, wearing a coat. Rita and Bruno, a man with a beard; a real person filmed in photorealistic live action, lean over the pot. no readable text', TODAS, 'Film. Rita and Bruno, a man with a beard; a real person filmed in photorealistic live action, lean over the pot. no readable text'],
  ['rótulo curto sem a ficha à mão: nada além do primeiro ponto', `Film. Identity: Rita Valen, a woman in a coat. The door opens; the light: cold. no readable text`, [], 'Film. The door opens; the light: cold. no readable text'],
  ['a época depois da ficha', `A. ${TRAVADA}Owen Pike, a man in jeans. Period setting: 1987 (1980s). Every wall; origin: brick. no readable text`, [], 'A. Period setting: 1987 (1980s). Every wall; origin: brick. no readable text'],
]
const regra = (load) => {
  const { semFichaDoPlano, trechosDaFichaDoPlano } = load(TIRA), dois = trechosDaFichaDoPlano(`A. ${TRAVADA}Owen Pike, a man in jeans. Visible: Rita Valen, a woman; origin: an American woman. She walks.`)
  return [...SEM_A_FICHA.flatMap(([nome, plano, fichas, quer]) => igual(semFichaDoPlano(plano, fichas), quer, nome)), ...igual(dois.join(' | '), `${TRAVADA}Owen Pike, a man in jeans. | Visible: Rita Valen, a woman; origin: an American woman.`, 'cada rótulo com a sua ficha')]
}

// ─── 2 · a última ação ───
const ESTILO = 'cinematic 3D animated film look, realistic environments, moody low-key lighting, deep shadows, muted desaturated colors, not photorealistic, lifelike proportions and faces', NADA = ' no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.'
const LONGA = 'On the sunlit wooden deck of a small salvage boat off the rocky coast, the captain stands at the rail in a heavy canvas diving suit, cradling a polished brass diving helmet under one arm while gulls circle above'
const FRASES = [
  ['a origem das pessoas não é ação', `3D animated film. Period setting: 1987 (1980s). Everyone shown has the natural features of American people. Owen Pike looks down at his hands.${NADA}`, {}, 'Owen Pike looks down at his hands.'],
  ['o enquadramento não é ação', `3D animated film. Low-angle shot looking up at the subject, slow upward tilt. three small brown seed pods rest on a gloved palm.${NADA}`, {}, 'three small brown seed pods rest on a gloved palm.'],
  ['o estilo cortado não é ação', `Film visual medium: ${ESTILO.slice(0, 113)}.`, {}, null],
  ['o estilo repetido e cortado não é ação', `Film visual medium: ${ESTILO}. Opening shot: show the described subject and action immediately in the first frame, clearly readable; no unrelated establishing landscape or slow fade-in. ${ESTILO.slice(0, 120)}.`, {}, null],
  ['sem ação no texto curto, vale o texto maior', `Film visual medium: ${ESTILO}. Opening shot: show the described subject.`, { inteiro: `3D animated film. Medium shot, subject centered and clearly readable. a foggy harbor town at dawn with empty boats.${NADA}` }, 'a foggy harbor town at dawn with empty boats.'],
  ['a sobra da ficha não é ação', `3D animated film. Visible: Rita Valen, a woman in her thirties. A distinctive detail is a silver neckl. Rita opens the red door.${NADA}`, { inteiro: `3D animated film. Rita opens the red door. Visible: ${RITA}.${NADA}` }, 'Rita opens the red door.'],
  ['plano só com a ficha', `3D animated film. Identity: ${RITA}.${NADA}`, {}, null],
  ['o ponto de "Mr." não acaba a frase', `Photoreal film. She greets Mr. Hale at the gate. He smiles.${NADA}`, {}, 'She greets Mr. Hale at the gate.'],
  ['o ponto da inicial não acaba a frase', `Photoreal film. The nurse hands the file to J. Stone at the gate.${NADA}`, {}, 'The nurse hands the file to J. Stone at the gate.'],
  ['a letra que fecha a frase fecha', `Photoreal film. The train stops at Gate B. The light flickers.${NADA}`, {}, 'The train stops at Gate B.'],
  ['a frase longa para numa pausa', `Photoreal film. ${LONGA}.${NADA}`, {}, LONGA.slice(0, LONGA.indexOf(', cradling'))],
  ['"Same street" é da história', `Photoreal film. Same street, an hour later, the lamps are lit.${NADA}`, {}, 'Same street, an hour later, the lamps are lit.'],
  ['língua sem espaço entre as palavras', `Photoreal film. 霧に包まれた静かな漁村の通り。${NADA}`, {}, '霧に包まれた静かな漁村の通り。'],
  ['a ordem do autor não é ação', `Photoreal film. Do not show his face. Camera slowly pushes in. The baker lights the oven.${NADA}`, {}, 'The baker lights the oven.'],
  ['a câmera que acompanha alguém conta o que acontece', `Photoreal film. The camera follows Ana as she opens the door.${NADA}`, {}, 'The camera follows Ana as she opens the door.'],
  ['só ordens do autor', `Photoreal film. No text on screen. The camera pans left.${NADA}`, {}, null],
  ['um plano da câmera que mostra algo fica', `Photoreal film. Close-up of Marcus removing his helmet.${NADA}`, {}, 'Close-up of Marcus removing his helmet.'],
]
const acao = (load) => { const { ultimaAcao2912 } = load(CABECALHO); return FRASES.flatMap(([nome, plano, o, quer]) => igual(ultimaAcao2912(plano, { estilo: ESTILO, ...o }), quer, nome)) }

// ─── 3 · uma história inteira: a vítima só é citada, o suspeito aparece em dois dos nove planos ───
const VITIMA = 'a woman in her early thirties with wavy auburn hair, wearing a dark blue jacket over a grey t-shirt. A distinctive detail is a silver necklace with a small pendant'
const origem = (q) => `; origin: an American ${q}, with the natural features of American people`
const CASO = { ideia: 'Create a serious, mysterious 3D animated documentary about an old case from 1987, with realistic adult people. Dark, cinematic 3D animation.', look: 'animated3d', juntas: [[0], [1, 2], [3, 4], [5, 6], [7, 8]],
  partes: [
    ['In the winter of 1987, Rita Valen vanished from the harbor town of Lantern Bay.', 'a foggy harbor town at dawn with empty fishing boats rocking at the pier'],
    ['Weeks later, a hiker found her blue jacket near the old stone quarry.', 'a blue jacket half buried in snow beside an abandoned quarry road'],
    ['Police soon questioned Owen Pike, a mechanic who had fixed her car.', 'Owen Pike sits at a metal table in a dim police interview room'],
    ['He swore he never saw Rita Valen again after that cold night.', 'Owen Pike looks down at his hands while an old tape recorder turns'],
    ["An investigator searched Owen Pike's pickup truck for two whole days.", 'a female investigator in a long gray coat examines the bed of a rusty pickup truck with a flashlight'],
    ['Under the seat she found three seeds from a very rare tree.', 'three small brown seed pods resting on a gloved palm under a bright lamp'],
    ['Scientists compared the seeds with one tree beside the old quarry.', 'scientists in white lab coats study seed samples under a microscope in a laboratory'],
    ['The match was perfect, and the case against Owen Pike was finally strong.', 'a laboratory screen glows with two identical rows of pale blue bands'],
    ['That lonely tree still stands above Lantern Bay, the only witness.', 'a lone twisted tree stands on a snowy hill above the dark sea at sunset'],
  ],
  elenco: [{ nome: 'Rita Valen', nucleo: 'victim', tipo: 'humano', origem: 'modelo', protagonista: true, genero: 'woman', canonica: `Rita Valen, ${VITIMA}${origem('woman')}` }, { nome: 'Owen Pike', nucleo: 'mechanic', tipo: 'humano', origem: 'autor', protagonista: false, genero: 'man', canonica: `Owen Pike, a mechanic, exactly as the author wrote${origem('man')}` }] }
const DELA = /silver necklace|auburn hair|an American woman/
function historia(load) {
  const c = cenasDoFilme(load, CASO), blocos = blocosDoFilme(load, CASO, c), erros = []
  for (const [i, x] of [...c.planos.map((p, k) => [`cena ${k + 1}`, p]), ...blocos.flatMap((b, k) => b.linhas.map((l, n) => [`bloco ${k + 1}, plano ${n + 1}`, l]))]) {
    const semADela = x.split(/(?=Identity:|Visible:|The same main character|Recurring characters|Named character)/).filter((t) => !/^(?:Identity|Visible|The same main character[^:]*|Named character[^:]*): Rita Valen/.test(t)).join('')
    if (DELA.test(semADela)) erros.push(`${i}: a metade da ficha da Rita ficou fora da ficha dela: …${semADela.slice(Math.max(0, semADela.search(DELA) - 120), semADela.search(DELA) + 60)}`)
  }
  return [...erros, ...igual(blocos.map((b) => b.continua).join(' | '), ' | Owen Pike sits at a metal table in a dim police interview room. | a female investigator in a long gray coat examines the bed of a rusty pickup truck with a flashlight.', 'o começo de cada bloco')]
}
/** A abertura sozinha no primeiro bloco: no ensaio ela é cortada nas 512 letras antes da ação, e o bloco 2 recebia só o estilo, partido no meio. */
const ABERTURA = { ...CASO, juntas: [[0], [1], [2]], partes: [
  ['In the winter of 1987 a whole harbor town went silent, the boats stayed tied to the pier, the lamps burned all day long, and nobody on that cold and lonely coast could say out loud what everybody already feared.', 'a foggy harbor town at dawn with empty fishing boats rocking at the pier'],
  ['Weeks later a hiker found her blue jacket near the old stone quarry, and the search began again from the start.', 'a blue jacket half buried in snow beside an abandoned quarry road'],
  ['That lonely tree still stands above the bay, and to this day it is the only witness of what happened there.', 'a lone twisted tree stands on a snowy hill above the dark sea at sunset']] }
const abertura = (load) => { const c = cenasDoFilme(load, ABERTURA), b = blocosDoFilme(load, ABERTURA, c, { segundos: 35, marcado: false, doEnsaio: true }); return igual(b.map((x) => x.continua).join(' | '), ' | a foggy harbor town at dawn with empty fishing boats rocking at the pier. | a blue jacket half buried in snow beside an abandoned quarry road.', 'a abertura sozinha no primeiro bloco') }

// ─── 4 · nome com ponto no texto curto, e a ficha com origem que se partia no ponto e vírgula ───
const ACAO_COMPRIDA = 'She kneels in the wet soil of a long glass house, brushes the dirt away with two fingers and lifts one small red seed up to the pale morning light above her head.'
function curto(load) {
  const h = { ...CASO, ideia: 'A documentary about an old garden.', look: 'photoreal', juntas: [[0], [1], [2]], partes: [['Dr. Rose Hale opened the door at noon.', 'Dr. Rose Hale opens a rusty door in a quiet laboratory'], ['The tree is still there.', 'a lone tree on a hill'], ['Dr. Rose Hale walked home.', 'Dr. Rose Hale walks along a pier']],
    elenco: [{ ...CASO.elenco[0], nome: 'Dr. Rose Hale', nucleo: 'botanist', canonica: `Dr. Rose Hale, a botanist with short grey hair, wearing a green coat${origem('woman')}` }] }
  const c = cenasDoFilme(load, h), p = load('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(c.planos[0], c.style, 0), { acaoAntesDaIdentidade0912 } = load(ORDEM)
  const { acaoDaCena, promptDaSecao } = load('lib/kling4QuatroPlanos.ts'), rose = 'Identity: Dr. Rose Hale, a botanist in a green coat; origin: an American woman, with the natural features of American people.', cena = `Photoreal film. ${rose} She kneels by a broken pot and gathers the seeds. no readable text, letters. Mouth closed, no speaking.`
  const metade = promptDaSecao(cena, { voiceover: 'She found the last seed.', pexelsQuery: 'she lifts one seed to the light', descricao: 'She lifts one seed to the light of a small window' })
  const partida = 'Photoreal film. Identity: the baker, a baker with a wool cap; origin: an American man, with the natural features of American people; a real person filmed in photorealistic live action. the baker opens a rusty door. Mouth closed, no speaking.'
  return [...igual(/Identity: (.*?) Dr\. Rose Hale opens/.exec(p)?.[1]?.slice(0, 74), 'Dr. Rose Hale, a botanist with short grey hair, wearing a green coat; orig', 'a ficha da Dr. Rose no texto curto'),
    ...igual(acaoDaCena(cena), 'She kneels by a broken pot and gathers the seeds', 'a ação da cena, depois da ficha com "Dr."'),
    ...igual(acaoDaCena('Photoreal film. Identity: Rose, a doctor from the U.S. She opens the red envelope. no readable text'), 'She opens the red envelope', 'o ponto de "U.S." fecha a ficha quando outra frase começa'),
    ...(promptDaSecao('Photoreal film. Identity: Agent X. Mouth closed, no speaking.', { voiceover: 'He waits.', pexelsQuery: 'a dark hall', descricao: 'He waits in a dark hall' }).includes('Identity: Agent X.') ? [] : ['a ficha do "Agent X." sumiu']),
    ...(promptDaSecao(cena.replace('She kneels by a broken pot and gathers the seeds. ', ''), { voiceover: 'She found it.', pexelsQuery: 'red seed', acaoPronta: ACAO_COMPRIDA }, { objetoConcreto: true }).includes(ACAO_COMPRIDA) ? [] : ['com a ficha comprida, a ação pronta foi trocada pela etiqueta']),
    ...(metade.includes('Identity: Dr. Rose Hale, a botanist in a green coat') && metade.includes('She lifts one seed to the light') ? [] : [`a metade do plano com "Dr.": ${metade}`]),
    ...igual(acaoAntesDaIdentidade0912(partida), 'Photoreal film. the baker opens a rusty door. Identity: the baker, a baker with a wool cap; origin: an American man, with the natural features of American people; a real person filmed in photorealistic live action. Mouth closed, no speaking.', 'a ficha com origem vai inteira para depois da ação')]
}
// ─── 4b · a cena que passa do teto é cortada no meio do texto, e o corte não parte a ficha de ninguém: vale para a ficha de todo tamanho, de uma e de duas frases, e quem é só citado continua fora ───
const COMPRIDA = { ...CASO, juntas: [[0], [1, 2], [3, 4], [5, 6], [7, 8]], partes: CASO.partes.map((p, i) => (i === 3 ? ["Pike admitted giving a ride to a woman matching Rita's description but denied visiting the quarry.", 'Owen Pike sits at a metal table in a dim police interview room, a detective across the table takes notes'] : i === 4 ? ['Then investigators found something unusual in his pickup truck.', 'the dusty bed of an old pickup truck, a flashlight beam stops on two seed pods'] : p)) }
const TRANCADA = (q) => `${origem(q)}; drawn in the film's own look (${ESTILO}), the same character design in every scene; period look: a person of 1987 with period-accurate 1980s hairstyle and clothing true to their own place and role`
function corte(load, passo = 9) {
  const { compactarTextoDoFilme } = load(CURTO), { semFichaDoPlano } = load(TIRA), erros = []
  for (let n = 0; n <= 260; n += passo) for (const meio of [', with a very calm and patient look about her that people in the town still remember today, year after year, and nobody can quite explain', '. A distinctive detail is a silver necklace with a small pendant that she never took off, not even in the coldest winter, as her sister said']) {
    const rita = `Rita Valen, a woman in her early thirties with wavy auburn hair${meio.slice(0, n && Math.max(24, n))}${TRANCADA('woman')}`, owen = `Owen Pike, a mechanic, exactly as the author wrote${TRANCADA('man')}`
    const texto = `${ESTILO}. Owen Pike sits at a metal table in a dim police interview room, a detective across the table takes notes. ${LISTA}the owen pike is ${owen.slice(11)}. 9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame, characters act naturally within the scene without addressing the viewer, 9:16 vertical framing ${TRAVADA}${rita}.`
    const saiu = compactarTextoDoFilme(texto, 1800, 650, [rita, owen]), sobra = semFichaDoPlano(saiu, [rita, owen])
    if (saiu.length > 1800) erros.push(`${n}: passou do teto (${saiu.length})`)
    if (/origin:|auburn|consistent design|distinctive detail/.test(sobra)) erros.push(`${n}: ficou um pedaço de ficha sem dono: …${sobra.slice(-160)}`)
    if (!saiu.includes('Owen Pike sits at a metal table')) erros.push(`${n}: a cena saiu`)
  }
  // a ordem do protagonista vem antes da ação, no filme de 15 s: quando a ficha inteira na cauda custaria a ação, fica o corte de antes
  const ACAO = 'a foggy harbor town at dawn with empty fishing boats rocking at the pier.', RITA = `Rita Valen, a woman in her early thirties with wavy auburn hair, thick eyebrows, and a warm smile, wearing a dark blue jacket over a grey t-shirt, with a silver necklace that she never took off${TRANCADA('woman')}`
  for (let n = 0; n <= 180; n += passo) {
    const ordem = `The only person in this shot is the same main character (${RITA}${', calm and patient'.repeat(12).slice(0, n)}); any other person described below is replaced by this same character. `, texto = `${ordem}${ESTILO}. ${ACAO} 9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, smooth camera motion, no watermark, no logo, no readable text, letters, numbers, labels or signage anywhere in the frame, characters act naturally within the scene without addressing the viewer, 9:16 vertical framing ${TRAVADA}${RITA}.`
    if (texto.length > 1800 && texto.indexOf(ACAO) + ACAO.length <= 1800 - 652 && !compactarTextoDoFilme(texto, 1800, 650, [RITA]).includes(ACAO)) erros.push(`ordem de ${ordem.length}: a ação da cena saiu para a ficha caber`)
  }
  for (const detalhe of ['', ', with a silver necklace', '. A distinctive detail is a silver necklace with a small pendant', ', with a silver necklace. A distinctive detail is the calm and confident way she looks at people']) {
    const h = { ...COMPRIDA, elenco: [{ ...CASO.elenco[0], canonica: `Rita Valen, a woman in her early thirties with wavy auburn hair, thick eyebrows, and a warm smile, wearing a dark blue jacket over a grey t-shirt${detalhe}${origem('woman')}` }, CASO.elenco[1]] }
    const c = cenasDoFilme(load, h), d = decidirQuemAparece(load, h, c, (x) => { const im = String(x.marcador ?? x.imagem ?? ''); return { camera: im.slice(0, 40), nomes: /Owen Pike/.test(im) ? ['Owen Pike'] : [] } })
    for (const [k, b] of blocosDoFilme(load, h, d).entries()) for (const [i, l] of b.linhas.entries()) if (/Rita Valen|auburn|consistent design: (?!Owen)/.test(l)) erros.push(`com "${detalhe}", bloco ${k + 1}, plano ${i + 1}: a Rita é só citada e a ficha dela voltou`)
  }
  return erros
}
const tudo = (load) => [...regra(load), ...acao(load), ...historia(load), ...abertura(load), ...curto(load), ...corte(load)]
const erros = tudo(carrega())
assert.deepEqual(erros, [], erros.join('\n'))

// ─── 5 · sem o defeito, igual: a mesma peça sem a regra nova dá o mesmo texto quando a ficha tem uma frase só; com duas ou três, a sobra existia e some ───
const SEM_A_REGRA = [FICHA, "export function fimDaFicha2912(texto: string, de: number, ate: number, o: { fichas?: readonly string[]; volta?: (s: string) => string } = {}): number {\n", "export function fimDaFicha2912(texto: string, de: number, ate: number, o: { fichas?: readonly string[]; volta?: (s: string) => string } = {}): number {\n  if (ate > de - 1) return ate\n"]
let semente = 2912
const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 2 ** 32 }, um = (a) => a[Math.floor(rnd() * a.length)], entre = (a, b) => a + Math.floor(rnd() * (b - a + 1))
const NOMES = [['Rita Valen', 'woman', 'photographer'], ['Owen Pike', 'man', 'mechanic'], ['Tomas Reis', 'man', 'postman'], ['the baker', 'man', 'baker'], ['Mina', 'woman', 'girl'], ['Bolt', null, 'dog']], APARENCIA = ['with short grey hair, wearing a green coat', 'in his fifties, with a red beard and a wool cap', 'with long black braids and a yellow raincoat'], MAIS = ['. A distinctive detail is a silver ring', '. She has a thin scar over one eyebrow. A distinctive detail is a brass whistle', '. His boots are always muddy']
const LUGAR = ['a dim police room', 'a wooden pier at dawn', 'a quiet laboratory', 'an old kitchen'], CENA = [(p) => [`${p} opened the door and nobody was there that night.`, `${p} opens a rusty door in ${um(LUGAR)}`], (p) => [`He kept the lantern on for ${p} until the morning came.`, `an old lantern burns in ${um(LUGAR)}`], (p) => [`Scientists compared the samples from the truck of ${p}.`, `two scientists read a chart in ${um(LUGAR)}`], () => ['The tree is still there, and it never says a word.', `a lone tree stands near ${um(LUGAR)} at sunset`], (p) => [`Years later ${p} came back with a different story to tell.`, `${p} walks across ${um(LUGAR)} while the rain falls`]]
const VISUAIS = [['photoreal', 'A documentary about an old case.'], ['animated3d', 'A serious, dark 3D animated documentary about an old case, with realistic adult people.'], ['photoreal', 'A documentary set in 1951 about an old case.']]
function sorteado(frases) {
  const [look, ideia] = um(VISUAIS), elenco = [...NOMES].sort(() => rnd() - 0.5).slice(0, entre(0, 2)).map(([nome, g, nucleo], i) => ({ nome, nucleo, tipo: nucleo === 'dog' ? 'animal' : 'humano', origem: um(['modelo', 'autor']), protagonista: i === 0, genero: g, canonica: `${nome}, a ${nucleo} ${um(APARENCIA)}${frases ? um(MAIS) : ''}${g && rnd() < 0.7 ? origem(g) : ''}` }))
  const partes = Array.from({ length: entre(6, 9) }, () => um(CENA)(elenco.length ? um(elenco).nome : 'a man')), juntas = []
  for (let i = 0; i < partes.length;) { const g = entre(1, 2); juntas.push(Array.from({ length: Math.min(g, partes.length - i) }, (_, j) => i + j)); i += g }
  return { ideia, look, elenco, partes, juntas }
}
const SEGUNDA = /A distinctive detail is a|She has a thin scar|His boots are always/g
/** Quantos textos têm a segunda ou a terceira frase de uma ficha sem a frase anterior dela logo antes. */
const sobras = (textos, elenco) => textos.filter((x) => [...x.matchAll(SEGUNDA)].some((m) => !elenco.some((e) => { const f = e.canonica.split(/\.\s/), k = f.findIndex((y) => y.startsWith(m[0])), antes = x.slice(0, m.index).trimEnd(); return k > 0 && (antes.endsWith(`${f[k - 1]}.`) || antes.endsWith(`${f[k - 1].replace(/^[^,]*, /, '')}.`)) }))).length
{
  const agora = carrega(), antes = carrega(SEM_A_REGRA), textosDe = (load, h) => { const c = cenasDoFilme(load, h), op = { segundos: 45, marcado: h.juntas.length !== h.partes.length, fotos: true }, b = h.juntas.length > 2 ? blocosDoFilme(load, h, c, op) : []; return [...c.planos, ...c.planos.map((p) => load(FIEL).fotoFiel2612(p, c.elenco)), ...b.map((x) => x.texto)] }
  for (let i = 0; i < 16; i++) { const h = sorteado(false); assert.deepEqual(textosDe(agora, h), textosDe(antes, h), `ficha de uma frase só: o texto mudou no filme sorteado ${i}`) }
  let tinha = 0, tem = 0
  for (let i = 0; i < 16; i++) { const h = sorteado(true); tinha += sobras(textosDe(antes, h), h.elenco); tem += sobras(textosDe(agora, h), h.elenco) }
  assert.ok(tinha > 8, `o sorteio tinha de mostrar o defeito (${tinha})`); assert.equal(tem, 0, `${tem} textos ainda com metade de uma ficha`)
}

// ─── 6 · quem está em cada plano curto ───
const pessoa = (nome, nucleo, corpo, mais = {}) => ({ nome, nucleo, tipo: 'humano', origem: 'modelo', protagonista: false, genero: null, canonica: `${nome}, ${corpo}`, ...mais })
const OWEN = pessoa('Owen Pike', 'mechanic', `a man in his forties with short brown hair, wearing a green work shirt. A distinctive detail is a scar on the chin${origem('man')}`, { genero: 'man', protagonista: true })
const NORA_V = pessoa('Nora Quill', 'archivist', `a woman in her thirties with a blond bun, wearing a red cardigan. She wears round glasses${origem('woman')}`, { genero: 'woman', protagonista: true }), HENRY = pessoa('Henry Shaw', 'curator', `a man in his sixties with a white beard, wearing a brown vest${origem('man')}`, { genero: 'man' })
const LIA_V = pessoa('Lia Moss', 'girl', `a six-year-old girl with two braids, wearing a yellow dress. She is missing a front tooth${origem('woman')}`, { genero: 'woman', protagonista: true }), BOLT_V = pessoa('Bolt', 'dog', 'a small brown dog with one white ear. He wears a red collar', { tipo: 'animal', protagonista: true })
const filme2 = (elenco, partes, juntas, look = 'photoreal') => ({ ideia: 'A documentary about an old case.', look, elenco, partes, juntas })
const vazio = [['The town slept through the whole night.', 'a snowy village street at night with every lamp off'], ['The clock kept going until the morning.', 'an old tower clock covered in ice above a square']]
const DOIS = filme2([NORA_V, HENRY], [['Nora Quill opened the oldest drawer.', 'Nora Quill opens a deep walnut drawer in a dim library'], ['Then Nora Quill and Henry Shaw raised the lid together.', 'Nora Quill and Henry Shaw lift the lid of an oak chest'], ...vazio], [[0, 1], [2], [3]])
const HISTORIAS = [
  // [nome, história, o que o leitor diz de cada plano (null = a leitura não veio), quem tem ficha em cada plano]
  ['o caso inteiro, com a leitura', CASO, (x) => (/Owen Pike (?:sits|looks)/.test(x) ? ['a man at a table', 'Owen Pike'] : /investigator|scientists/.test(x) ? ['someone at work'] : ['nobody']), ['', '', 'Owen Pike', 'Owen Pike', '', '', '', '', '']],
  ['o caso inteiro, sem a leitura: na dúvida, fica', CASO, null, ['', '', 'Owen Pike', 'Owen Pike', 'Owen Pike', '', '', '', '']],
  ['sem a leitura, com outra gente dita pelo papel', { ...CASO, partes: CASO.partes.map((p, i) => (i === 4 ? [p[0], 'two scientists in long gray coats examine the bed of a rusty pickup truck'] : p)) }, null, ['', '', 'Owen Pike', 'Owen Pike', '', '', '', '', '']],
  ['a leitura erra e a imagem diz o nome', { ...CASO, partes: CASO.partes.map((p, i) => (i === 3 ? [p[0], 'Owen Pike stares at an old tape recorder on the table'] : p)) }, (x) => (/Owen Pike sits/.test(x) ? ['a man', 'Owen Pike'] : ['nobody']), ['', '', 'Owen Pike', 'Owen Pike', '', '', '', '', '']],
  ['a leitura cega não vê nem quem a imagem nomeia: vale como sem leitura', filme2([OWEN], [['Owen Pike fixed the old boat.', 'Owen Pike repairs a wooden boat on a beach'], ['The road was long that winter.', 'a figure in a dark coat walks away on a snowy road, seen from behind'], ...vazio], [[0, 1], [2], [3]]), () => ['nobody'], ['Owen Pike', 'Owen Pike', '', '']],
  ['a leitura erra e a imagem diz "he"', filme2([OWEN], [['Owen Pike fixed the old boat.', 'Owen Pike repairs a wooden boat on a beach'], ['The night was long and cold.', 'he looks out of a small window at the rain'], ...vazio], [[0, 1], [2], [3]]), (x) => (/Owen/.test(x) ? ['a man at work', 'Owen Pike'] : ['nobody']), ['Owen Pike', 'Owen Pike', '', '']],
  ['uma pessoa só, em todos os planos', filme2([OWEN], [['Owen Pike fixed the old boat.', 'Owen Pike repairs a wooden boat on a beach'], ['He never sold it to anyone.', 'a man paints the name of a boat by hand'], ...vazio], [[0, 1], [2], [3]]), (x) => (/Owen|a man/.test(x) ? ['a man at work', 'Owen Pike'] : ['nobody']), ['Owen Pike', 'Owen Pike', '', '']],
  ['a leitura erra, e a voz diz que é ele que age', filme2([OWEN], [['Owen Pike fixed the old boat.', 'Owen Pike repairs a wooden boat on a beach'], ['Owen Pike ate alone that night.', 'a man eats soup at a kitchen table'], ...vazio], [[0, 1], [2], [3]]), (x) => (/Owen/.test(x) ? ['a man at work', 'Owen Pike'] : ['a stranger']), ['Owen Pike', 'Owen Pike', '', '']],
  ['duas pessoas no mesmo plano', DOIS, (x) => (/Henry/.test(x) ? ['two people', 'Nora Quill', 'Henry Shaw'] : /Nora/.test(x) ? ['a woman', 'Nora Quill'] : ['nobody']), ['Nora Quill', 'Nora Quill + Henry Shaw', '', '']],
  ['criança: outra gente no plano, e a voz não fala dela', filme2([LIA_V], [['Lia Moss hid under the table.', 'Lia Moss hides under a wooden table'], ['The firefighters came at noon.', 'two firefighters carry a hose down a smoky stairway'], ...vazio], [[0, 1], [2], [3]]), (x) => (/Lia/.test(x) ? ['a girl', 'Lia Moss'] : /firefighters/.test(x) ? ['two firefighters'] : ['nobody']), ['Lia Moss', '', '', '']],
  ['criança: a voz fala dela, e a ficha fica', filme2([LIA_V], [['Lia Moss hid under the table.', 'Lia Moss hides under a wooden table'], ['She heard the firefighters coming.', 'two firefighters carry a hose down a smoky stairway'], ...vazio], [[0, 1], [2], [3]]), (x) => (/Lia/.test(x) ? ['a girl', 'Lia Moss'] : ['nobody']), ['Lia Moss', 'Lia Moss', '', '']],
  ['bicho: outra gente pelo papel, sem leitor', filme2([BOLT_V], [['Bolt found the suitcase first.', 'Bolt sniffs a brown suitcase at a station'], ['An officer opened the lock at once.', 'a customs officer opens a brown suitcase on a steel table'], ...vazio], [[0, 1], [2], [3]]), null, ['Bolt', '', '', '']],
  ['bicho: "it" pode ser ele', filme2([BOLT_V], [['Bolt found the suitcase first.', 'Bolt sniffs a brown suitcase at a station'], ['It barked until an officer came.', 'a customs officer opens a brown suitcase on a steel table'], ...vazio], [[0, 1], [2], [3]]), null, ['Bolt', 'Bolt', '', '']],
  ['a primeira parte é de outros, e a segunda o mostra sem o nome', filme2([OWEN], [['Owen Pike said nothing, and the divers kept going.', 'two divers in red suits step onto a frozen lake'], ['He waited in a small room until midnight.', 'a man sits at a metal table in a dim police room'], ['Owen Pike came home in the spring.', 'Owen Pike walks along a country road'], ...vazio], [[0, 1], [2], [3, 4]]), (x) => (/divers/.test(x) ? ['two divers'] : /a man|Owen/.test(x) ? ['a man', 'Owen Pike'] : ['nobody']), ['', 'Owen Pike', 'Owen Pike', '', '']],
]
const DIVISA = HISTORIAS.at(-1) // a cena em que ele só aparece na segunda parte
// A vítima só é citada: a leitura vê o suspeito, não vê ela em plano nenhum, e nenhuma imagem a mostra. A ficha dela não entra nem onde a voz diz o nome.
const LAGO = (troca = {}) => ({ ...CASO, juntas: [[0, 1], [2], [3, 4], [5]], partes: [
  ['A hiker crossing the old quarry made a terrible discovery.', 'a hiker in a red jacket follows a quarry road at dawn'],
  ['Rita Valen had been found beside the frozen lake.', 'two police cars with lights on beside a frozen lake, officers stretch yellow tape between the trees'],
  ['Detectives found a key that belonged to Owen Pike.', 'two detectives kneel on the snow and lift a small key into a clear bag'],
  ['Owen Pike admitted meeting a woman who looked like Rita Valen.', 'Owen Pike sits at a metal table in a dim interview room, a detective across the table takes notes'],
  ['Then investigators opened the back of his old pickup truck.', 'a flashlight beam sweeps over the dusty bed of a pickup truck'],
  ['The tree above the lake was the only witness.', 'a lone twisted tree on a snowy hill at sunset']].map((p, i) => troca[i] ?? p) })
const sóOwen = (x) => (/Owen Pike sits/.test(x) ? ['a man at a table', 'Owen Pike'] : ['nobody'])
HISTORIAS.push(['a vítima só é citada, e a voz diz o nome dela', LAGO(), sóOwen, ['', '', '', 'Owen Pike', '', '']],
  ['há uma mulher sem nome na imagem: pode ser ela, e a ficha fica', LAGO({ 1: ['Rita Valen left work at nine that night.', 'a woman waits alone at a bus stop in the snow'] }), sóOwen, ['', 'Rita Valen', '', 'Owen Pike', '', '']])
// O filme de verdade: o plano sem ficha leva a frase da origem ("The main person, if one is shown in this shot, is American, … people."), o plano vazio leva "No people, no human figures…", "him" é o
// homem da imagem, e o sexo dela veio vazio ou errado de antes da ficha final. Nada disso é ela no plano. A mesma história, sem a imagem escrita ao lado, vale pelas frases da casa que já são conhecidas.
const semOrigem = (p) => ({ ...p, canonica: p.canonica.split('; origin')[0] })
const ESTRADA = { ...LAGO({ 0: ['A hiker crossing the old quarry made a terrible discovery.', 'a bike rider in a red jacket follows a quarry road at dawn, with snow falling around him'] }), juntas: [[0, 1], [2], [3], [4, 5]], origem: 'American', elenco: [semOrigem({ ...CASO.elenco[0], genero: 'man' }), semOrigem(CASO.elenco[1])] }
const DA_CASA = 'as frases da casa não são gente no plano', DA_LISTA = 'sem a imagem escrita, as frases da casa conhecidas saem'
HISTORIAS.push([DA_CASA, ESTRADA, sóOwen, ['', '', '', 'Owen Pike', '', '']], [DA_LISTA, { ...ESTRADA, semImagem: true }, sóOwen, ['', '', '', 'Owen Pike', '', '']])
const leitor = (diz) => diz && ((x) => { const [camera, ...nomes] = diz(x.marcador ?? x.plano); return { camera, nomes } })
const donosDoPlano = (linha, elenco) => elenco.map((p) => p.nome).filter((n) => new RegExp(`(?:Identity|Visible|in this shot|consistent design): (?:[^\\n]*; )?${n},|the ${n.toLowerCase()} is `).test(linha)).join(' + ')
/** Pedaço de ficha de alguém num plano em que ela não está: nem inteira, nem pela metade. */
const restos = (linha, elenco, donos) => elenco.filter((p) => !donos.includes(p.nome)).flatMap((p) => p.canonica.split(';')[0].split(/[.,]\s/).slice(1).filter((x) => x.length > 12 && linha.includes(x)))
function curtos(load) {
  return HISTORIAS.flatMap(([nome, h, diz, quer]) => {
    const c = cenasDoFilme(load, h), d = decidirQuemAparece(load, h, c, leitor(diz)), linhas = blocosDoFilme(load, h, d).flatMap((b) => b.linhas), tem = linhas.map((l) => donosDoPlano(l, c.elenco))
    return [...igual(tem.join(' | '), quer.join(' | '), `${nome}: quem tem ficha em cada plano`), ...d.curtos.flatMap((x, k) => (d.fora[k]?.fora ?? []).filter((n) => String(x.marcador ?? h.partes[h.juntas[x.cena][0]][1]).includes(n)).map((n) => `${nome}: a decisão tirou ${n} do plano ${k + 1}, e a imagem diz o nome`)), ...linhas.flatMap((l, i) => restos(l, c.elenco, quer[i] ?? '').map((x) => `${nome}: o plano ${i + 1} ficou com um pedaço de ficha ("${x}")`))]
  })
}
/** O que não é ficha não muda: o cliente ('observa') recebe o filme de sempre, letra por letra; na casa, o plano da investigadora continua com a boca fechada e a roupa da época. */
function emVolta(load, caso = CASO) {
  const c = cenasDoFilme(load, caso), ler = leitor(HISTORIAS[0][2]), sem = blocosDoFilme(load, caso, c, { fotos: true }), observa = decidirQuemAparece(load, caso, c, ler, 'observa'), vale = decidirQuemAparece(load, caso, c, ler), com = blocosDoFilme(load, caso, vale, { fotos: true }), dela = com.flatMap((b) => b.linhas)[4], daCaixa = vale.evento
  const [, h7, diz7] = DIVISA, c7 = cenasDoFilme(load, h7), [b7] = blocosDoFilme(load, h7, decidirQuemAparece(load, h7, c7, leitor(diz7)), { fotos: true })
  const { temGenteNaCamera2912 } = load(PASSE)
  const outroJeito = decidirQuemAparece(load, caso, c, leitor((x) => { const d = HISTORIAS[0][2](x); return d[0] === 'nobody' ? ['an empty place in winter'] : d }))
  return [...igual(JSON.stringify(blocosDoFilme(load, caso, observa, { fotos: true })), JSON.stringify(sem), 'observa muda o filme'),
    ...igual(['an empty-handed man enters', 'a man in an empty street', 'an empty street', 'Nobody.', 'no one'].map(temGenteNaCamera2912).join(), 'true,true,false,false,false', 'quem a câmera vê'),
    ...igual(JSON.stringify(blocosDoFilme(load, caso, outroJeito, { fotos: true })), JSON.stringify(com), 'o lugar vazio dito de outro jeito ("an empty place in winter") ganhou gente'),
    ...igual(donosDoPlano(sem.flatMap((b) => b.linhas)[4], c.elenco), 'Owen Pike', 'o caso tem de mostrar o defeito: sem a decisão, a investigadora leva a ficha do suspeito'),
    ...igual(JSON.stringify(daCaixa.tiraria), '[[2,2],[5,2]]', 'a cena que ainda não tem a ficha dele, e que a fala poria depois, também conta'),
    ...(!/clearly visible/.test(b7.linhas[0]) && /Owen Pike \([^)]*\) clearly visible/.test(b7.linhas[1]) && b7.fotos.length === 1 ? [] : [`a cena dividida: a foto dele é só da segunda parte\n     ${b7.linhas.join('\n     ')}`]),
    ...igual(JSON.stringify(observa.evento.curtos_tiraria), JSON.stringify([[3, 5, 1, 1], [3, 5, 2, 1]]), 'o que o evento conta'), ...igual(JSON.stringify(daCaixa.curtos_tiraria), JSON.stringify(observa.evento.curtos_tiraria), 'o evento da casa e o do cliente'),
    ...(/Rita|Owen|mechanic|jacket|harbor/.test(JSON.stringify(daCaixa)) ? ['o evento leva texto da história'] : []),
    ...(/investigator/.test(dela) && /Mouth closed, no speaking\./.test(dela) && /People in the shot wear period-accurate/.test(dela) ? [] : [`o plano da investigadora perdeu a boca fechada ou a roupa da época: ${dela}`]),
    ...(/clearly visible/.test(dela) ? [`a foto de alguém do elenco foi amarrada ao plano da investigadora: ${dela}`] : []),
    ...igual(String(com[2].fotos.length), String(sem[2].fotos.length - 1), 'o bloco em que ele não está vai sem a foto dele')]
}
/** A última conferência do pedido de 15 s: a frase da narração e a ficha de outro papel não trazem de volta quem saiu; o nome dele na imagem traz. */
function conferencia(load) {
  const { blocoFiel2612 } = load(FIEL), so = [{ ...OWEN, canonica: `${OWEN.canonica}; a real person filmed in photorealistic live action` }], beat = ' Story beat (voice-over added later, never shown as text or spoken on screen): "Years later, a postman found the letter of Owen Pike inside a wall."', fora = { fora: ['Owen Pike'], gente: true }
  const pedido = (corpo, lido) => blocoFiel2612(`cabeçalho\n0-5 s (shot 1, hard cut): Photoreal film. ${corpo}`, so, 'public', false, false, [lido]).split('\n')[1], carteiro = 'A postman pulls an old envelope from a brick wall. Mouth closed, no speaking.', comFicha = `Visible: the postman, a man in his thirties with a grey cap. ${carteiro}`
  return [...(/Owen Pike,/.test(pedido(carteiro + beat, fora)) ? ['a frase da narração trouxe a ficha de volta'] : []), ...(/Owen Pike,/.test(pedido(carteiro + beat, null)) ? [] : ['a prova da frase da narração não prova nada']),
    ...(/Owen Pike,/.test(pedido(comFicha, fora)) || !/Visible: the postman/.test(pedido(comFicha, fora)) ? ['a ficha do carteiro virou a dele'] : []), ...(/Mouth closed/.test(pedido(carteiro, fora)) ? [] : ['o carteiro perdeu a boca fechada']),
    ...(/Identity: Owen Pike,/.test(pedido('Owen Pike opens an old envelope by a window. Mouth closed, no speaking.', fora)) ? [] : ['a imagem diz o nome dele, e a ficha não veio'])]
}
/** A leitura erra e diz que ele não está na cena 1. O que ainda segura a ficha dele? A última linha é a contraprova: sem sinal nenhum, ela sai. */
const TRANCAS = [
  ['"he will open" não é o Will', pessoa('Will Hart', 'Hart', 'a man with a thin moustache'), '', 'He will open the door at midnight.', 'A clerk reaches for a brass handle.', true],
  ['a imagem repete a aparência da ficha', pessoa('Davi Leal', 'Leal', 'a mountain guide with a red beard, wearing a yellow parka'), '', 'Davi Leal left before dawn.', 'A hiker with a red beard in a yellow parka leaves a stone village.', true],
  ['o papel da ficha', pessoa('Davi Leal', 'Leal', 'a mountain guide with a red beard, wearing a yellow parka'), '', 'Davi Leal left before dawn.', 'The guide ties a rope around a pine tree.', true],
  ['o papel com "of"', pessoa('Irma Sole', 'Sole', 'a woman with silver hair'), 'owner of a small bakery', 'Irma Sole opened before the sun.', 'The owner kneads dough on a floured table.', true],
  ['a voz diz que ele age, e há alguém sem nome', pessoa('Davi Leal', 'Leal', 'a tall climber', { genero: 'man' }), '', 'Davi Leal ate alone that night.', 'A man eats soup at a kitchen table.', true],
  ['sem sinal nenhum', pessoa('Davi Leal', 'Leal', 'a tall climber', { genero: 'man' }), '', 'Nobody in town forgot Davi Leal.', 'A framed portrait hangs above a fireplace.', false],
]
const trancas = (load) => TRANCAS.flatMap(([nome, p, papel, fala, imagem, fica]) => {
  const ficha = ` Identity: ${p.canonica}.`, planos = [imagem + ficha, `${p.nome} stands by a door.${ficha}`], l = { modo: 'vale', status: 'ok', total: 2, ms: 1, usd: null, elenco: [{ indice: 1, nome: p.nome, papel }], cenas: [{ cena: 1, camera: 'x', nomes: [] }, { cena: 2, camera: 'x', nomes: [p.nome] }] }
  const r = load(PASSE).vetoDaFicha2812(l, planos, [{ fala }, { fala: `${p.nome} came back.` }], [p], null)
  return igual(String(!r.vetos.length), String(fica), `${nome}: a ficha fica?`)
})
{ const e = [...curtos(carrega()), ...emVolta(carrega()), ...conferencia(carrega()), ...trancas(carrega())]; assert.deepEqual(e, [], e.join('\n')) }

/** Sem a lista de frases conhecidas, a imagem escrita basta: só a história que não a tem falha. */
const SEM_LISTA = [PASSE, "FRASES_DA_CASA_2912.reduce((x, re) => x.replace(re, ' '), acaoDoPlano0312(plano, elenco))", 'acaoDoPlano0312(plano, elenco)']
const soAImagem = (load) => curtos(load).filter((x) => x.startsWith(DA_CASA))
assert.deepEqual(soAImagem(carrega(SEM_LISTA)), [], 'a imagem escrita não basta')

// ─── contraprovas ───
const semVerboConhecido = { ...CASO, partes: CASO.partes.map(([v, p]) => [v, p.replace('coat examines', 'coat inspects')]) }
assert.deepEqual(emVolta(carrega(), semVerboConhecido), [])
const CONTRAPROVAS = [
  ['o corte pelo tamanho parte a ficha', corte, [CURTO, 'comAFicha.end === comoAntes.end && comAFicha.tail.length < max ? comAFicha : comoAntes', 'comoAntes']],
  ['a ficha inteira tira a ação da cena', corte, [CURTO, 'comAFicha.end === comoAntes.end && comAFicha.tail.length < max ? comAFicha : comoAntes', 'comAFicha']],
  ['a ficha acaba no primeiro ponto', regra, SEM_A_REGRA],
  ['a ficha acaba no primeiro ponto (a história)', historia, SEM_A_REGRA],
  ['sem a ficha do elenco', regra, [FICHA, 'o.fichas?.length ? faltam(', 'false ? faltam(']],
  ['sem a peça da casa', regra, [FICHA, 'return fins.find(fechada) ?? ate', 'return ate']],
  ['qualquer frase é da ficha', regra, [FICHA, 'if (noPlano === naFicha || noPlano.startsWith(`${naFicha};`)) return true', 'return true']],
  ['a ação que continua a ficha some', regra, [FICHA, 'noPlano.startsWith(`${naFicha};`)', 'noPlano.startsWith(naFicha)']],
  ['"Dr." fecha a ficha na metade do plano', curto, ['lib/kling4QuatroPlanos.ts', '(?:Dr|Mr|', '(?:Mr|']],
  ['a ficha acaba em qualquer inicial', curto, ['lib/kling4QuatroPlanos.ts', '(?!${OUTRA_FRASE})', '']],
  ['a cláusula do lugar vale mais que a ação', curto, ['lib/kling4QuatroPlanos.ts', 'reserva ? [reserva, 0] : [0]', '[reserva]']],
  ['toda câmera é ordem', acao, [CABECALHO, '(?!.*\\s(?:as|while|until|when|where|and)\\s)', '']],
  ['sem espaço não é ação', acao, [CABECALHO, '.length >= 8', '.length >= 800']],
  ['a ordem do autor vira ação', acao, [CABECALHO, ' || ORDEM_DO_AUTOR.test(f)', '']],
  ['a leitura cega manda', curtos, [PASSE, 'veio && (!comNome.length || comNome.some((x) => veio[x.i].nomes.includes(x.nome))) ? veio : null', 'veio']],
  ['o lugar descrito vira gente', emVolta, [PASSE, '(?:(?:an?|the)\\s+)?(?:nobody|', '(?:nobody|']],
  ['o rótulo curto vai até a peça', regra, [FICHA, 'if (!SEM_ACAO_DEPOIS.test(trecho)) return ate\n', '']],
  ['passa da época', regra, [FICHA, 'Period setting:|period piece set|', '']],
  ['passa do rótulo seguinte', regra, [FICHA, '(?<![\\p{L}])(?:Identity|Visible(?:, seen from behind)?):|Period setting:', 'Period setting:']],
  ['a peça que falta desmente a frase', regra, [FICHA, 'const la = pecasDe(noPlano), ca = pecasDe(naFicha)', 'return false\n  const la = pecasDe(noPlano), ca = pecasDe(naFicha)']],
  ['quem abre igual engana', regra, [FICHA, 'resto = onde + n > ate ? outras : [...resto, ...outras]; ate = onde + n', 'if (!resto.length) resto = outras; ate = onde + n']],
  ['a última conferência para no primeiro ponto', historia, [FIEL, 'const de = m.index ?? 0, ate = k < 2 ? fimDaFicha2912(', 'const de = m.index ?? 0, ate = k < 0 ? fimDaFicha2912(']],
  ['a frase da casa é ação', acao, [CABECALHO, 'if (!daCasa(f, estilo) && ', 'if (']],
  ['o estilo do filme não é reconhecido', acao, [CABECALHO, '` ${estilo}`.includes(` ${n}`) || ', '']],
  ['o texto maior não conta', acao, [CABECALHO, 'primeira(o.inteiro, estilo) ?? curta', 'curta']],
  ['a sobra da ficha conta como ação', acao, [CABECALHO, 'curta && !curta.depoisDaFicha ? curta', 'curta ? curta']],
  ['a frase longa para no meio da palavra', acao, [CABECALHO, '  if (letras.length <= TETO) return f\n', '  return letras.slice(0, TETO).join(\'\')\n']],
  ['"Mr." acaba a frase', acao, [CABECALHO, '(?:Dr|Mr|Mrs|', '(?:Dr|Mrs|']],
  ['a linha volta com o estilo', abertura, [BLOCOS, 'ultimaAcao2912(ultimoPromptAnterior, { inteiro: ultimoInteiro2912, estilo }) :', '(ultimaAcao2912(ultimoPromptAnterior, { estilo }) ?? resumoContextoAnterior(ultimoPromptAnterior)) :']],
  ['o bloco esquece o texto maior', abertura, [BLOCOS, 'camera2912.nasceu === ultimoPromptAnterior ? camera2912.inteiro : null', 'camera2912.nasceu === ultimoPromptAnterior ? null : null']],
  ['"Dr." fecha a ficha no texto curto', curto, [CURTO, '(?<!\\b(?:Dr|Mr|', '(?<!\\b(?:Mr|']],
  ['a ficha com origem se parte', curto, [ORDEM, '(?:${ABREV_FICHA}|[^.\\n])*\\.?`, \'i\')\nconst ROUPA', '(?:${ABREV_FICHA}|[^.;\\n])*\\.?`, \'i\')\nconst ROUPA']],
  ['a decisão não chega ao plano', curtos, [CURTO_2912, '  if (saem.length) for (const trecho of', '  if (false) for (const trecho of']],
  ['da lista não sai ninguém', curtos, [CURTO_2912, '  const ficam = pedacos.filter((x) => {\n', '  const ficam = pedacos.filter((x) => {\n    if (x) return true\n']],
  ['a parte que o mostra não recebe a ficha de volta', curtos, [CURTO_2912, 'for (const x of lido.volta) if', 'for (const x of [] as string[]) if']],
  ['quem é só citado ganha ficha', curtos, [PASSE, 'const citado = !!lido && soCitado2912(', 'const citado = false && soCitado2912(']],
  ['a frase da casa sobre a origem vira gente', curtos, [PASSE, "FRASES_DA_CASA_2912.reduce((x, re) => x.replace(re, ' '), acaoDoPlano0312(plano, elenco))", 'acaoDoPlano0312(plano, elenco)']],
  ['a imagem escrita não vale', soAImagem, [PASSE, "so.length >= 12 && limpa(plano).includes(so) ? so : FRASES_DA_CASA_2912.reduce((x, re) => x.replace(re, ' '), acaoDoPlano0312(plano, elenco))", 'acaoDoPlano0312(plano, elenco)']],
  ['o sexo vem do palpite, e não da ficha', curtos, [PASSE, "return m ? (/^[wgl](?!uy)/iu.test(m[1]) ? 'woman' : 'man') : p.genero ?? null", 'return p.genero ?? null']],
  ['uma mulher sem nome na imagem não segura', curtos, [PASSE, ' || semNomeNaImagem2912(im, p)))', '))']],
  ['o nome na imagem não segura', curtos, [PASSE, 'if (!imagem || imagemOMostra2912(p, papel, imagem) || ', 'if (!imagem || ']],
  ['"he" na imagem não segura', curtos, [PASSE, ' || (pronomeDele2912(imagem, p) && !(vistoNoFilme && pronomeDoPapel2912(imagem, p, papel)))', '']],
  ['só a leitura decide', curtos, [PASSE, "if (vistoNoFilme) return semNomeNaImagem2912(imagem, p) && (ageNaFala2912(fala, p) || (falaDele && !falaDizONome2912(fala, p))) ? null : 'leitor'", "if (vistoNoFilme) return 'leitor'"]],
  ['a frase que fala dela não segura', curtos, [PASSE, '      if (falaDele) return null\n', '']],
  ['sem leitura, ninguém sai', curtos, [PASSE, "return lido ? 'leitor' : outraGentePeloPapel2912(imagem, proprias) ? 'regra' : null", "return lido ? 'leitor' : null"]],
  ['sem leitura, sai na dúvida', curtos, [PASSE, "outraGentePeloPapel2912(imagem, proprias) ? 'regra' : null", "'regra'"]],
  // Sem a pista estrutural de “examines”, só a leitura da câmera garante a boca fechada.
  ['a gente sem ficha perde a boca fechada', l => emVolta(l, semVerboConhecido), [FIEL, 'alguem: lido.alguem || a.leitura!.gente', 'alguem: lido.alguem']],
  ['a foto segue a cena, e não a parte', emVolta, [BLOCOS, 'parte.semFoto2812 ?? g.cena.semFoto2812', 'g.cena.semFoto2812']],
  ['a cena sem a ficha não conta', emVolta, [PASSE, 'if (x.nomes.includes(nome) || meus.some(', 'if (x.nomes.includes(nome) || !meus.length || meus.some(']],
  ['a conferência devolve quem saiu', conferencia, [FIEL, '(fora.length ? nomes.filter((n) => !fora.includes(n)) : [...nomes])', '[...nomes]']],
  ['a ficha do carteiro sai junto', conferencia, [FIEL, 'conhecidos.length > fora.length', 'conhecidos.length > 0']],
  ['a leitura manda mais que o nome na imagem', conferencia, [FIEL, "&& !quemEstaNoPlano2612(acao.replace(NARRACAO_NO_PLANO, ' '), conhecidos, []).nomes.includes(n)", '']],
  ['a frase da narração conta como imagem', conferencia, [FIEL, "acao.replace(NARRACAO_NO_PLANO, ' ')", 'acao']],
  ['o nome vale sem a maiúscula', trancas, [PASSE, 'return !temNomeProprio(p) || l !== l.toLowerCase() || l.toUpperCase() === l.toLowerCase()', 'return !!l']],
  ['a aparência não segura', trancas, [PASSE, 'return dele.size > 0 && duasPalavras2912(imagem).some((x) => dele.has(x))', 'return false']],
  ['o papel da ficha não segura', trancas, [PASSE, 'cabeca(papel), cabeca(aparenciaDaFicha2912(p))]', 'cabeca(papel)]']],
  ['o papel com "of" vira "bakery"', trancas, [PASSE, '[norm(p.nucleo), cabeca(papel),', '[norm(p.nucleo), papel,']],
  ['quem age na fala não segura', trancas, [PASSE, "          || (ageNaFala2912(norm(textos[i].fala), p) && semNomeNaImagem2912(visual, p))) return", '          ) return']],
]
for (const [nome, prova, ...trocas] of CONTRAPROVAS) assert.ok(prova(carrega(...trocas)).length > 0, `contraprova viva: ${nome}`)
console.log(`ok: ${SEM_A_FICHA.length} formas de ficha, ${FRASES.length} últimas ações, 32 filmes sorteados, ${HISTORIAS.length} histórias plano a plano, ${TRANCAS.length} trancas, ${CONTRAPROVAS.length} contraprovas reprovadas`)
