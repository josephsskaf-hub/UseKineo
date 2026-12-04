// KINEO-NOTA8-N1-0312 [dono 03/12: "Eu quero que você deixe os motores nota média 8, 8,5 … melhore tudo que tem para melhorar para depois fazer teste"]
// Guardião do pacote N1 do diagnóstico docs/semana-3/MOTORES-NOTA-8-CAUSAS-0312.md. Node puro, sem rede, sem render: executa as libs REAIS e confere o
// TEXTO que iria ao motor ANTES e DEPOIS, com casos tirados dos filmes do diagnóstico (resumidos, sem conta nem texto do cliente copiado):
//  C5+C6 · KINEO-PRIMEIRO-PLANO-E-ESCRITA-0312 — a regra do descritor por seção ganha o 1º plano com o sujeito (nº 25, 26) e nada de superfície escrita (nº 11, 12).
//  C1    · KINEO-PLANO-DA-FALA-COM-FICHA-0312 — filme de cliente com ficha segue o A2 quando a ficha só onde cita está ativa (nº 15, 27, 33): a metade nasce  [CEO 03/12 15:26: a chave estreia em 'off'; o guardião prova os dois estados com o modo injetado]
//          da descrição, não do molde "Main subject of this shot: <pista>"; a ficha fica só no plano que a cita.
//  C4(b) · KINEO-FICHA-FORA-DO-PEDIDO-0312 — a frase "exactly as the author wrote" que não está no pedido é recusada (nº 19).
//  C4(e) · KINEO-CASCA-E-GENTE-NA-LINHA-0312 — camarão não recebe "natural fur" (nº 21); o Noah homem não vira "a living creature" (nº 27).
//  C2    · KINEO-FICHA-FORA-DO-OUTRO-0312 — plano citado só por pronome em que outro humano age perde a ficha (nº 2).
// Não regressão: filme sem ficha, dois personagens, pedido sem pista de clima, ficha legítima com frase do pedido, bicho de pelo com pelo, figura fiel.
// Volta da revisão Gemini (docs/semana-3/REVISAO-PEDIDO-AJ-b6091ffdd-0312.md): os 3 bloqueadores viram casos fixos (C4b.10–16, C4e.7–10, C2.10–11) e os
// mutantes MJ1, MJ3, MJ4, MJ5 do revisor entram na lista (MJ3 é equivalente ao retorno de cima da função: morre pela checagem de texto C4b.16).
// Mutantes no fim: cada chave desligada e cada peça tirada derruba ao menos uma checagem. `node scripts/test-nota8-n1-0312.mjs --mostrar` imprime o antes/depois.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(ROOT)
const MOSTRAR = process.argv.includes('--mostrar')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n')
const LIB = 'lib/kling4PlanoDaFala1911.ts', QP = 'lib/kling4QuatroPlanos.ts', FSOC = 'lib/cinematic/fichaSoOndeCita3011.ts', FDP = 'lib/cinematic/fichaDoPedido.ts'
const TRAVA = 'lib/cinematic/elencoTrava.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const PROTECAO = 'no readable text, letters, numbers, labels or signage Mouth closed, no speaking.'

// ── C1: os filmes que voltaram por 'com_ficha' (resumidos). Cena = o plano compactado da cena-mãe; seções = fala + pista; descricao = o que o descritor
// por seção escreveria (no render, quem escreve é o modelo; aqui, um texto de ensaio para provar a montagem — só o dry_run e o render provam o modelo).
const RAPAZ = 'the young man, a man in his early twenties with short black hair, wearing a grey hoodie and jeans; a real person filmed in photorealistic live action'
const NOE = 'Noah, an old man with a long white beard and a simple wool robe; a real person filmed in photorealistic live action'
const DET = 'the driver, a person in their early thirties with messy brown hair, wearing a dark blue jacket over a grey t-shirt; a real person filmed in photorealistic live action'
const C1_CASOS = [
  { nome: 'nº 15 (Gemini, com_ficha): o rapaz some dos planos 3 e 4',
    elenco: [{ nome: 'the young man', nucleo: 'man', tipo: 'humano', origem: 'autor', protagonista: true }],
    cenas: [`Photoreal film. Identity: ${RAPAZ}. A young man sits alone on his bed at night, staring at the wall. ${PROTECAO}`, `Photoreal film. Identity: ${RAPAZ}. The young man walks out of his apartment into the night. ${PROTECAO}`],
    secoes: [
      { voiceover: 'A young man felt lost every single night.', pexelsQuery: 'man alone in dark bedroom', descricao: 'The young man sits on the edge of his bed at night, head in his hands.' },
      { voiceover: 'Then he decided to go out and look for answers.', pexelsQuery: 'man opening door at night', descricao: 'The young man pulls on his hoodie and steps out of his apartment door.' },
      { voiceover: 'He walked the city with his friends until dawn.', pexelsQuery: 'urban night scene', descricao: 'The young man walks down a neon-lit street at night beside two laughing friends.' },
      { voiceover: 'He ended the night kneeling in an empty church.', pexelsQuery: 'church interior cross', descricao: 'The young man kneels alone in the aisle of an empty church under a wooden cross.' },
    ],
    planoComFicha: [true, true, true, true] },
  { nome: 'nº 27 (Kling 4, com_ficha): o último plano vira "rainbow over calm sea" sem o Noé',
    elenco: [{ nome: 'Noah', nucleo: 'Noah', tipo: 'humano', origem: 'autor', protagonista: true }],
    cenas: [`Photoreal film. Identity: ${NOE}. Noah hammers planks onto a huge wooden ark under a grey sky. ${PROTECAO}`, `Photoreal film. Identity: ${NOE}. Noah stands on the deck of the ark as the flood waters calm. ${PROTECAO}`],
    secoes: [
      { voiceover: 'Noah was told to build an ark.', pexelsQuery: 'wooden ship construction', descricao: 'Noah hammers long planks onto the hull of a huge wooden ark.' },
      { voiceover: 'Animals came two by two.', pexelsQuery: 'animals walking in pairs', descricao: 'Pairs of elephants, lions and sheep walk up a wooden ramp into the ark.' },
      { voiceover: 'For forty days the rain did not stop.', pexelsQuery: 'storm over ocean', descricao: 'The ark rocks on huge dark waves under heavy rain.' },
      { voiceover: 'Then Noah saw a rainbow over the calm sea.', pexelsQuery: 'rainbow over calm sea', descricao: 'Noah stands on the deck of the ark looking up at a rainbow over the calm sea.' },
    ],
    planoComFicha: [true, false, false, true] },
  { nome: 'nº 33 (Kling 4, com_ficha + roupa sorteada): planos 2 e 3 no molde da perseguição',
    elenco: [{ nome: 'the driver', nucleo: 'driver', tipo: 'humano', origem: 'deterministica', protagonista: true }],
    cenas: [`Photoreal film. Identity: ${DET}. The driver grips the wheel of a supercar at a red light. ${PROTECAO}`, `Photoreal film. Identity: ${DET}. The driver speeds through the city at night. ${PROTECAO}`],
    secoes: [
      { voiceover: 'The driver had one rule: never stop.', pexelsQuery: 'man in sports car', descricao: 'The driver grips the steering wheel of a black supercar at a red light.' },
      { voiceover: 'Police cars appeared behind him.', pexelsQuery: 'police cars in pursuit', descricao: 'Police cars with flashing lights swerve behind the black supercar driven by the driver.' },
      { voiceover: 'He cut across the busy avenue.', pexelsQuery: 'supercar on busy avenue', descricao: 'The driver swerves the black supercar across a busy avenue between buses.' },
      { voiceover: 'And vanished into the tunnel.', pexelsQuery: 'car entering tunnel', descricao: 'The black supercar disappears into a dark tunnel as the police cars brake.' },
    ],
    planoComFicha: [true, true, true, false] },
]
// não regressão: filme sem ficha (o polvo) e filme com 2 personagens nomeados
const POLVO = { cenas: [`Photoreal film. An octopus drifts over a coral reef. ${PROTECAO}`, `Photoreal film. The octopus changes colour on a rock. ${PROTECAO}`] }

// ── C4(b) nº 19: a ficha nasceu do NOSSO gancho; o pedido (resumido, sem o teor) não tem a frase ──
const PEDIDO_19 = 'a short film about a factory where robots are built and one of them is different from the others'
const ROBO = { nome: 'the robot', nucleo: 'robot', tipo: 'criatura', origem: 'autor', protagonista: true, canonica: 'the robot, exactly as the author wrote: "robot with a shocking twist"' }
const MARA = { nome: 'Mara', nucleo: 'guard', tipo: 'humano', origem: 'autor', protagonista: true, canonica: 'Mara, exactly as the author wrote: "young Black female security guard with braided hair"' }
const PEDIDO_MARA = 'Mara, a young Black female security guard with braided hair, enters the abandoned mall at midnight'

// ── C2 nº 2: a egípcia citada só por "her" no plano dos cientistas ──
const EGIPCIA = 'the egyptian woman, a woman in her twenties with long black hair, wearing a white linen dress; a real person filmed in photorealistic live action'
const C2_ELENCO = [{ nome: 'the egyptian woman', nucleo: 'woman', tipo: 'humano', origem: 'deterministica', protagonista: true }]
const C2_TEXTOS = [
  { fala: 'An Egyptian woman was buried with a secret.', marcador: 'ancient egyptian tomb' },
  { fala: 'She guarded the tomb of a pharaoh.', marcador: 'pharaoh tomb entrance' },
  { fala: 'She meets the king at dawn.', marcador: 'egyptian throne room' },
  { fala: 'Three thousand years later, her tomb was opened.', marcador: 'scientists examine mummy' },
]
const C2_PLANOS = [
  `Photoreal film. Identity: ${EGIPCIA}. A young woman is laid to rest in a painted stone tomb. ${PROTECAO}`,
  `Photoreal film. Identity: ${EGIPCIA}. The woman stands guard at the entrance of a pharaoh's tomb. ${PROTECAO}`,
  `Photoreal film. Identity: ${EGIPCIA}. She bows before the king in a torch-lit throne room. ${PROTECAO}`,
  `Photoreal film. Identity: ${EGIPCIA}. A group of scientists examines a mummy in a bright laboratory. ${PROTECAO}`,
]
// dois personagens nomeados (Natal): ninguém perde por pronome quando a ação nomeia os dois
const NATAL_ELENCO = [{ nome: 'Emily', nucleo: 'Emily', tipo: 'humano', origem: 'autor', protagonista: true, genero: 'woman' }, { nome: 'Daniel', nucleo: 'Daniel', tipo: 'humano', origem: 'autor', genero: 'man' }]
const NATAL_TEXTOS = [{ fala: 'Emily found a photo of Daniel in an old coat.', marcador: 'vintage shop' }, { fala: 'She called him that night.', marcador: 'woman on phone' }]
const NATAL_PLANOS = [`Photoreal film. Identity: Emily, a woman in her thirties; Daniel, a man in his thirties. Emily finds a photo strip of Daniel in a coat pocket. ${PROTECAO}`, `Photoreal film. Identity: Emily, a woman in her thirties. Emily holds a phone to her ear in a dim kitchen at night. ${PROTECAO}`]

async function prova(over = {}) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  const load = createOfflineLoader({ evaluationTimeoutMs: 120000, globals: { Response, setTimeout, clearTimeout, AbortController }, source: (rel, src) => over[rel] ?? src })
  let L, Q, F, D, T, S
  try { L = load('@/' + LIB); Q = load('@/' + QP); F = load('@/' + FSOC); D = load('@/' + FDP); T = load('@/' + TRAVA); S = load('@/lib/cinematic/sceneStyle.ts') } catch (e) { return [`libs não carregam: ${e.message}`] }
  const rota = over[ROTA] ?? read(ROTA)

  // ════ C5 + C6 · a regra do descritor por seção ════
  const R = L.REGRA_DO_PLANO_DA_FALA
  no(L.PRIMEIRO_PLANO_E_ESCRITA_0312 !== true, 'C5.0 a chave KINEO-PRIMEIRO-PLANO-E-ESCRITA-0312 ligada no commit')
  no(!R.endsWith(L.REGRA_PRIMEIRO_PLANO_E_ESCRITA_0312) || !/the FIRST item shows the central subject of the Topic/.test(R), 'C5.1 a regra do 1º plano vai ao sistema do descritor por seção')
  no(!/A mood hint \(a forest, fog, mist, sky, field, rainbow, landscape or an empty place\) is never the whole first shot/.test(R), 'C5.2 nº 25/26: a pista de clima (floresta, névoa) nunca é o plano 1 inteiro')
  no(!/unless that place is itself what the request is about/.test(R), 'C5.3 não regressão: pedido SOBRE um lugar (vulcão, Triângulo) mantém o lugar como sujeito')
  no(!R.includes('never ask for readable writing in a shot: no title, sign, label, page, map, dial, screen text, newspaper, headline, banner or brand name to be visible or read.') || !/never write that something is labeled/.test(R), 'C6.1 nº 11/12/1/25: nada de título, placa, rótulo, página, mapa, mostrador, tela, jornal, manchete, faixa, marca; nunca "labeled" (mutante MJ1 do revisor)')
  no(!/closed, from the side or out of focus/.test(R), 'C6.2 o objeto escrito aparece fechado, de lado ou fora de foco')
  no(!L.REGRA_DO_PLANO_DA_FALA_COM_CAMERA_2511.includes(L.REGRA_PRIMEIRO_PLANO_E_ESCRITA_0312) || !L.REGRA_DO_PLANO_DA_FALA_COM_CAMERA_2511.trimEnd().endsWith('say nothing about the camera.'), 'C5.4 a variante com a câmera (casa) também leva as linhas, e a câmera continua por último')
  no(R.split('KINEO-PLANO-DA-FALA-1911').length !== 2 || !R.startsWith('\n- KINEO-PLANO-DA-FALA-1911: each item is ONE short shot'), 'C5.5 a regra de 19/11 fica inteira na frente')
  no(!/'\\n- KINEO-PRIMEIRO-PLANO-0312/.test(read(LIB)), 'C5.6 a linha nova é marcada (o modelo e o eco do dry_run a reconhecem)')

  // ════ C1 · filme com ficha pelo caminho novo ════
  no(L.PLANO_DA_FALA_COM_FICHA_0312 !== 'off', "C1.0 [CEO 03/12 15:26] a chave KINEO-PLANO-DA-FALA-COM-FICHA-0312 estreia em 'off' (2 nomeados na cena fundida, Pedido AJ 2(d)); ligar = 'onde_cita' depois do N2")
  no(!L.comFichaPeloCaminhoNovo('onde_cita', true) || L.comFichaPeloCaminhoNovo('onde_cita', false) || L.comFichaPeloCaminhoNovo('off', true) || L.comFichaPeloCaminhoNovo('onde_cita', undefined), 'C1.1 só com a chave E a ficha só onde cita ativa no filme')
  // a guarda da rota, avaliada pela expressão da própria linha (cliente, casa; passe ligado ou não)
  { const m1 = /const comFicha0312 = (comFichaPeloCaminhoNovo\(PLANO_DA_FALA_COM_FICHA_0312, typeof fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011 === true\))/.exec(rota)
    const m2 = /const soSemFicha1911 = (soSemFicha\(kling4DescritorForte1911 \? KLING4_DESCRITOR_FORTE_1911 : KLING4_PLANO_DA_FALA_1911, isDryRunAccount\(user\.email\)\) && !comFicha0312)\n/.exec(rota)
    const iC = rota.indexOf('const comFicha0312 = '), iS = rota.indexOf('const soSemFicha1911 = '), iG = rota.indexOf("      if (soSemFicha1911 && kling4Prompts.some(cenaTemFicha)) voltaAoHoje1911('com_ficha')"), iD = rota.indexOf('try { d0 = await prazo1911.corrida(descricoesDasSecoesK4, A1A2_ESPERA_DO_DESCRITOR_MS) }')
    no(!m1 || !m2, 'C1.2 a rota: comFicha0312 pela chave e pelo passe do filme; soSemFicha1911 de hoje && !comFicha0312')
    no(!(iC > 0 && iS > iC && iG > iS && iD > iG), 'C1.3 a ordem: chave, guarda, volta ao hoje e só depois a espera do descritor')
    no(!rota.includes('if (comFicha0312 && rastro1911 && kling4Prompts.some(cenaTemFicha)) rastro1911.versao = `${rastro1911.versao}+${PLANO_DA_FALA_COM_FICHA_0312_VERSAO}`'), 'C1.4 o claim diz que o filme com ficha seguiu o caminho novo por esta chave')
    no(!/import \{[^}]*comFichaPeloCaminhoNovo, PLANO_DA_FALA_COM_FICHA_0312, PLANO_DA_FALA_COM_FICHA_0312_VERSAO[^}]*\} from '@\/lib\/kling4PlanoDaFala1911'/.test(rota), 'C1.5 a rota importa a chave da lib')
    if (m1 && m2) {
      const guardaEm = (modo0312, modoA2, casa, passe, comFicha) => new Function('comFichaPeloCaminhoNovo', 'PLANO_DA_FALA_COM_FICHA_0312', 'fichaSoOndeCita3011', 'soSemFicha', 'kling4DescritorForte1911', 'KLING4_DESCRITOR_FORTE_1911', 'KLING4_PLANO_DA_FALA_1911', 'isDryRunAccount', 'user', `const comFicha0312 = ${m1[1]}; return (${m2[1]}) && ${comFicha}`)(L.comFichaPeloCaminhoNovo, modo0312, passe, L.soSemFicha, true, modoA2, modoA2, () => casa, { email: 'x' })
      const guarda = (...a) => guardaEm('onde_cita', ...a) // o comportamento LIGADO, com o modo injetado (o padrão do commit é 'off')
      no(guarda('sem_ficha', false, true, true), 'C1.6 cliente com ficha e o passe ativo: NÃO volta ao caminho de hoje')
      no(!guarda('sem_ficha', false, false, true), 'C1.7 cliente com ficha SEM o passe (qualidade herdada, elenco vazio): volta ao de hoje, como em 02/12')
      no(guarda('sem_ficha', true, false, true) || guarda('sem_ficha', false, true, false), 'C1.8 a casa e o filme sem ficha: como hoje (caminho novo)')
      // DESLIGADO ('off', o padrão): a guarda é a de 02/12 em todo caso — cliente com ficha volta ao caminho de hoje mesmo com o passe
      for (const modoA2 of ['sem_ficha', 'off', 'all']) for (const casa of [true, false]) for (const passe of [true, false, undefined]) for (const cf of [true, false])
        no(guardaEm('off', modoA2, casa, passe, cf) !== (L.soSemFicha(modoA2, casa) && cf), `C1.17 'off' = a guarda de 02/12 (${modoA2}, casa=${casa}, passe=${passe}, ficha=${cf})`)
      for (const modoA2 of ['sem_ficha', 'off', 'all']) for (const casa of [true, false]) for (const passe of [true, false, undefined]) for (const cf of [true, false])
        no(guardaEm(L.PLANO_DA_FALA_COM_FICHA_0312, modoA2, casa, passe, cf) !== (L.soSemFicha(modoA2, casa) && cf), `C1.18 o PADRÃO do commit = a guarda de 02/12 (${modoA2}, casa=${casa}, passe=${passe}, ficha=${cf})`)
      no(L.comFichaPeloCaminhoNovo(L.PLANO_DA_FALA_COM_FICHA_0312, true), 'C1.19 com o padrão, o rastro nunca ganha +com_ficha_0312_v1 (comFicha0312 = false)')
    }
  }
  // o texto ANTES (caminho de hoje: o molde da pista) e DEPOIS (A2: a descrição), com a ficha só onde cita
  const mostrar = []
  for (const caso of C1_CASOS) {
    const falas = caso.cenas.map((_, i) => caso.secoes.slice(i * 2, i * 2 + 2).map((s) => s.voiceover).join(' '))
    const semDesc = caso.secoes.map(({ voiceover, pexelsQuery }) => ({ voiceover, pexelsQuery }))
    const passe = (planos, secoes) => F.fichaSoOndeCita({ planos, textos: secoes.map((s) => ({ fala: s.voiceover, marcador: s.pexelsQuery })), elenco: caso.elenco, roteiro: caso.secoes.map((s) => `[Pexels: ${s.pexelsQuery}] ${s.voiceover}`).join('\n'), acrescentarSer: false }).planos
    const antesQ = Q.planosPorSecao({ prompts: caso.cenas, stills: [], falas, secoes: semDesc, objetoConcreto: true })
    const depoisQ = Q.planosPorSecao({ prompts: caso.cenas, stills: [], falas, secoes: caso.secoes, objetoConcreto: true })
    if (!antesQ || !depoisQ) { p.push(`C1 ${caso.nome}: planosPorSecao não dividiu`); continue }
    const antes = passe(antesQ.prompts, semDesc), depois = passe(depoisQ.prompts, caso.secoes)
    no(!L.cenaTemFicha(caso.cenas[0]), `C1.9 ${caso.nome}: a cena tem ficha (era o motivo com_ficha)`)
    no(!antes.some((x) => x.includes('Main subject of this shot:')), `C1.10 ${caso.nome}: o ANTES tem o molde da pista (o defeito reproduzido)`)
    no(depois.some((x) => x.includes('Main subject of this shot:')), `C1.11 ${caso.nome}: o DEPOIS não tem o molde da pista`)
    depois.forEach((x, j) => {
      no(!x.includes(caso.secoes[j].descricao.replace(/\.$/, '')), `C1.12 ${caso.nome} plano ${j + 1}: a ação é a descrição da seção`)
      no(L.cenaTemFicha(x) !== caso.planoComFicha[j], `C1.13 ${caso.nome} plano ${j + 1}: ficha ${caso.planoComFicha[j] ? 'fica (a seção cita)' : 'sai (a seção não cita)'}`)
      no(!x.endsWith(PROTECAO) || Array.from(x).length > Q.PLANO_DA_FALA_TETO, `C1.14 ${caso.nome} plano ${j + 1}: proteção do fim e teto de ${Q.PLANO_DA_FALA_TETO}`)
      no(/a real person filmed in photorealistic live action/.test(x), `C1.15 ${caso.nome} plano ${j + 1}: a cláusula de estilo sai da ficha no plano com descrição (cabe no teto)`)
    })
    mostrar.push({ caso: caso.nome, antes, depois })
  }
  // não regressão: sem ficha = nada muda na guarda; o polvo não tem ficha
  no(L.cenaTemFicha(POLVO.cenas[0]) || L.cenaTemFicha(POLVO.cenas[1]), 'C1.16 não regressão: filme sem ficha segue o caminho novo como antes')

  // ════ C4(b) · a frase do nosso roteiro não é ficha ════
  no(D.FICHA_FORA_DO_PEDIDO_TRAVA_0312 !== true, 'C4b.0 a chave KINEO-FICHA-FORA-DO-PEDIDO-0312 ligada no commit')
  { const r = D.elencoComFichaDoPedido(PEDIDO_19, [ROBO], { aparencia1311: true })
    no(r.elenco[0].canonica !== 'the robot' || r.trocas.length !== 1 || r.trocas[0][0] !== ROBO.canonica, `C4b.1 nº 19: "robot with a shocking twist" (nosso gancho) recusada, fica o papel: ${r.elenco[0].canonica}`)
    const plano = `Photoreal film. Identity: ${ROBO.canonica}; a living creature filmed in photorealistic live action. Robotic arms assemble a robot on a factory line. ${PROTECAO}`
    const novo = r.trocas.length ? r.trocas.reduce((s, t) => s.split(t[0]).join(t[1]), plano) : plano
    no(/shocking twist/.test(novo) || !/Identity: the robot; a living creature/.test(novo), 'C4b.2 nº 19: o plano perde a frase do gancho e mantém a ficha do papel')
    if (MOSTRAR) mostrar.push({ caso: 'nº 19 (C4b) ficha', antes: [plano], depois: [novo] })
    // sem a peça 4 (aparencia1311 desligada, ou sem a opção) = byte a byte, o contrato de 13/11 (test-aparencia-do-pedido-1311 (2)); em produção a peça 4 é 'all'
    no(D.elencoComFichaDoPedido(PEDIDO_19, [ROBO], { aparencia1311: false }).elenco[0].canonica !== ROBO.canonica || D.elencoComFichaDoPedido(PEDIDO_19, [ROBO]).elenco[0].canonica !== ROBO.canonica, 'C4b.3 sem a opção da peça 4, a ficha fica byte a byte')
  }
  { const legit = D.elencoComFichaDoPedido(PEDIDO_MARA, [MARA], { aparencia1311: true })
    no(legit.elenco[0].canonica !== MARA.canonica || legit.trocas.length, 'C4b.4 não regressão: ficha legítima (frase que ESTÁ no pedido) fica byte a byte')
    for (const [nome, ped] of [['pista de estilo "3D animated film"', '3D animated film'], ['sem pedido', ''], ['pedido nulo', null]]) no(D.elencoComFichaDoPedido(ped, [ROBO], { aparencia1311: true }).elenco[0].canonica !== ROBO.canonica, `C4b.5 não regressão: ${nome} = como hoje (o roteiro pode ser do cliente)`)
    const comAposto = D.elencoComFichaDoPedido('Mara, a tall woman with short red hair, enters the abandoned mall at midnight', [{ ...MARA }], { aparencia1311: true })
    no(comAposto.elenco[0].canonica !== 'Mara, exactly as the author wrote: "tall woman with short red hair"', 'C4b.6 não regressão: com aposto no pedido, o aposto do cliente toma o lugar (como em 13/11)')
    const det = { nome: 'the girl', nucleo: 'girl', tipo: 'humano', origem: 'deterministica', canonica: 'the girl, a girl about nine years old' }
    no(D.elencoComFichaDoPedido(PEDIDO_19, [det], { aparencia1311: true }).elenco[0].canonica !== det.canonica, 'C4b.7 não regressão: ficha que não é do autor não é tocada')
    // [revisão Gemini 03/12, bloqueador 1] era: a ficha da Mara virava o nome nu 'Mara'. A frase tem aparência: fica como hoje (byte a byte)
    no(D.elencoComFichaDoPedido('Mara, a tired night guard in a green coat, opens the door of the old mall', [{ ...MARA }], { aparencia1311: true }).elenco[0].canonica !== MARA.canonica, 'C4b.6b (bloqueador 1) sem aposto lido no pedido e frase com aparência: a ficha fica, nunca o nome nu')
    no(D.pedidoDeVerdade0312('3D animated film') || !D.pedidoDeVerdade0312('a robot in a factory'), 'C4b.8 pista de estilo (1 a 3 palavras) não é pedido')
    // ── bloqueador 1 do revisor, casos fixos: tradução, sinônimo, paráfrase, CJK
    const autor = (nome, nucleo, tipo, frase, resto = '') => ({ nome, nucleo, tipo, origem: 'autor', protagonista: true, canonica: `${nome}, exactly as the author wrote: "${frase}"${resto}` })
    for (const [k, ped, f] of [
      ['tradução PT→EN', 'Um jovem astronauta brasileiro com capacete dourado caminha sozinho em Marte ao pôr do sol', autor('the astronaut', 'astronaut', 'humano', 'young Brazilian astronaut in a golden helmet')],
      ['sinônimo EN', 'A story about a silver-haired elderly woman who builds a tiny lighthouse on a rocky cliff', autor('the woman', 'woman', 'humano', 'old woman with grey hair')],
      ['wearing → in', 'Elena is a quiet young nurse wearing a red wool coat who walks the night shift', autor('Elena', 'nurse', 'humano', 'quiet young nurse in a red wool coat')],
      ['sem "in a"', 'A tall bearded sailor in a yellow raincoat fights a storm at sea', autor('the sailor', 'sailor', 'humano', 'tall bearded sailor, yellow raincoat')],
      ['CJK zh com aparência', '一个穿着红色雨衣的小女孩在暴雨中沿着古老的灯塔台阶向上跑去寻找失踪的爷爷', autor('the girl', 'girl', 'humano', 'little girl in a red raincoat')],
      ['CJK ja com aparência', '赤いコートを着た少女が雪の夜に古い駅で失くした猫を探して走り回る物語', autor('the girl', 'girl', 'humano', 'young girl in a red coat')],
    ]) { const r = D.elencoComFichaDoPedido(ped, [f], { aparencia1311: true }); no(r.elenco[0].canonica !== f.canonica || r.trocas.length, `C4b.10 (bloqueador 1) ${k}: a aparência que o cliente escreveu fica byte a byte: ${r.elenco[0].canonica}`) }
    no(!D.pedidoDeVerdade0312('一个工厂里制造机器人其中一个和其他的都不一样的短片故事') || !D.pedidoDeVerdade0312('赤いコートを着た少女が雪の夜に') || D.pedidoDeVerdade0312('3D动画') || D.pedidoDeVerdade0312('アニメ風'), 'C4b.11 (bloqueador 1) CJK: 8 ou mais caracteres = pedido; pista curta não')
    { const r = D.elencoComFichaDoPedido('一个工厂里制造机器人其中一个和其他的都不一样的短片故事', [ROBO], { aparencia1311: true }); no(r.elenco[0].canonica !== 'the robot', `C4b.12 (bloqueador 1) CJK: o gancho do nosso roteiro sai também num pedido em chinês: ${r.elenco[0].canonica}`) }
    { const sonha = autor('the robot', 'robot', 'criatura', 'robot who dreams of the stars'); no(D.elencoComFichaDoPedido('a robot dreaming about a star above a quiet factory', [sonha], { aparencia1311: true }).elenco[0].canonica !== sonha.canonica, 'C4b.13 (bloqueador 1) a frase com palavra do pedido pela raiz (dreams = dreaming, stars = star) é do cliente dita de outro jeito: fica') }
    { const zara = autor('Zara', 'hero', 'humano', 'hero with a shocking secret'); no(D.elencoComFichaDoPedido(PEDIDO_19, [zara], { aparencia1311: true }).elenco[0].canonica !== zara.canonica, 'C4b.14 (bloqueador 1) nunca o nome próprio nu: sem nada depois da frase, a ficha fica') }
    { const gan = autor('Ganesha', 'god', 'criatura', 'god with a shocking secret', ', the remover of obstacles'); no(D.elencoComFichaDoPedido(PEDIDO_19, [gan], { aparencia1311: true }).elenco[0].canonica !== gan.canonica, 'C4b.15 figura conhecida (Ganesha) nunca é recusada') }
    no(!/&& !figuraConhecidaJuiz\(f\.nome\) && !figuraConhecida\(f\.nome\) && !aparenciaNaFrase0312\(frase0312\)/.test(over[FDP] ?? read(FDP)), 'C4b.16 (mutante MJ3 do revisor) a guarda de figura conhecida fica também na própria recusa (hoje redundante com o retorno de cima: a checagem é de texto)')
    no(D.semFraseDoAutor0312('Pip, exactly as the author wrote: "little Pip", one of the fruit characters; a living creature') !== 'Pip, one of the fruit characters; a living creature', 'C4b.9 só a frase sai; o resto da canônica fica')
  }

  // ════ C4(e) · casca e gente na linha de estilo ════
  no(T.CASCA_E_GENTE_NA_LINHA_0312 !== true, 'C4e.0 a chave KINEO-CASCA-E-GENTE-NA-LINHA-0312 ligada no commit')
  { const foto = S.deriveStyleAnchor('photorealistic documentary')
    const linha = (f) => T.linhaDeEstilo(f, foto)
    no(foto.look !== 'photoreal', 'C4e.fixture o estilo é fotorreal')
    for (const bicho of ['shrimp', 'prawn', 'lobster', 'crab', 'crayfish', 'snail']) { const l = linha({ tipo: 'animal', nucleo: bicho, canonica: `a small ${bicho}` }); no(/natural fur/.test(l) || !/natural hard shell/.test(l), `C4e.1 nº 21: ${bicho} sem "natural fur", com "natural hard shell": ${l}`) }
    no(!/natural fur/.test(linha({ tipo: 'animal', nucleo: 'dog', canonica: 'a small brown dog' })) || !/natural feathers/.test(linha({ tipo: 'animal', nucleo: 'owl', canonica: 'a white owl' })) || !/natural skin texture/.test(linha({ tipo: 'animal', nucleo: 'octopus', canonica: 'an octopus' })), 'C4e.2 não regressão: cão com pelo, coruja com pena, polvo com pele')
    const noe = linha({ tipo: 'criatura', nucleo: 'Noah', canonica: 'Noah, an old man with a long white beard and a simple wool robe' })
    no(/living creature/.test(noe) || !/a real person filmed in photorealistic live action/.test(noe), `C4e.3 nº 27: o Noah (homem) não vira "a living creature": ${noe}`)
    for (const [nome, c] of [['Krishna (figura fiel criatura)', 'Krishna, a graceful young man with a flute and a golden crown'], ['dragão', 'Ember, a small green dragon with leathery wings'], ['robô menino', 'Pip, a small robot boy with round eyes'], ['anjo', 'Gabriel, an angelic man with white wings'], ['sem gente na ficha', 'Zog, exactly as the author wrote: "Zog from the stars"']])
      no(!/a living creature filmed in photorealistic live action/.test(linha({ tipo: 'criatura', nucleo: 'x', canonica: c })), `C4e.4 não regressão: ${nome} continua criatura`)
    no(!/a real person filmed/.test(linha({ tipo: 'humano', nucleo: 'man', canonica: 'the man' })), 'C4e.5 não regressão: gente segue gente')
    no(T.criaturaQueEGente0312({ tipo: 'animal', canonica: 'an old man' }), 'C4e.6 só a ficha criatura é relida')
    // ── bloqueador 2 do revisor, casos fixos
    for (const b of ['shrimp', 'prawn', 'lobster', 'crab', 'crayfish', 'crawfish', 'krill', 'barnacle', 'snail', 'clam', 'oyster', 'mussel', 'scallop', 'tortoise', 'beetle', 'scorpion', 'mantis shrimp', 'red shrimp', 'sea snail', 'king crab', 'hermit crab', 'shrimps', 'oysters'])
      no(!/natural hard shell/.test(linha({ tipo: 'animal', nucleo: b, canonica: `a ${b}` })), `C4e.7 (bloqueador 2, MJ4) ${b}: "natural hard shell"`)
    for (const [b, cob] of [['dog', 'natural fur'], ['cat', 'natural fur'], ['fox', 'natural fur'], ['hermit', 'natural fur'], ['praying mantis', 'natural hard exoskeleton'], ['turtle', 'natural skin texture'], ['octopus', 'natural skin texture'], ['owl', 'natural feathers']])
      no(!linha({ tipo: 'animal', nucleo: b, canonica: `a ${b}` }).includes(`, ${cob} and`), `C4e.8 (bloqueador 2) não regressão: ${b} segue com ${cob}`)
    // C4e.8 [N3-h 04/12]: o louva-a-deus era "natural fur" só por herança do fallback; agora exige "natural hard exoskeleton" — a régua não afrouxou: o caso
    // continua travando que "mantis" sozinho não cai na casca do "mantis shrimp" (que segue "natural hard shell" no C4e.7), e passa a travar também o pelo.
    const SERES_0312 = ['Pinocchio, a wooden boy with painted joints', 'Gingy, a gingerbread man running from the oven', 'Frosty, a snow man made of fresh winter snow', 'Jack, a straw scarecrow man standing in a cornfield', 'Tinman, a hollow tin man with a funnel hat', 'Nereus, the Old Man of the Sea rising from foam', 'Imhotep, an ancient bandaged mummy king rising from a sarcophagus', 'Jafar, a smoke-bodied genie king emerging from a brass lamp', 'Clara, a plastic store mannequin woman coming alive at night', 'Yosef, a clay golem man sculpted from river mud', 'Umbra, a shadow man made of living darkness', 'Tumnus, a forest faun boy with hooves', 'Celaeno, a harpy woman with talons', 'Bastet, a stone sphinx queen guarding the temple', 'Lorelei, a sea siren woman singing on rocks', 'Emmet, a tiny yellow LEGO man with snap-on hands', 'Max, a plastic figurine of a young prince', 'Ozymandias, a living marble king carved from white stone', 'Midas, a solid gold man gleaming in sunlight', 'Ganesha, a wise boy with an elephant head', 'Hanuman, a strong man who leaps over the sea', 'Anubis, a tall man guarding the dead']
    for (const c of SERES_0312) no(!/a living creature filmed in photorealistic live action/.test(linha({ tipo: 'criatura', nucleo: 'x', canonica: c })), `C4e.9 (bloqueador 2) ${c.split(',')[0]}: continua criatura, nunca "a real person"`)
    for (const c of ['Ariel, a mermaid girl', 'Triton, a merman king', 'Chiron, a centaur man', 'Lupo, a werewolf man', 'Asterion, a minotaur man', 'Polyphemus, a cyclops man', 'Atlas, a titan man', 'Goliath, a giant man', 'Gimli, a dwarf man', 'Gnorm, a gnome man', 'Benny, a mascot man', 'Toby, a toy soldier man', 'Pip, a puppet boy', 'Teddy, a plush boy', 'Dolly, a doll girl', 'Rex, a statue king', 'Mona, a painting of a woman'])
      no(!/a living creature filmed in photorealistic live action/.test(linha({ tipo: 'criatura', nucleo: 'x', canonica: c })), `C4e.10 (MJ5 do revisor) ${c.split(',')[0]}: continua criatura`)
  }

  // ════ C2 · ficha fora do plano em que outro humano age ════
  no(F.FICHA_FORA_DO_OUTRO_0312 !== true, 'C2.0 a chave KINEO-FICHA-FORA-DO-OUTRO-0312 ligada no commit')
  { const r = F.fichaSoOndeCita({ planos: C2_PLANOS, textos: C2_TEXTOS, elenco: C2_ELENCO, roteiro: C2_TEXTOS.map((t) => t.fala).join(' ') })
    no(!L.cenaTemFicha(r.planos[0]) || !L.cenaTemFicha(r.planos[1]) || !L.cenaTemFicha(r.planos[2]), 'C2.1 não regressão: planos que citam a mulher (pelo papel, ou "She" com ela na ação) ficam com a ficha')
    no(L.cenaTemFicha(r.planos[3]) || !/A group of scientists examines a mummy in a bright laboratory\./.test(r.planos[3]) || !r.planos[3].endsWith(PROTECAO), `C2.2 nº 2: o plano dos cientistas (só "her") perde a ficha e mantém a ação: ${r.planos[3]}`)
    no(!r.relato.sem_ficha.some((x) => x.plano === 4 && x.motivo === 'outro_age') || r.relato.sem_ficha.length !== 1, 'C2.3 o relato diz outro_age no plano 4, e só nele')
    if (MOSTRAR) mostrar.push({ caso: 'nº 2 (C2) plano 4', antes: [C2_PLANOS[3]], depois: [r.planos[3]] })
    const natal = F.fichaSoOndeCita({ planos: NATAL_PLANOS, textos: NATAL_TEXTOS, elenco: NATAL_ELENCO, roteiro: NATAL_TEXTOS.map((t) => t.fala).join(' ') })
    const jovem = F.fichaSoOndeCita({ planos: [C2_PLANOS[0], `Photoreal film. Identity: ${EGIPCIA}. Students laugh together on a sunny campus lawn. ${PROTECAO}`], textos: [C2_TEXTOS[0], { fala: 'She meets new friends at the academy.', marcador: 'students socializing' }], elenco: C2_ELENCO, roteiro: 'x' })
    no(jovem.relato.mudou, 'C2.9 não regressão (F5 de 30/11): pronome SUJEITO ("She meets new friends") = ela age, a ficha fica mesmo com "students" na ação')
    no(natal.relato.mudou, 'C2.4 não regressão: 2 personagens nomeados, pronome com a pessoa na ação = nada muda')
    no(F.outroAgeSemOPersonagem0312(`Photoreal film. Identity: ${EGIPCIA}. The young woman bows to the king. ${PROTECAO}`, C2_ELENCO[0]) || F.outroAgeSemOPersonagem0312(`Photoreal film. Identity: ${EGIPCIA}. She greets the guards at the gate. ${PROTECAO}`, C2_ELENCO[0]), 'C2.5 a ação que cita a pessoa ("woman", "She") não tira a ficha')
    { const forte = F.fichaSoOndeCita({ planos: [C2_PLANOS[0], `Photoreal film. Identity: ${EGIPCIA}. Scientists study a papyrus in a museum. ${PROTECAO}`], textos: [C2_TEXTOS[0], { fala: 'Scientists say the woman was a priestess.', marcador: 'museum papyrus' }], elenco: C2_ELENCO, roteiro: 'x' })
      no(forte.relato.mudou, 'C2.8 não regressão: citada pelo papel ("the woman") com outros agindo = a ficha fica (só o pronome sozinho é fraco)') }
    no(F.outroAgeSemOPersonagem0312(`Photoreal film. Identity: the king, a man. The king walks alone. ${PROTECAO}`, { nome: 'the king', nucleo: 'king', tipo: 'humano' }), 'C2.6 o papel do próprio personagem não é "outro"')
    no(F.outroAgeSemOPersonagem0312(`Photoreal film. Setting: the king's palace (Egypt). Identity: ${EGIPCIA}. Golden sand blows over the dunes. ${PROTECAO}`, C2_ELENCO[0]), 'C2.7 papel só no "Setting:" (nosso) não conta')
    // ── bloqueador 3 do revisor, casos fixos: o personagem como objeto direto, como alvo passivo, e o papel do próprio nomeado no plural
    const doisPlanos = (k, elenco, ident, falas, acoes) => { const r = F.fichaSoOndeCita({ planos: acoes.map((a) => `Photoreal film. Identity: ${ident}. ${a} ${PROTECAO}`), textos: falas.map((f) => ({ fala: f, marcador: 'x' })), elenco, roteiro: falas.join(' ') }); no(r.relato.mudou || !r.planos.every((x) => L.cenaTemFicha(x)), `C2.10 (bloqueador 3) ${k}: a ficha fica nos 2 planos: ${JSON.stringify(r.relato.sem_ficha)}`) }
    const ELENA = [{ nome: 'Elena', nucleo: 'Elena', tipo: 'humano', origem: 'autor', protagonista: true, genero: 'woman' }]
    const LUCAS = [{ nome: 'Lucas', nucleo: 'Lucas', tipo: 'humano', origem: 'autor', protagonista: true, genero: 'man' }]
    doisPlanos('"arrested her" + "the captive" (caso do revisor)', ELENA, 'Elena, a young woman with dark hair', ['Elena tried to escape the castle.', 'Minutes later, the guards arrested her at the bridge.'], ['Elena runs down a dark castle corridor.', 'Royal guards handcuff the captive on the stone bridge.'])
    doisPlanos('"operated on him" + "the patient" (caso do revisor)', LUCAS, 'Lucas, a man in his forties', ['Lucas collapsed at work.', 'A surgeon operated on him through the night.'], ['Lucas falls to the floor of his office.', 'A surgeon works urgently over the patient in an operating room.'])
    doisPlanos('"arrested her" sem alvo passivo na ação (só o objeto direto)', ELENA, 'Elena, a young woman with dark hair', ['Elena tried to escape the castle.', 'Minutes later, the guards arrested her at the bridge.'], ['Elena runs down a dark castle corridor.', 'Royal guards march across the stone bridge at dawn.'])
    doisPlanos('"her body" + "the body" (só o alvo passivo)', ELENA, 'Elena, a young woman with dark hair', ['Elena vanished one winter night.', 'Days later, guards found her body by the river.'], ['Elena walks alone along a frozen river.', 'Guards kneel over the body on the frozen riverbank.'])
    doisPlanos('"Dr. Elena", núcleo scientist, "Scientists" na ação (caso do revisor)', [{ nome: 'Dr. Elena', nucleo: 'scientist', tipo: 'humano', origem: 'autor', protagonista: true, genero: 'woman' }], 'Dr. Elena, a woman in her fifties', ['Dr. Elena finally found the cure.', 'Her lab erupted in applause.'], ['Dr. Elena looks into a microscope.', 'Scientists applaud around a lab bench.'])
    doisPlanos('citada pelo papel ("The woman\'s") E por possessivo: a citação forte manda', C2_ELENCO, EGIPCIA, ['An Egyptian woman was buried with a secret.', "The woman's tomb held her last secret."], ['A young woman is laid to rest in a painted stone tomb.', 'A group of scientists examines a mummy in a bright laboratory.'])
    doisPlanos('pronome SUJEITO com possessivo ("She left her village"): ela age', C2_ELENCO, EGIPCIA, ['An Egyptian woman was buried with a secret.', 'She left her village to study far away.'], ['A young woman is laid to rest in a painted stone tomb.', 'Students laugh together on a sunny campus lawn.'])
    no(!F.possessivoSemObjeto0312('Three thousand years later, her tomb was opened.') || F.possessivoSemObjeto0312('the guards arrested her at the bridge.') || F.possessivoSemObjeto0312('They took her.') || F.possessivoSemObjeto0312('A surgeon operated on him and his wife waited.') || F.possessivoSemObjeto0312('Anos depois, o túmulo dela foi aberto.'), 'C2.11 (bloqueador 3) só o possessivo inglês sem pronome objeto')
  }

  if (MOSTRAR && !Object.keys(over).length) for (const m of mostrar) { console.log(`\n### ${m.caso}`); m.antes.forEach((x, j) => console.log(`ANTES  ${j + 1}: ${x}`)); m.depois.forEach((x, j) => console.log(`DEPOIS ${j + 1}: ${x}`)) }
  return p
}

const MUT = [
  ['C5/C6 chave desligada', LIB, (s) => s.replace('export const PRIMEIRO_PLANO_E_ESCRITA_0312: boolean = true', 'export const PRIMEIRO_PLANO_E_ESCRITA_0312: boolean = false')],
  ['C5 sem a pista de clima', LIB, (s) => s.replace("A mood hint (a forest, fog, mist, sky, field, rainbow, landscape or an empty place) is never the whole first shot: it may only be where that subject is, unless that place is itself what the request is about.", 'Any hint may open the film.')],
  ['C5 sem a exceção do lugar-assunto', LIB, (s) => s.replace(', unless that place is itself what the request is about.', '.')],
  ['C6 sem a regra da escrita', LIB, (s) => s.replace("  '\\n- KINEO-SEM-ESCRITA-0312: never ask for readable writing in a shot: no title, sign, label, page, map, dial, screen text, newspaper, headline, banner or brand name to be visible or read. ' +\n  'Show such an object closed, from the side or out of focus, and never write that something is labeled.'", "  ''")],
  ['C1 padrão volta a onde_cita', LIB, (s) => s.replace("export const PLANO_DA_FALA_COM_FICHA_0312: ModoComFicha0312 = 'off'", "export const PLANO_DA_FALA_COM_FICHA_0312: ModoComFicha0312 = 'onde_cita'")],
  ['C1 sem exigir o passe', LIB, (s) => s.replace("modo === 'onde_cita' && fichaSoOndeCitaNoFilme === true", "modo === 'onde_cita'")],
  ['C1 rota sem a chave na guarda', ROTA, (s) => s.replace('isDryRunAccount(user.email)) && !comFicha0312\n', 'isDryRunAccount(user.email))\n')],
  ['C1 rota sem o passe do filme', ROTA, (s) => s.replace("typeof fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011 === true) //", 'true) //')],
  ['C1 rota sem o rastro no claim', ROTA, (s) => s.replace('rastro1911.versao = `${rastro1911.versao}+${PLANO_DA_FALA_COM_FICHA_0312_VERSAO}`', 'void 0')],
  ['C4b chave desligada', FDP, (s) => s.replace('export const FICHA_FORA_DO_PEDIDO_TRAVA_0312: boolean = true', 'export const FICHA_FORA_DO_PEDIDO_TRAVA_0312: boolean = false')],
  ['C4b sem o pedido de verdade', FDP, (s) => s.replace('?? []).length >= 4', '?? []).length >= 0')],
  ['C4b recusa até a frase do pedido', FDP, (s) => s.replace("FICHA_FORA_DO_PEDIDO_TRAVA_0312 && !!opcoes.aparencia1311 && f.origem === 'autor' && fraseForaDoPedido(f.canonica, pedido) &&", "FICHA_FORA_DO_PEDIDO_TRAVA_0312 && !!opcoes.aparencia1311 && f.origem === 'autor' &&").replace("const autorDoRoteiro = !!opcoes.aparencia1311 && f.origem === 'autor' && fraseForaDoPedido(f.canonica, pedido)", "const autorDoRoteiro = !!opcoes.aparencia1311 && f.origem === 'autor'")],
  ['C4b volta ao return de antes', FDP, (s) => s.replace('    if (!aposto) return recusada0312()', '    if (!aposto) return { ...f }')],
  ['C4e chave desligada', TRAVA, (s) => s.replace('export const CASCA_E_GENTE_NA_LINHA_0312: boolean = true', 'export const CASCA_E_GENTE_NA_LINHA_0312: boolean = false')],
  ['C4e sem o camarão', TRAVA, (s) => s.replace('shrimps?|prawns?|', '')],
  ['C4e gente sem olhar o não-gente', TRAVA, (s) => s.replace('return GENTE_0312_RE.test(c) && !NAO_GENTE_0312_RE.test(c)', 'return GENTE_0312_RE.test(c)')],
  ['C4e figura fiel vira gente', TRAVA, (s) => s.replace("  if (figuraFiel(nome)?.tipo === 'criatura') return false\n", '').replace('|gods?|goddess|deity|divine|', '|').replace('|(?:blue|green|purple|grey|gray|golden|silver|red)[- ]skin(?:ned)?', '').replace('  if (figuraConhecida(nome)) return false', '')],
  ['C2 chave desligada', FSOC, (s) => s.replace('export const FICHA_FORA_DO_OUTRO_0312: boolean = true', 'export const FICHA_FORA_DO_OUTRO_0312: boolean = false')],
  ['C2 pronome vale como forte', FSOC, (s) => s.replace('if (c[k] && !f[k] && !SUJEITO_3_0312_RE', 'if (c[k] && !SUJEITO_3_0312_RE')],
  ['C2 ação que cita a pessoa não conta', FSOC, (s) => s.replace('if (chaves.some((c) => palavra(c).test(acao)) || PRONOME_EM_INGLES_0312_RE.test(acao) || PESSOA_SEM_NOME_RE.test(acao)) return false', 'void 0')],
  ['C2 pronome sujeito também perde', FSOC, (s) => s.replace('!SUJEITO_3_0312_RE.test(textos[k]) && ', '')],
  ['C2 o Setting conta como ação', FSOC, (s) => s.replace('/Setting: [^.]*?(?:\\([^)]*\\))?\\./gu, ', '')],
  // os 4 mutantes do revisor Gemini que sobreviviam em b6091ffdd (MJ2 = 'C1 rota sem o rastro no claim', já acima)
  ['MJ1 C6 sem tela, jornal, manchete, faixa e marca', LIB, (s) => s.replace(', screen text, newspaper, headline, banner or brand name', '')],
  ['MJ3 C4b recusa sem a guarda de figura conhecida', FDP, (s) => s.replace(' && !figuraConhecidaJuiz(f.nome) && !figuraConhecida(f.nome) && !aparenciaNaFrase0312(frase0312)', ' && !aparenciaNaFrase0312(frase0312)')],
  ['MJ4 C4e sem bivalves, craca e os de fora', TRAVA, (s) => s.replace('|barnacles?|snails?|clams?|oysters?|mussels?|scallops?|tortoises?|beetles?|scorpions?)', '|snails?)')],
  ['MJ5 C4e sem sereia, centauro, estátua, boneco', TRAVA, (s) => s.replace('|mermaid|merman|centaur|werewolf|minotaur|cyclops|titan|giant|dwarf|gnome|mascot|toy|puppet|plush|doll|statue|painting|', '|')],
  // os consertos da volta (bloqueadores 1, 2 e 3)
  ['B1 sem a guarda da aparência', FDP, (s) => s.replace(' && !aparenciaNaFrase0312(frase0312) && ', ' && ')],
  ['B1 sem a guarda da palavra em comum', FDP, (s) => s.replace(' && !fraseCobertaPeloPedido0312(frase0312, pedido, f)', '')],
  ['B1 deixa o nome próprio nu', FDP, (s) => s.replace(" || (canonica === String(f.nome ?? '').trim() && nomeProprio(canonica))", '')],
  ['B1 CJK volta a 1 bloco', FDP, (s) => s.replace(' || (t.match(SEM_ESPACO_0312_RE) ?? []).length >= 8', '')],
  ['B1 raiz sem tirar o sufixo', FDP, (s) => s.replace(".replace(/(?:es|s|ed|ing)$/u, '')", '')],
  ['B2 casca com as âncoras de antes', TRAVA, (s) => s.replace('const CASCA_0312_RE = /\\b(?:', 'const CASCA_0312_RE = /^(?:').replace('|scorpions?)\\b/', '|scorpions?)$/')],
  ['B2 hermit e mantis sozinhos de volta', TRAVA, (s) => s.replace('|scorpions?)\\b/', '|scorpions?|hermit|mantis)\\b/')],
  ['B2 sem a figura conhecida', TRAVA, (s) => s.replace('  if (figuraConhecida(nome)) return false', '')],
  ['B2 sem a matéria de não gente', TRAVA, (s) => s.replace(' && !NAO_GENTE_MATERIA_0312_RE.test(c)', '')],
  ['B3 sem exigir o possessivo', FSOC, (s) => s.replace(' && possessivoSemObjeto0312(textos[k])', '')],
  ['B3 objeto "her" não conta', FSOC, (s) => s.replace("POSSESSIVO_3_0312_RE.test(texto) && !OBJETO_3_0312_RE.test(texto)", 'POSSESSIVO_3_0312_RE.test(texto)')],
  ['B3 sem o alvo passivo', FSOC, (s) => s.replace('  if (ALVO_PASSIVO_0312_RE.test(acao)) return false', '')],
  ['B3 sem o núcleo do próprio nomeado', FSOC, (s) => s.replace('const proprias = new Set([...chaves, ...formasDoNucleo0312(p)])', 'const proprias = new Set([...chaves])')],
]

const p0 = await prova()
if (p0.length) { console.error('VERMELHO (código do commit):\n- ' + p0.join('\n- ')); process.exit(1) }
let vivos = 0
for (const [nome, arq, f] of MUT) {
  const orig = read(arq), mut = f(orig)
  if (mut === orig) { console.error(`mutante "${nome}" não aplicou (âncora mudou)`); vivos++; continue }
  const pm = await prova({ [arq]: mut })
  if (!pm.length) { console.error(`mutante VIVO: ${nome}`); vivos++ }
}
if (vivos) { console.error(`${vivos} mutante(s) vivo(s) ou sem âncora`); process.exit(1) }
console.log(`OK test-nota8-n1-0312: C5+C6, C1, C4(b), C4(e), C2 verdes; ${MUT.length} mutantes mortos`)
