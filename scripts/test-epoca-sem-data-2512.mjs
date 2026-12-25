// KINEO-EPOCA-SEM-DATA-2512 — a história antiga sem ano ganha época com nome e roupa; objeto antigo e história que só cita a Bíblia saem iguais. Offline, frases inventadas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/epocaSemData2512.ts', DATA = 'lib/cinematic/epocaPorCena2512.ts', PL = 'lib/kling4QuatroPlanos.ts', TRAVA = 'lib/cinematic/elencoTrava.ts', K4 = 'lib/cinematic/cenaKling4.ts'
const carrega = (troca) => createOfflineLoader({ source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const P = (...linhas) => linhas.map(([pexelsQuery, voiceover]) => ({ pexelsQuery, voiceover }))
const M = 'medieval times', V = 'ancient biblical times', J = 'the first century'
const COM = {
  'praça medieval': [P(['medieval town square', 'Everyone here hears what you think.'], ['young woman in tavern', 'Only Lena is silent.']), [M, M]],
  'castelo medieval que hoje é visto': [P(['medieval castle siege', 'The king refused to leave.'], ['castle ruins today', 'Today, grass grows there.']), [M, null]],
  'Davi e Golias em espanhol': [P(['giant warrior statue', 'Todos temían a Goliat.'], ['shepherd with sling', 'Pero David, un pastor, tomó una piedra.']), [V, V]],
  'Lázaro em português': [P(['rock tomb', 'Quatro dias depois, Jesus chegou ao túmulo de Lázaro.'], ['crowd', 'Ele saiu andando.']), [J, J]],
  'Moisés': [P(['desert', 'Moses raised his staff.'], ['sea waves', 'The Red Sea opened.']), [V, V]],
  'século escrito': [P(['11th century harbor', 'A fleet waited for the wind.'], ['ships', 'It never came.']), ['the 11th century', 'the 11th century']],
  'Roma antiga': [P(['crowded forum', 'In ancient Rome, one baker fed a legion.'], ['oven', 'He never slept.']), ['ancient Rome', 'ancient Rome']],
  'Japão feudal': [P(['snowy path', 'In feudal Japan, a messenger ran for nine days.'], ['gate', 'Nobody opened.']), ['feudal Japan', 'feudal Japan']],
}
const SEM = {
  'história inventada que só cita a Bíblia': P(['kitchen at night', 'Grandma reads the Bible about David and Goliath.'], ['old book', 'She smiles.']),
  'oração de hoje': P(['city bus', 'He prays to Jesus on the bus, like the disciples did.'], ['street', 'Then his phone rings.']),
  'nome sozinho': P(['skate park', 'David learned to skate in a week.'], ['ramp', 'His friend Moses filmed it.']),
  'Jesus sozinho': P(['sunrise', 'Jesus loves you.'], ['field', 'Never forget it.']),
  'estátua de Davi': P(['marble', 'The statue shows David before he met Goliath.'], ['gallery', 'He looks calm.']),
  'mapa antigo': P(['old library', 'An ancient map was hidden in a wall.'], ['medieval scrolls', 'Nobody could read it.']),
  'reflexo antigo': P(['skin close up', 'Goosebumps are an ancient response.'], ['ancient human survival', 'They made us look bigger.']),
  'castelo achado por radar': P(['dublin street', 'A hidden medieval castle lay below.'], ['archaeologist with tools', 'Archaeologists found it with radar.']),
  'tumba egípcia e o mel': P(['ancient egyptian tombs', 'Honey never spoils.'], ['jar on shelf', 'It has almost no water.']),
  'medieval citado uma vez no meio': P(['designer at work', 'This lamp has a strange shape.'], ['medieval castle', 'It copies a tower.'], ['shop', 'People love it.']),
}
const G = (partes) => partes.map((_, i) => [i])
const FICHA = { tipo: 'humano', nome: 'Lena', canonica: 'Lena, exactly as the author wrote; appearance anchors: long dark brown braids, light skin, wearing olive green jacket and pants; a real person filmed in photorealistic live action' }
const texto = (partes) => partes.map((p, i) => `PART ${i + 1}: [Pexels: ${p.pexelsQuery}] ${p.voiceover}`).join('\n')
function prova(troca) {
  const L = carrega(troca), S = L(MOD), D = L(DATA)
  const le = (partes) => { const falas = partes.map((p) => p.voiceover); return S.epocasSemData2512({ partes, falas, grupos: G(partes), datas: D.epocasDoFilme2512({ partes, falas, grupos: G(partes) }) }) }
  for (const [nome, [partes, quero]] of Object.entries(COM)) assert.deepEqual([...(le(partes) ?? [])].map((e) => e?.nome ?? null), quero, nome)
  for (const [nome, partes] of Object.entries(SEM)) {
    assert.equal(le(partes), null, nome)
    assert.equal(S.fichaSemData2512(FICHA, texto(partes)), FICHA, 'ficha: ' + nome)
  }
  // o plano: sai a frase vaga, entra a época com nome e roupa, sem lugar inventado e sem negação
  const vaga = ', period piece set strictly in the historical era being narrated: every person, building, street, vehicle and object belongs to that exact time — period clothing, period architecture and period transport only, as it really looked then'
  const plano = 'Film visual medium: photorealistic. Named character in this shot: Lena, a woman in her thirties, wearing an olive jacket and plain trousers — clearly visible in frame. A crowd fills the square' + vaga + ', 9:16 vertical framing'
  const e = le(COM['praça medieval'][0])[0], v = S.vestirEpocaSemData2512(plano, e, 'A square.')
  assert.match(v, / Period setting: medieval times\. People in the shot wear period-accurate medieval clothing true to their own place and role, such as wool tunics, linen shirts and cloaks, with period props\.$/)
  assert.doesNotMatch(v, /being narrated|olive jacket|trousers/); assert.match(v, /Lena, a woman in her thirties, wearing period-accurate medieval clothing — clearly visible/)
  for (const [partes] of Object.values(COM)) for (const x of le(partes) ?? []) if (x) assert.doesNotMatch(S.vestirEpocaSemData2512('A crowd.', x), /\b(?:no|not|never|without|Judea|Europe|Israel)\b/i)
  assert.match(S.vestirEpocaSemData2512(plano, e, 'Lena wears a jacket.'), /olive jacket and plain trousers/) // a roupa do autor manda
  const vazia = S.vestirEpocaSemData2512('A stone tower. No people, no human figures and no faces anywhere in this shot.', e); assert.match(vazia, /Period setting: medieval times\.$/); assert.doesNotMatch(vazia, /People in the shot/)
  assert.equal(S.vestirEpocaSemData2512(plano, null), plano); assert.equal(S.vestirEpocaSemData2512(v, e, 'A square.'), v)
  // cenário de outra cultura: nada de túnica europeia
  assert.equal(le(P(['medieval market in Baghdad', 'A scholar counted the stars.'], ['tower', 'He was right.']))[0].roupa, '')
  // a época chega ao texto curto do motor
  const curto = L(K4).promptDaCenaKling4(v, { look: 'photoreal', lookPhrase: 'photorealistic, ultra-detailed', suffix: '' }, 0); assert.match(curto, /Period setting: medieval times\./)
  // cena longa: no limite de 512 a linha de roupa cede, a época e a ação ficam
  const acao = 'A young messenger runs down the hill holding a sealed box above his head, slips in the mud, gets up again and reaches the heavy gate exactly as two guards begin to close it for the night.'
  const est = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story'), longo = L(K4).promptDaCenaKling4(S.vestirEpocaSemData2512(L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(acao, { mode: 'character_story', style: est, aspect: '9:16' }) + ' ', e), est, 1)
  assert.ok(longo.length <= 512 && longo.includes(acao.slice(0, -1)) && longo.includes('Period setting: medieval times.'), longo)
  // a ficha: sai a roupa de hoje que nós inventamos; a do autor e a túnica ficam
  const T = L(TRAVA), estilo = { look: 'photoreal', lookPhrase: 'photorealistic' }
  const f = T.travarEstiloDaFicha(FICHA, estilo, texto(COM['praça medieval'][0])).canonica; assert.doesNotMatch(f, /jacket|pants/); assert.match(f, /light skin, wearing period-accurate medieval clothing; a real person/)
  assert.match(T.travarEstiloDaFicha(FICHA, estilo, texto(COM['praça medieval'][0]) + ' Lena wears a green jacket.').canonica, /olive green jacket and pants/)
  const manto = { ...FICHA, canonica: 'David, wearing simple beige robe; a real person' }; assert.equal(S.fichaSemData2512(manto, texto(COM['Davi e Golias em espanhol'][0])), manto)
  const bicho = { ...FICHA, tipo: 'animal' }; assert.equal(S.fichaSemData2512(bicho, texto(COM['praça medieval'][0])), bicho)
  // com ano no roteiro, quem manda é a época de sempre
  const ano = P(['medieval town', 'In 1304, the gate fell.'], ['wall', 'Nobody slept.']); assert.equal(le(ano), null); assert.equal(S.fichaSemData2512(FICHA, texto(ano)), FICHA)
}
prova()
const contra = [
  [MOD, "ModoEpocaSemData2512 = 'public'", "ModoEpocaSemData2512 = 'off'"],
  [MOD, 'SO_CITA.test(tudo) || OBRA', 'OBRA'],
  [MOD, 're(a).test(tudo) && re(b).test(tudo)', 're(a).test(tudo)'],
  [MOD, "OBRA_DE_ARTE.test(unidades.map((u) => u.fala).join(' ')) || ", ''],
  [MOD, '  if (FILME_DE_HOJE.test(tudo)) return null\n', ''],
  [MOD, 'if (!lidas[0] && lidas.filter(Boolean).length < 2) return null', ''],
  [MOD, 'hoje[i] ? null : e ?? doFilme', 'e ?? doFilme'],
  [MOD, ".replace(TRAVA_VAGA, '')", ''],
  [MOD, 'const outraCultura = OUTRA_CULTURA.test(tudo)', 'const outraCultura = false'],
  [MOD, "f.tipo !== 'humano' || ROUPA_DO_AUTOR.test(String(textoDoPedido ?? ''))", "f.tipo !== 'humano'"],
  [MOD, 'const gente = !p.includes(SEM_GENTE)', 'const gente = true'],
  [TRAVA, 'const f2512 = fichaSemData2512(f, textoDoPedido)', 'const f2512 = f'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replace(/\r\n/g, '\n')
const tem = (t) => assert.equal(rota.split(t).length, 2, 'rota: ' + t.slice(0, 90))
tem("semData2512 && (semData2512[i] || !epocas2512) ? '' : epocas2512?.variasDatas ?"); tem('datas: epocas2512 })')
tem('semData2512 && !epocaVisual) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = vestirEpocaSemData2512(classicScenePrompts[i], semData2512[i], prompt)')
assert.ok(rota.indexOf('= vestirEpocaSemData2512(') > rota.indexOf('const elencoEpoca = prepararQualidadeDoFilme('), 'a época entra depois do elenco')
console.log(`ok: época sem data (${Object.keys(COM).length} com época, ${Object.keys(SEM).length} iguais, ${contra.length}/${contra.length} contraprovas reprovadas)`)
