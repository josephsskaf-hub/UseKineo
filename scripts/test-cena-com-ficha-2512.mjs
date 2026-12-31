// KINEO-CENA-COM-FICHA-2512 — no filme grátis com personagem, a cena de uma parte só nasce da descrição forte, que já era pedida e jogada fora. Offline, história inventada.
// KINEO-ABERTURA-DO-MOVIMENTO-2512 — sem ficha, a imagem inicial também nasce do texto do movimento. Cena que a pessoa revisou e aprovou nunca é trocada.
// Executa o módulo e o trecho reais; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/cenaComFicha2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const aplica = (troca, r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
}
const FALAS = ["Tobi's radio crackles: the harbor is closed.", 'Lena reads the note and hides it.', 'At dawn the two of them open the gate.']
const SECOES = FALAS.map((voiceover, i) => ({ voiceover, pexelsQuery: ['old radio', 'paper note', 'harbor gate'][i] }))
const FRACAS = ['Close-up of an old radio on a wooden table.', 'Macro of a folded paper note on a desk.', 'Wide shot of a harbor gate at dawn.']
const FORTES = ['Tobi leans over the crackling radio in a harbor shed, eyes wide.', 'Lena reads a folded note under a lamp and slips it into her sleeve.', 'Tobi and Lena push the harbor gate open together at dawn.']
const iguais = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b)
const PLANO = ['A close-up shot of a wooden table with a radio on it.', 'A tracking shot along a desk with papers on it.', 'A drone shot of a harbor at first light.']
// O trecho real da rota, do plano da tela até o envio, executado com o módulo real e dublês do descritor.
async function trechoDaRota(rota, M, o = {}) {
  const de = rota.indexOf('    if (planoDeBrollAplicado) { // KINEO-TRILHA-15S'), ate = rota.indexOf('    // #370 — Submit strategy is per-engine')
  assert.ok(de > 0 && ate > de, 'trecho da rota')
  const js = ts.transpileModule('(async () => {\n' + rota.slice(de, ate) + '\nreturn scenes })()', { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText
  const mundo = {
    tempos2912: { fim() {} }, casa2612: false, contaDaCasaNoEnsaio2412: false, seedanceShortFilm: true,
    velocidade2912: createOfflineLoader()('lib/velocidade2912.ts').velocidade2912,
    fotoComFichaLigada2612: createOfflineLoader()('lib/cinematic/figurasDaFoto2612.ts').fotoComFichaLigada2612,
    assuntoTraduzidoPromessa: null, traducao2912: undefined, comVocabularioDoLugar: t => t, precisaTraducao: () => false,
    narrationLanguage: { language: 'en' }, bancoProvaStills: false, faladoPedido2511: false,
    falaExigida2412: false, dupla2812: false, k4GratisMaxSeconds: 15, verbatimDoCliente2011: true,
    scenes: FALAS.map((voiceover) => ({ voiceover, aiPrompt: 'cue' })), planoDeBrollAplicado: true, planScenes: PLANO.map((brollPrompt) => ({ brollPrompt })), verbatim: true, hollywoodPath: false,
    kling4TrialCandidate: true, KLING4_DESCRITOR_FORTE_1911: 'public', KLING4_PLANO_DA_FALA_1911: 'off', MODELO_DO_DESCRITOR_FORTE: 'forte', planoDaFalaLigado: (v) => v === 'public', isDryRunAccount: () => false,
    user: { email: 'cliente@exemplo.test' }, body: { original_idea: 'ideia' }, prompt: 'roteiro', parsedScript: { segments: SECOES, hasMarkers: true }, secoesParaODescritor: (s) => s, topicoDoDescritorA2: () => 't', topicoComoDado: () => 't',
    classicVisualPolicy: {}, desenhoInfantil: { ativo: false }, descricoesPorSecao: (d) => d ?? SECOES.map(() => null), generateCinematicDescriptions: async (...a) => (a[7] === 'forte' ? FORTES : FRACAS),
    describeScenesCovered: async (n, pedir) => ({ descriptions: await pedir([...Array(n).keys()]), lotes: 1, repedidas: [], recuperadas: [], erros: [] }), completeSceneDescriptions: ({ descriptions }) => ({ descriptions, fallbacks: [] }),
    registrarRecusa2011: () => {}, planoPorParteLigado2412: () => false, contaDaCasaExata2511: () => false, looksLikeModelRefusal: () => false,
    personagem: { ativo: true }, personagemElenco: { elenco: [{}] }, classicVisualMode: 'character_story', qualidadeHerdada: null, herancaPersonagem0612: null, estrelaFicha: null,
    cenaComFichaVale2512: M.cenaComFichaVale2512, cenasComDescricaoForte2512: M.cenasComDescricaoForte2512, CENA_COM_FICHA_2512_VERSAO: M.CENA_COM_FICHA_2512_VERSAO, console: { log() {}, warn() {} }, ...o,
  }
  return (await new Function(...Object.keys(mundo), 'return ' + js)(...Object.values(mundo))).map((s) => s.aiPrompt)
}
async function prova(troca) {
  const M = createOfflineLoader({ source: (r, t) => aplica(troca, r, t), globals: { setTimeout, clearTimeout } })(MOD)
  const roda = (o = {}) => M.cenasComDescricaoForte2512({ fortes: Promise.resolve(FORTES), secoes: SECOES, falas: FALAS, atuais: FRACAS, recusa: (t) => /can't assist/i.test(t), esperaMs: 40, ...o })
  iguais(await roda(), { descricoes: FORTES, trocadas: [0, 1, 2] })
  // cena que juntou duas partes fica como estava; a de uma parte leva a sua, e não a da posição
  iguais(await roda({ falas: [`${FALAS[0]} ${FALAS[1]}`, FALAS[2]], atuais: FRACAS.slice(0, 2) }), { descricoes: [FRACAS[0], FORTES[2]], trocadas: [1] })
  // sem prova de que a fala é a da parte, nada muda
  iguais((await roda({ falas: [FALAS[1], FALAS[0], FALAS[2]] })).trocadas, [])
  // vazia, curta ou recusada: só aquela cena fica como estava
  iguais((await roda({ fortes: Promise.resolve([null, 'Lena.', FORTES[2]]) })).descricoes, [FRACAS[0], FRACAS[1], FORTES[2]])
  iguais((await roda({ fortes: Promise.resolve(["I'm sorry, I can't assist with that.", FORTES[1], FORTES[2]]) })).trocadas, [1, 2])
  // contagem errada, erro, sem pedido forte e demora: as cenas de antes
  iguais((await roda({ fortes: Promise.resolve(FORTES.slice(0, 2)) })).trocadas, [])
  iguais((await roda({ fortes: Promise.reject(new Error('rede')) })).descricoes, FRACAS)
  iguais((await roda({ fortes: null })).trocadas, [])
  const t0 = Date.now(); iguais((await roda({ fortes: new Promise(() => {}) })).descricoes, FRACAS); assert.ok(Date.now() - t0 < 2000)
  // com ficha manda a chave da ficha; sem ficha, a da abertura
  const f = { fichas: 1, historia: true, herdada: false, estrela: false, desenhoDaCasa: false }
  const sem = { ...f, fichas: 0 }
  assert.deepEqual([M.cenaComFichaVale2512(f), M.cenaComFichaVale2512(f, 'off'), M.cenaComFichaVale2512(f, 'public', 'off'), M.cenaComFichaVale2512(f, 'off', 'public')], [true, false, true, false])
  assert.deepEqual([M.cenaComFichaVale2512(sem), M.cenaComFichaVale2512(sem, 'public', 'off'), M.cenaComFichaVale2512(sem, 'off', 'public')], [true, false, true])
  for (const base of [f, sem]) for (const o of [{ historia: false }, { herdada: true }, { estrela: true }, { desenhoDaCasa: true }]) assert.equal(M.cenaComFichaVale2512({ ...base, ...o }), false, JSON.stringify(o))
  // a rota: antes da revisão fala x imagem, da imagem-chave e do elenco das cenas, e a marca vai ao registro do filme
  const rota = aplica(troca, ROTA, fs.readFileSync(new URL('../' + ROTA, import.meta.url), 'utf8'))
  const pos = (x) => { const i = rota.indexOf(x); assert.ok(i > 0, x); return i }
  const uso = pos('await cenasComDescricaoForte2512({ fortes: descricoesDasSecoesK4')
  assert.ok(pos('const descricoesDasSecoesK4: Promise') < uso && uso < pos('await alignShotsToSpeech({') && uso < pos('const visuaisDoPlano15 = '))
  assert.ok(pos('aiPrompt: fortes2512.descricoes[i] as string') > uso)
  pos('rastro1911.versao = `${rastro1911.versao}+${CENA_COM_FICHA_2512_VERSAO}`')
  // o plano que chega ao servidor é o que a pessoa viu e aprovou: manda, com ou sem personagem (ex.: só a cena 2 editada à mão, com a carta fechada)
  const semElenco = { personagemElenco: { elenco: [] } }, semPlano = { planoDeBrollAplicado: false, planScenes: [] }
  const editada = [PLANO[0], 'The letter stays sealed on the table, untouched, morning light.', PLANO[2]]
  for (const quem of [{}, semElenco]) {
    iguais(await trechoDaRota(rota, M, quem), PLANO)
    iguais(await trechoDaRota(rota, M, { ...quem, planScenes: editada.map((brollPrompt) => ({ brollPrompt })) }), editada)
  }
  // filme automático (sem plano): a imagem nasce da descrição forte, a mesma do movimento, com e sem personagem
  iguais(await trechoDaRota(rota, M, semPlano), FORTES)
  iguais(await trechoDaRota(rota, M, { ...semPlano, ...semElenco }), FORTES)
  // sem rosto, desenho da casa, estrela e qualidade herdada: como antes
  for (const o of [{ classicVisualMode: 'no_people' }, { desenhoInfantil: { ativo: true, personagem: { name: 'n', sheet: 's' } } }, { estrelaFicha: {} }, { qualidadeHerdada: {} }, { herancaPersonagem0612: { fichas: [{}] } }]) for (const quem of [{}, semElenco]) iguais(await trechoDaRota(rota, M, { ...semPlano, ...quem, ...o }), FRACAS)
  // descrição forte que falhou: a cena fica com a fraca
  const soFraca = (forte) => ({ ...semPlano, generateCinematicDescriptions: async (...a) => { if (a[7] !== 'forte') return FRACAS; if (forte instanceof Error) throw forte; return forte } })
  iguais(await trechoDaRota(rota, M, soFraca(new Error('rede'))), FRACAS)
  iguais(await trechoDaRota(rota, M, soFraca([FORTES[0], null, FORTES[2]])), [FORTES[0], FRACAS[1], FORTES[2]])
  // fora do filme curto do descritor forte nada muda
  iguais(await trechoDaRota(rota, M, { ...semPlano, kling4TrialCandidate: false }), FRACAS)
  // descrição por seção que não é a forte (chave antiga): não entra na cena
  const duas = { scenes: [{ voiceover: `${FALAS[0]} ${FALAS[1]}`, aiPrompt: 'cue' }, { voiceover: FALAS[2], aiPrompt: 'cue' }], ...semPlano, generateCinematicDescriptions: async (...a) => (a[0].length === 2 ? FRACAS.slice(0, 2) : FORTES) }
  iguais(await trechoDaRota(rota, M, duas), [FRACAS[0], FORTES[2]])
  iguais(await trechoDaRota(rota, M, { ...duas, KLING4_DESCRITOR_FORTE_1911: 'off', KLING4_PLANO_DA_FALA_1911: 'public' }), FRACAS.slice(0, 2))
}
await prova()
const contra = [
  [MOD, "CENA_COM_FICHA_2512: ModoCenaComFicha2512 = 'public'", "CENA_COM_FICHA_2512: ModoCenaComFicha2512 = 'off'"],
  [MOD, 'grupos[i].length === 1 ? String(fortes[grupos[i][0]]', 'grupos[i].length >= 1 ? String(fortes[grupos[i][0]]'],
  [MOD, 'String(fortes[grupos[i][0]] ??', 'String(fortes[i] ??'],
  [MOD, 'forte.length < 12 || ', ''],
  [MOD, ' || a.recusa(forte)', ''],
  [MOD, ' || fortes.length !== a.secoes.length', ''],
  [MOD, '} catch { return hoje }', '} catch (e) { throw e }'],
  [MOD, '&& !f.herdada', ''],
  [MOD, 'f.fichas > 0 ? modo : abertura', 'modo'],
  [MOD, "ABERTURA_DO_MOVIMENTO_2512: ModoCenaComFicha2512 = 'public'", "ABERTURA_DO_MOVIMENTO_2512: ModoCenaComFicha2512 = 'off'"],
  [ROTA, '{ ...s, aiPrompt: fortes2512.descricoes[i] as string }', 's'],
  [ROTA, 'herdada: !!qualidadeHerdada || !!herancaPersonagem0612, estrela', 'herdada: !!qualidadeHerdada, estrela'],
  [ROTA, 'if (kling4DescritorForte1911 && cenaComFichaVale2512(', 'if (cenaComFichaVale2512('],
  [ROTA, 'if (verbatim && !planoDeBrollAplicado && !hollywoodPath) {', 'if (verbatim && !hollywoodPath) {'],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: cena com ficha (${contra.length}/${contra.length} contraprovas reprovadas)`)
