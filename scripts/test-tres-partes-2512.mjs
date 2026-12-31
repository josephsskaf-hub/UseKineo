// KINEO-TRES-PARTES-2512 — o nosso escritor pede 3 momentos para o filme de 15 s, um por cena; texto colado e diálogo seguem iguais. Offline, história inventada.
// Monta as instruções reais da rota nos dois jeitos; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/roteiroTresPartes2512.ts', ROTA = 'app/api/generate-script/route.ts'
const aplica = (troca, r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
}
const base = createOfflineLoader({}), K = base('lib/kling4TrialScript.ts'), F = base('lib/shortFilmScript.ts'), D = base('lib/durationByEngine.ts'), P = base('lib/scriptParser.ts')
const reguas = { ...base('lib/narrationFit.ts'), ...base('lib/scriptWriterRate.ts') }
const faixa = K.faixaDoKling4NoEscritor('en', null)
function prova(troca) {
  const M = createOfflineLoader({ source: (r, t) => aplica(troca, r, t) })(MOD)
  const rota = aplica(troca, ROTA, fs.readFileSync(new URL('../' + ROTA, import.meta.url), 'utf8'))
  const i = rota.indexOf('function buildSystemPrompt('), fonte = rota.slice(i, rota.indexOf('\n}\n', i) + 3)
  const nomes = ['minWordsFor', 'maxWordsFor', 'WORDS_PER_SECOND', 'MIN_COVERAGE', 'regraDaDataReal', 'LANGUAGE_NAMES'], valores = nomes.map((n) => (n === 'regraDaDataReal' ? () => '' : n === 'LANGUAGE_NAMES' ? { es: 'Spanish' } : reguas[n]))
  const monta = new Function(...nomes, `${ts.transpile(fonte, { target: ts.ScriptTarget.ES2022 })};return buildSystemPrompt`)(...valores)
  // as mesmas emendas da rota, executadas: o que o escritor recebe
  const linhas = rota.split('\n')
  const emenda = (x) => { const l = linhas.find((y) => y.includes(x)); assert.ok(l, 'linha da rota: ' + x); return l }
  const instrucao = (curta, tres) => {
    const amb = { pedido3112: null, buildSystemPrompt: monta, comTresPartes2512: M.comTresPartes2512, tresPartes2512: tres, language: 'en', alvoSegundos: 15, regua: { wordsPerSecond: 2.5, coverage: 0.95 }, idiomaDoRitmo: undefined, faixaEmBlocos0912: null, comCena3012: false, shortPlan: curta ? faixa : null, storyOrder: '', colado: { pasted: false }, planoDoTamanho: null, faixaK4: faixa, instrucaoDoKling4NoEscritor: K.instrucaoDoKling4NoEscritor, instrucaoDoColadoNoKling4: () => '', PASTED_SCRIPT_RULE: '', PRODUCTION_BRIEF_RULE: '', SCENE_DESCRIPTION_RULE: '', instrucaoDoPlano: () => '' }
    const a = linhas.findIndex((l) => l.includes('const limite3112 = ')), b = linhas.findIndex((l) => l.includes('const temaDoEscritor = '))
    return new Function(...Object.keys(amb), `${ts.transpile(linhas.slice(a, b).join('\n'), { target: ts.ScriptTarget.ES2022 })};return PROMPT_DO_ROTEIRO`)(...Object.values(amb))
  }
  for (const curta of [true, false]) {
    const quatro = instrucao(curta, false), tres = instrucao(curta, true)
    assert.match(quatro, /MICRO REWARD 2/); assert.ok(!quatro.includes('THREE MOMENTS'))
    assert.equal(tres.split('THREE MOMENTS').length, 2) // a regra entra uma vez, e por último
    assert.ok(tres.trim().endsWith(M.REGRA_DAS_TRES_PARTES_2512 + M.orcamentoDasTresPartes2512(faixa)))
    const semRegra = tres.replace(M.REGRA_DAS_TRES_PARTES_2512, '')
    assert.doesNotMatch(semRegra, /four lines|four headers|two middle actions|Still HOOK|sections, in this order: HOOK, MICRO REWARD 1, MICRO REWARD 2/)
    if (curta) assert.doesNotMatch(semRegra, /MICRO REWARD 2/)
    assert.match(tres, new RegExp(`${faixa.min}-${faixa.max} spoken words`)) // o mesmo tamanho de sempre
    assert.match(tres, /Never invent names|Do not invent or exaggerate/); assert.match(tres, /Never change the ending/)
  }
  const nova = F.shortFilmRetryInstruction(32, 31, 15)
  assert.match(M.comTresPartes2512(nova, true, false), /ONLY these 3 sections[^:]*: HOOK, MICRO REWARD 1, PAYOFF\. Do NOT write MICRO REWARD 2, MICRO REWARD 3/)
  assert.equal(M.comTresPartes2512(nova, false, false), nova)
  assert.match(emenda('shortFilmRetryInstruction(tetoFilmeCurto'), /comTresPartes2512\(shortFilmRetryInstruction\(tetoFilmeCurto, pisoFilmeCurto, alvoSegundos\), tresPartes2512, false\)/)
  assert.match(emenda('const tresPartes2512 = '), /colado: colado\.pasted.*voice_mode\) === 'characters'/)
  emenda('tres_partes: TRES_PARTES_2512_VERSAO')
  // quem recebe: só a ideia escrita por nós, no filme de 15 s
  const ideia = { segundos: 15, engine: 'cinematic_ai', naFaixa: true, colado: false, dialogo: false, ideia: 'A shy baker leaves one loaf outside every night.' }
  assert.equal(M.TRES_PARTES_2512, 'public'); assert.equal(M.tresPartesVale2512(ideia), true); assert.equal(M.tresPartesVale2512(ideia, 'public'), true); assert.equal(M.tresPartesVale2512({ ...ideia, engine: 'seedance' }, 'public'), true); assert.equal(M.tresPartesVale2512(ideia, 'off'), false)
  for (const o of [{ colado: true }, { dialogo: true }, { segundos: 35 }, { engine: 'hollywood' }, { naFaixa: false }, { ideia: 'Three things honey can do that sugar cannot.' }]) assert.equal(M.tresPartesVale2512({ ...ideia, ...o }, 'public'), false, JSON.stringify(o))
  for (const t of ['3 facts about owls', 'Top 5 deserts', 'five strange but true facts about ice', 'Três coisas que o mel faz', '4 datos curiosos del mar', 'drei Fakten über Eulen', 'три факта о совах']) assert.equal(M.ideiaEmLista2512(t), true, t)
  for (const t of ['Why do cats land on their feet?', 'Two rival kite makers', 'Three friends find a boat', 'A 9 year old girl and her dog', 'In 1912 a ship left port', 'One reason the sky is dark', 'A town of 300 people keeps a secret']) assert.equal(M.ideiaEmLista2512(t), false, t)
}
prova()
// o roteiro de 3 partes atravessa o fecho do filme curto e vira uma cena por parte, sem juntar nem perder nada
const roteiro = 'HOOK: [Pexels: baker leaving bread] Every night a shy baker leaves one warm loaf on the step for a stranger.\nMICRO REWARD 1: [Pexels: empty basket key] One morning the basket is empty, except for a small brass key.\nPAYOFF: [Pexels: baker opening door] The key opens the empty shop next door.'
const conta = (t) => P.parseUserScript(t).narration.split(/\s+/).filter(Boolean).length
const fim = F.finishShortFilmScript(roteiro, { maxWords: 40, minWords: 31, countWords: conta, hardMaxWords: 56 })
assert.equal(fim.droppedBlocks.length + fim.droppedSections.length, 0)
const lido = P.parseUserScript(fim.script)
assert.equal(lido.segments.length, 3)
assert.deepEqual(D.seedanceShortMarkedScenes(lido).map((s) => s.voiceover), lido.segments.map((s) => s.voiceover))

const contra = [
  [MOD, "TRES_PARTES_2512: ModoTresPartes2512 = 'public'", "TRES_PARTES_2512: ModoTresPartes2512 = 'off'"],
  [MOD, ' && !p.colado', ''],
  [MOD, ' && !p.dialogo', ''],
  [MOD, ' && !ideiaEmLista2512(p.ideia)', ''],
  [MOD, '{0,3}?', '{0,0}'],
  [MOD, "'Keep the three headers and footage cues in English.'", "'Keep the four headers and footage cues in English.'"],
  [MOD, "'- Only HOOK, MICRO REWARD 1, PAYOFF — and'", "'- Still HOOK, MICRO REWARD 1, MICRO REWARD 2, PAYOFF — and'"],
  [MOD, "[/^Keep the two middle actions continuous\\. /gm, ''],", ''],
  [MOD, ' && !saida.includes(REGRA_DAS_TRES_PARTES_2512)', ' && false'],
  [ROTA, "      + (tresPartes2512 ? comTresPartes2512('', true, true, faixaK4) : '')", "      + ''"],
  [ROTA, 'faixaEmBlocos0912, shortPlan, comCena3012), tresPartes2512, false)', 'faixaEmBlocos0912, shortPlan, comCena3012), false, false)'],
  [ROTA, 'comTresPartes2512(instrucaoDoKling4NoEscritor(faixaK4), tresPartes2512, false)', 'instrucaoDoKling4NoEscritor(faixaK4)'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: três partes (${contra.length}/${contra.length} contraprovas reprovadas)`)
