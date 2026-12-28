// MARCA-NA-CENA-2812 — no roteiro marcado, a cena de uma parte só mostra o que o autor escreveu na marca. Guardião sem rede e sem custo; as histórias são inventadas.
// Trava: (a) 28 marcas, cada uma com duas imagens do planejador: a que conta a mesma coisa fica, a que conta outra dá lugar à marca; (b) palavras em qualquer ordem e pela raiz; metade exata fica; (c) lugar, clima, coisa em
// movimento e marca de até três palavras nunca vencem; quem faz o quê se lê também com profissão rara, nome, bicho e passado; (d) marca em outra língua, em doze línguas, fica com a imagem do planejador; (e) só a cena de uma
// parte, e só a parte que está numa cena só; o registro leva cena, quanto achou e se entrou, e nenhum texto; chave desligada = byte a byte; (f) a rota só chama no roteiro marcado, em blocos e sem plano editado na tela, depois
// do último escritor de imagens e antes da foto, e um erro ali não derruba o filme; (g) um filme inteiro na rota de verdade: seis partes em quatro cenas, voz medida, com o supervisor reescrevendo a virada: foto e plano com a marca.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'

const ts = createRequire(import.meta.url)('typescript'), MARCA = 'lib/cinematic/marcaNaCena2812.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), le = (arq) => lf(readFileSync(arq, 'utf8')), linhas = (t) => t.trim().split('\n'), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), mesmo = (a, b, o) => assert.equal(JSON.stringify(a), JSON.stringify(b), o)
const troca = (de, para) => (t) => { if (t.split(de).length !== 2) throw new Error('contraprova sem alvo: ' + de.slice(0, 80)); return t.replace(de, () => para) }
const real = createOfflineLoader({ mocks: { '@fal-ai/client': { fal: {} } }, source: (_, t) => lf(t) }), prontos = Object.fromEntries([...le(MARCA).matchAll(/ from '(@\/[^']+)'/g)].map(([, s]) => [s, real(s.slice(2) + '.ts')]))
const carrega = (mudar) => createOfflineLoader({ mocks: prontos, source: (rel, t) => (rel === MARCA && mudar ? mudar(lf(t)) : lf(t)) })(MARCA)

// ── as marcas: [o que o autor escreveu, a imagem que conta a mesma coisa, a imagem que conta outra] ──
const PARES = [
  ['A girl releases a paper lantern into the night sky', 'A young girl in a red coat lets go of a glowing paper lantern that drifts up into a dark starry sky above the village rooftops', 'A quiet village at night with lights in the windows and smoke rising from the chimneys'],
  ['A fisherman pulls an empty net from the sea at dawn', 'Weathered fisherman hauling a dripping, empty net over the side of a small wooden boat, pink dawn light on the calm sea', 'Calm sea at dawn with distant gulls and a pale horizon'],
  ['A woman opens an old letter beside the kitchen window', 'A woman in a blue cardigan unfolds a yellowed letter beside a frosted kitchen window, soft morning light on her face', 'A stack of old books on a dusty shelf near a window'],
  ['Firefighters carry a child out of a burning house', 'Two firefighters in soot-covered gear rush out of a burning two-storey house, one of them holding a small child wrapped in a blanket', 'A burning house at night, flames climbing from the roof as neighbors watch from the street'],
  ['A clockmaker repairs a tiny gold watch at night', 'An elderly clockmaker bends over a tiny gold pocket watch with tweezers, a single lamp lighting the cluttered bench at night', 'A tall clock tower above the town square at night, snow falling slowly'],
  ['A brown dog waits alone at the train station', 'A shaggy brown dog sits alone on the platform of a small train station as the last carriage pulls away', 'An old steam train leaves the station in a cloud of white smoke'],
  ['Workers build a stone bridge across the river', 'Dozens of workers in linen shirts haul stone blocks onto a half-finished bridge spanning a fast green river', 'A wide green river winding through a misty valley at sunrise'],
  ['A boy plants a small tree in dry soil', 'A barefoot boy pats down the dry cracked soil around a small green sapling', 'Dry cracked soil under a burning sun, the wind lifting dust'],
  ['A pianist plays in an empty concert hall', 'A lone pianist at a black grand piano on the stage of a vast, empty concert hall, seen from the balcony', 'Rows of empty red seats in a dark theater'],
  ['Two brothers hug at the airport gate', 'Two brothers in travel coats embrace tightly near an airport gate while passengers walk past', 'A plane takes off from a runway at dusk'],
  ['A grandmother teaches the girl to bake bread', "A grandmother guides a little girl's hands as they knead bread dough on a floured kitchen table", 'Fresh bread cooling on a wooden table in an empty kitchen'],
  ['The astronaut looks at Earth through a round window', 'An astronaut floats weightless in front of a round window, the blue Earth glowing outside', 'A rocket rises above the launch pad in a column of fire'],
  ['A mechanic fixes an old red truck in a garage', 'A mechanic in greasy overalls leans under the raised hood of a rusty red pickup inside a dim garage', 'A rusty pickup parked on a desert road at noon'],
  ['Children run through a field of sunflowers', 'Three laughing children race between tall sunflowers in a golden field', 'A single flower turning toward the sun in a quiet garden'],
  ['A nurse holds the hand of a sick soldier', 'A nurse sits beside a hospital bed, holding the hand of a pale, bandaged soldier', 'A row of empty hospital beds with white sheets'],
  ['A baker shares warm bread with a stranger in the snow', 'A baker in a white apron hands a loaf of warm bread to a stranger sitting in the snow outside the shop', 'Snow falls on a closed bakery, its sign swinging in the wind'],
  ['Two climbers reach the snowy summit and raise their arms', 'Two exhausted climbers raise their arms in triumph on a narrow snowy summit above the clouds', 'A snowy mountain range under a clear blue sky, seen from far away'],
  ['A shepherd leads his flock across a narrow bridge', 'A shepherd with a wooden staff guides a long line of sheep over a narrow stone bridge', 'A narrow stone bridge over a deep green gorge, morning mist'],
  ['A tailor measures a nervous groom with a yellow tape', 'An old tailor stretches a yellow measuring tape across the shoulders of a nervous young groom', 'Rolls of colored fabric stacked on the shelves of a quiet shop'],
  ['Two children bury a tin box under an oak tree', 'Two muddy children lower a small tin box into a hole at the foot of a huge oak tree', 'A huge oak tree alone on a hill, its branches moving in the wind'],
  ['A guard opens the heavy prison gate for a smiling woman', 'A uniformed guard swings open a heavy iron gate as a smiling woman walks out of the prison with a small suitcase', 'A long prison corridor with closed iron doors and a flickering lamp'],
  ['A lifeguard pulls a tired swimmer onto the sand', 'A lifeguard in red drags a tired swimmer out of the surf and onto the wet sand', 'Empty beach towers at sunset, waves rolling over the sand'],
  ['The cook tastes the soup and burns his tongue', 'A round cook in a white hat tastes steaming soup from a ladle and jerks back, his tongue burned', 'A big copper pot of soup boiling on an old stove'],
  ['A violinist plays for the patients in a hospital garden', 'A violinist in a grey suit plays among patients in wheelchairs in a sunny hospital garden', 'An empty hospital garden with benches under tall trees'],
  ["A fox drops a blue stone on the baker's doorstep", 'A thin fox leaves a small blue stone on the doorstep of a bakery, looking up at the window', 'The closed door of a bakery in the early morning, soft light on the step'],
  ['An engineer stops the giant turbine with one hand', 'An engineer in a yellow helmet slams one hand on a red button as a giant turbine slows down', 'A row of steel pipes in a dark power plant, steam rising'],
  ['A queen places her crown on the head of a farmer', 'A queen in a simple dress lowers her golden crown onto the head of a kneeling farmer', 'A golden throne in a vast empty hall, sunlight through tall windows'],
  ['Three sailors tie a torn sail to the broken mast', 'Three soaked sailors on a tilting deck tie a torn white sail around the broken mast', 'A wooden ship on the horizon under heavy clouds'],
]
// lugar, clima, termo de busca e coisa em movimento: não dizem quem faz o quê
const SEM_QUEM = linhas(`
old lighthouse during a heavy storm at night
foggy mountain forest at sunrise
empty city street with neon lights at midnight
stack of old books on a dusty wooden shelf
abandoned amusement park covered in snow
a burning house at night with thick smoke
snowy mountain peaks above the clouds
ocean waves crashing on rocks at sunset
an old train crossing a stone bridge at night
candle flame flickering in a dark room
vintage pocket watch on a velvet cloth
time-lapse of clouds moving over the city
aerial view of a winding river in the valley
rusty swing set in an empty playground
steam rising from a cup of coffee
old wedding photograph in a silver frame
stone building at the end of a long road
money falling from the sky in slow motion
stock market chart going up on a screen
luxury car driving on a coastal road at sunset
a wooden boat on a calm lake at dawn
volcano erupting at night with rivers of lava
a storm breaks the mast of a wooden ship
storm waves hitting a stone lighthouse
a long village road at night with nobody walking there`)
const COM_QUEM = linhas(`
cobbler stitching a boot by candlelight
Nun ringing the bell of a stone chapel
a blacksmith hammers a glowing horseshoe
A samurai lowers his sword in front of the gate
Marin unrolls the yellowed letter
Ada and her brother push the boat into the water
a fox stealing bread from a kitchen window
bees swarm around the beekeeper
A robot plants a flower on the moon
hands counting coins on a wooden table
A girl who carries a lantern climbs the tower stairs
Close-up of a grandmother kissing the baby's forehead
wide shot of soldiers marching through deep snow
storm outside while a mother comforts her son
woman dressed in white opens the door
a king gave his ring to a servant
man walking alone in city at night
she closes her eyes and breathes in slowly
a kid blows out seven candles on a cake
Children build a snow castle behind the school`)
const OUTRA_LINGUA = { es: ['un panadero abre la puerta del horno antes del amanecer', 'mujer abre una carta junto a la ventana', 'dos hermanas a la orilla del río'], pt: ['pescador puxa a rede vazia ao amanhecer', 'avó conta moedas sobre a mesa de madeira', 'dois marinheiros puxam a âncora no fim da tarde'],
  fr: ['un boulanger ouvre la porte du four avant l’aube', 'vieille femme compte ses pièces sur la table'], de: ['ein Bäcker öffnet die Ofentür vor Sonnenaufgang', 'alte Frau steht an einem dunklen Fenster'], it: ['il pescatore tira la rete vuota all’alba', 'tre amici corrono verso il treno in partenza'],
  pl: ['dziewczyna wypuszcza papierowy lampion w nocne niebo', 'rybak wyciąga pustą sieć z morza o świcie'], tr: ['fırıncı şafaktan önce fırının kapısını açıyor', 'her sabah yaşlı kadın pencereyi açar'], nl: ['een bakker opent de oven voor zonsopgang'],
  ru: ['девушка отпускает бумажный фонарь в ночное небо'], ar: ['الخباز يفتح باب الفرن قبل الفجر'], hi: ['एक लड़की रात में कागज़ की लालटेन छोड़ती है'], ja: ['少女が夜空に紙の灯籠を放す'] }

/** As regras da peça. Devolve o que falhou. */
function provas(M) {
  const f = [], ve = (ok, o) => { if (!ok) f.push(o) }, quanto = (i, m, en = true) => M.quantoDaMarca2812(i, m, en), umaCena = (imagem, marca, en = true) => M.marcaNaCena2812([imagem], [marca], [[0]], en)
  // (a) os dois lados de cada par
  for (const [m, mesma, outra] of PARES) {
    const a = umaCena(mesma, m), b = umaCena(outra, m)
    ve(a.imagens[0] === mesma && a.vistas[0]?.[1] >= 0.5 && a.vistas[0][2] === 0, `(a) conta a mesma coisa e saiu: ${m}`)
    ve(b.imagens[0] === `${m}.` && b.vistas[0]?.[1] < 0.5 && b.vistas[0][2] === 1, `(a) conta outra coisa e ficou: ${m}`)
  }
  // (b) qualquer ordem, pela raiz, e a metade exata fica
  ve(quanto('For a lost child, lantern in hand, the girls were carrying light', 'A girl carries lanterns for lost children') === 1, '(b) a ordem ou a forma da palavra mudou a conta')
  for (const g of ['carry carries carried carrying', 'stop stops stopped stopping', 'bake bakes baked baking', 'city cities', 'lantern lanterns', 'knife knives', 'box boxes', 'kiss kisses kissed kissing', 'woman women', 'shoe shoes'].map((x) => x.split(' '))) for (const x of g) for (const y of g)
    ve(quanto(`Something ${y} there`, `The sailor sees nine ${x} near purple velvet curtains`) === quanto(`Something ${x} there`, `The sailor sees nine ${x} near purple velvet curtains`), `(b) "${x}" e "${y}" não são a mesma palavra`)
  ve(quanto('A purple tent beside a gate', 'A sailor paints the purple gate') === 0.5 && umaCena('A purple tent beside a gate', 'A sailor paints the purple gate').vistas[0]?.[2] === 0, '(b) com metade das palavras a imagem do planejador fica')
  // (c) quem faz o quê
  for (const m of [...SEM_QUEM, 'sunset beach', 'A girl opens the door', '']) ve(quanto('A crowded market in the morning', m) === null, `(c) decidiu sem dizer quem faz o quê, ou com menos de 4 palavras: ${m}`)
  for (const m of COM_QUEM) ve(M.dizQuemFazOQue2812(m), `(c) não leu quem faz o quê: ${m}`)
  // (d) a língua: no filme na língua dela e no filme em inglês
  for (const [l, ms] of Object.entries(OUTRA_LINGUA)) for (const m of ms) for (const en of [false, true]) ve(quanto('A quiet street at night with lamps in the windows', m, en) === null, `(d) ${l}: decidiu por palavra uma marca que não está em inglês: ${m}`)
  ve(quanto('A quiet street at night', 'duas meninas a cavalo perto do rio', false) === null, '(d) no filme em outra língua, marca que não se reconhece como inglês não decide')
  ve(umaCena('A quiet street at night', 'The girl opens the old letter with her brother', false).vistas[0]?.[2] === 1, '(d) marca em inglês num filme em outra língua decide')
  // (e) só a cena de uma parte; a parte dividida em duas cenas fica; o registro só tem números
  const [[m0, , o0], [m1], [m2], [m3], [m4], [m5, a5]] = PARES, imagens = [o0, `${m1}, soft light.`, `${m3}, soft light.`, a5], x = M.marcaNaCena2812(imagens, [m0, m1, m2, m3, m4, m5], [[0], [1, 2], [3, 4], [5]], true)
  ve(igual(x.imagens, [`${m0}.`, ...imagens.slice(1)]), '(e) seis partes em quatro cenas: só a primeira muda')
  ve(x.vistas.length === 2 && x.vistas[0][0] === 1 && x.vistas[0][2] === 1 && x.vistas[1][0] === 4 && x.vistas[1][2] === 0 && x.vistas.flat().every(Number.isFinite), '(e) o registro: cena, quanto achou e se entrou')
  ve(igual(M.marcaNaCena2812([o0, o0], [m0, m1], [[0], [1, 0]], true).imagens, [o0, o0]) && igual(M.marcaNaCena2812([o0, o0], [m0], [[0], [0]], true), { vistas: [], imagens: [o0, o0] }), '(e) a parte dividida em duas cenas não se repete nas duas')
  ve(igual(M.marcaNaCena2812([o0], [m0], [[0]], true, 'off'), { imagens: [o0], vistas: [] }) && igual(M.marcaNaCena2812([o0], [], [[0]], true), { vistas: [], imagens: [o0] }), '(e) desligada, ou sem marca: a imagem de antes')
  ve(umaCena(o0, `  ${m0.toLowerCase()} . `).imagens[0] === `${m0}.`, '(e) a marca entra como frase')
  return f
}
assert.ok(PARES.length >= 24 && Object.keys(OUTRA_LINGUA).length >= 5)
mesmo(provas(carrega()), [])
const PURAS = [
  ['a imagem que conta a mesma coisa sai', troca('CONTA_A_MESMA = 0.5', 'CONTA_A_MESMA = 0.95')], ['a que conta outra fica', troca('CONTA_A_MESMA = 0.5', 'CONTA_A_MESMA = 0.2')], ['metade exata sai', troca('tem < CONTA_A_MESMA', 'tem <= CONTA_A_MESMA')],
  ['marca de três palavras vence', troca('PALAVRAS_DA_MARCA = 4', 'PALAVRAS_DA_MARCA = 3')], ['sem a raiz', troca('new Set(palavrasDeCena1112(t).map(raiz))', 'new Set(palavrasDeCena1112(t))')], ['sem os plurais irregulares', troca('p = PLURAL[w] ?? w', 'p = w')],
  ['lugar e clima vencem', troca(' || !dizQuemFazOQue2812(marca)) return null', ') return null')], ['a língua não conta', troca(' || !emIngles(marca, filmeEmIngles)', '')], ['na dúvida, é inglês', troca('(filmeEmIngles || lida.ingles)', '(true || lida.ingles)')],
  ['qualquer palavra antes de "a" é verbo', troca("? 'objeto' : null\n  if (adjetivo", "? 'objeto' : 'objeto'\n  if (adjetivo")], ['coisa também faz', troca('!coisa(quem) && ', '')], ['só quem está na lista faz', troca("(como === 'objeto' || (!adjetivo(quem) && SO_VIVO_FAZ.has(raiz(w))))", 'false')],
  ['cena de duas partes também muda', troca('grupos[c]?.length === 1 ?', 'grupos[c]?.length ?')], ['parte dividida se repete', troca(' || grupos.filter((g) => g.includes(parte)).length !== 1', '')], ['o registro some', troca('vistas.push(', 'void (')], ['a chave não desliga', troca("if (modo !== 'public') return", 'if (false) return')],
]
for (const [nome, mudar] of PURAS) assert.ok(provas(carrega(mudar)).length > 0, `contraprova viva: ${nome}`)

// ── (f) o trecho da rota, sozinho ──
const rota = le(ROTA), INICIO = '    let marcas2812: MarcaNaCena2812[] = []\n', FIM_DO_TRECHO = '    // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412 — rede', EXCECAO = "    if (personagemCenas && typeof marcas2812 !== 'undefined')"
const onde = (t) => { const i = rota.indexOf(t); assert.ok(i > 0, 'a rota mudou: ' + t); return i }
assert.ok(onde('await alignShotsToSpeech({') < onde(INICIO) && onde(INICIO) < onde('const source1412 = ') && onde('const source1412 = ') < onde('    const classicScenePrompts = scenes.map('), 'a marca entra depois do último escritor de imagens e antes do plano e da foto')
assert.ok(onde('const personagemCenas = ') < onde(EXCECAO) && onde(EXCECAO) < onde('    if (personagemCenas) { for (let i = 0;'), 'a exceção vale antes de a rota usar os planos com o elenco')
const trecho = ts.transpileModule(rota.slice(onde(INICIO), onde(FIM_DO_TRECHO)), { compilerOptions: { target: 'ES2022' } }).outputText
const PARTES_DE = { ...real('lib/cinematic/planoPorParte2412.ts'), ...real('lib/cinematic/parteDoAutor2612.ts'), ...real('lib/cinematic/reguaMultiBloco0912.ts'), ...carrega() }, tres = PARES.slice(0, 3), falas = ['The night was finally quiet.', 'And the sea gave nothing back.', 'Then the letter came.']
function noTrecho(mudar = {}) {
  const avisos = [], c = { manualShots: true, planoDeBrollAplicado: false, viaMultiBloco0612: { ativa: true }, hollywoodPath: false, ehStandardMultiBloco0612: true, estrelaAtiva: false, duration: 30, aspectRequested: '9:16', kling4TrialCandidate: false, visualLookOverride: null, narrationLanguage: { language: 'en' }, generationId: 'g', user: { email: 'a@example.org' },
    contaDaCasaExata2511: (e) => e === 'casa', semFamosoNoTextoDoMotor2511: (t) => t, visualTextForFilmLook: (t) => t, parsedScript: { hasMarkers: true, segments: tres.map(([pexelsQuery], i) => ({ pexelsQuery, voiceover: falas[i] })) }, scenes: tres.map((p, i) => ({ aiPrompt: p[2], voiceover: falas[i] })),
    console: { log: () => {}, warn: (...a) => avisos.push(a.join(' ')) }, ...Object.fromEntries(['marcaNaCena2812', 'vaiEmBlocos0912', 'partesPorCena2412', 'partesNasCenas2612', 'parteDoAutorLigada2612'].map((n) => [n, PARTES_DE[n]])), ...mudar }
  const r = new Function(...Object.keys(c), `${trecho}\nreturn { marcas2812, imagens: scenes.map((s) => s.aiPrompt) }`)(...Object.values(c))
  return { ...r, avisos }
}
const DA_MARCA = tres.map(([m]) => `${m}.`), DE_ANTES = { marcas2812: [], imagens: tres.map((p) => p[2]), avisos: [] }, cenasCom = (l) => tres.map((p, i) => ({ aiPrompt: p[2], voiceover: l[i] }))
mesmo(noTrecho().imagens, DA_MARCA); mesmo(noTrecho().marcas2812.map((v) => [v[0], v[2]]), [[1, 1], [2, 1], [3, 1]])
for (const [nome, mudar] of Object.entries({ 'roteiro sem marca da pessoa': { manualShots: false }, 'texto sem marcadores': { parsedScript: { hasMarkers: false, segments: [] } }, 'plano editado na tela': { planoDeBrollAplicado: true }, 'filme que não vai em blocos': { duration: 15 }, 'fala que não bate com as partes': { scenes: cenasCom(['x', 'y', 'z']) }, 'peça ausente': { marcaNaCena2812: undefined } })) mesmo(noTrecho(mudar), DE_ANTES, nome)
// o nome de gente famosa e o estilo do filme passam pela mesma limpeza das cenas de duas partes
assert.equal(noTrecho({ semFamosoNoTextoDoMotor2511: (t) => t.replace('fisherman', 'bearded man') }).imagens[1], 'A bearded man pulls an empty net from the sea at dawn.')
assert.equal(noTrecho({ visualLookOverride: 'x', visualTextForFilmLook: (t) => t.replace('kitchen', 'drawn kitchen') }).imagens[2], 'A woman opens an old letter beside the drawn kitchen window.')
{ const r = noTrecho({ marcaNaCena2812: () => { throw new Error('quebrou') } }); mesmo([r.imagens, r.marcas2812, r.avisos.length], [DE_ANTES.imagens, [], 1]) }

// ── (g) o filme inteiro ──
const HISTORIA = [
  ['Every night, long after the whole town is asleep, the old cobbler works alone on one last pair.', 'A cobbler stitches a red shoe by candlelight'], ['A dancer had left them at his door, with both of the red soles worn through.', 'A young dancer leaves a pair of worn red shoes at a wooden door'],
  ['She had one single show left to dance, and no money for another pair.', 'A young dancer counts three small coins in the palm of her hand'], ['He worked stitch by stitch, and did not stop until the candle was almost gone.', 'A cobbler hammers a new sole onto a red shoe beside a candle'],
  ['In the morning the shoes were waiting for her on the stone step, shining like new.', 'A pair of shining red shoes waits on a stone step at dawn'], ['That evening she stopped the music, and pointed to the cobbler sitting in the very last row.', 'A dancer on a stage points to a cobbler in the last row of a theater'],
], COMECA = [0, 5.86, 11.02, 15.4, 20.3, 26.1], FIM = 33.4, narracao = HISTORIA.map((h) => h[0]).join(' ')
const DO_PLANEJADOR = ['A quiet town square under the moon, closed shutters and a dry fountain, slow push-in, cold blue light.', 'Rows of velvet seats in an empty hall, dust floating in the spotlight, slow pull-back.'], DO_SUPERVISOR = 'An empty stage with a single spotlight and a closed velvet curtain, wide shot.'
const palavras = HISTORIA.flatMap(([f], k) => { const p = f.split(' '), passo = Math.min(0.42, (((COMECA[k + 1] ?? FIM) - COMECA[k]) * 0.88) / p.length); return p.map((word, i) => ({ word, start: +(COMECA[k] + i * passo).toFixed(2), end: +(COMECA[k] + (i + 0.9) * passo).toFixed(2) })) })
const { partesPorCena2412 } = PARTES_DE, { seedanceShortMarkedScenes } = real('lib/durationByEngine.ts')
async function filme(mudar = {}) {
  const partes = HISTORIA.map(([voiceover, pexelsQuery]) => ({ voiceover, pexelsQuery }))
  let grupos = null, supervisor = 0
  const r = await pedirFilme({ email: 'a@example.org', perfil: { video_credits: 400, plan: 'creator', has_paid: true, trial_status: null }, script: partes.map((p, i) => `PART ${i + 1}: [Pexels: ${p.pexelsQuery}] ${p.voiceover}`).join('\n\n'), idea: 'A short film about a cobbler and a dancer.',
    corpo: { duration: 35, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: 'ai', engine: 'seedance', language: 'en' }, segundosDaVoz: FIM, escuta: () => ({ text: narracao, duration: FIM, words: palavras, segments: [{ start: 0, end: FIM, text: narracao }] }),
    // a voz de sempre, para o teste não depender do gravador de MP3
    source: (rel, t) => { const s = rel.endsWith('lib/vozGemini2212.ts') ? t.replace(/(VOZ_GEMINI_(?:LIVE_2212|INGLES_2612) = )true/g, '$1false') : t, m = Object.entries(mudar).find(([k]) => rel.replace(/\\/g, '/').endsWith(k)); return m ? m[1](lf(s)) : s },
    iaAntes: (t) => { const n = /EXACTLY (\d+) items/.exec(t)
      if (/continuity supervisor/.test(t)) { supervisor++; return JSON.stringify({ scenes: [{ i: 4, action: 'rewrite', shot: DO_SUPERVISOR, why: 'closer to the line' }] }) }
      if (!n) return /return its CAST/.test(t) ? JSON.stringify({ protagonist: null, supporting: [], places_and_orgs: [] }) : null
      grupos = partesPorCena2412(partes, seedanceShortMarkedScenes({ segments: partes, narration: narracao }, Number(n[1]), { alinharFatias: true }).map((x) => x.voiceover), true)
      return JSON.stringify({ descriptions: grupos.map((g, c) => (g.length > 1 ? `${partes[g[0]].pexelsQuery}, soft light all around.` : DO_PLANEJADOR[c ? 1 : 0])) }) } })
  const pedidos = r.mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST').map((x) => ({ url: x.url, corpo: typeof x.corpo === 'string' ? JSON.parse(x.corpo) : x.corpo }))
  const blocos = pedidos.filter((p) => /google\/gemini-omni/.test(p.url)), planos = blocos.flatMap((p) => p.corpo.prompt.split('\n').filter((l) => /^\d+-\d+ s \(shot/.test(l)).map((l) => l.replace(/^[^:]*: /, '')))
  return { status: r.status, grupos, supervisor, planos, segundos: blocos.map((p) => Number(p.corpo.duration)), fotos: pedidos.filter((p) => /fal\.run/.test(p.url) && !/gemini/.test(p.url)).map((p) => String(p.corpo?.prompt ?? '')), registro: r.json.omni_multibloco_0612 }
}
const tem = (l, x) => l.some((t) => t.includes(x)), [M1, , , , , M6] = HISTORIA.map((h) => h[1]), SEM_GENTE = 'No people, no human figures'
const novo = await filme(), antes = await filme({ [MARCA]: troca("MARCA_NA_CENA_DE_UMA_PARTE_2812: 'public' | 'off' = 'public'", "MARCA_NA_CENA_DE_UMA_PARTE_2812: 'public' | 'off' = 'off'") })
for (const f of [novo, antes]) { mesmo([f.status, f.grupos, f.planos.length, f.supervisor], [200, [[0], [1, 2], [3, 4], [5]], 6, 1]); assert.equal(f.segundos.reduce((a, b) => a + b, 0), 35) }
// antes: a virada da história não chegava nem à foto nem ao plano
assert.ok(!tem(antes.planos, M1) && !tem(antes.planos, M6) && !tem(antes.fotos, M6) && tem(antes.planos, 'An empty stage with a single spotlight') && !('marca_na_cena_2812' in antes.registro))
// agora: a foto da cena e o plano dela mostram a marca, com o estilo de toda cena, e o que o planejador e o supervisor puseram no lugar sai dos dois
for (const [m, i] of [[M1, 0], [M6, 5]]) { assert.ok(novo.planos[i].includes(m) && /photoreal/i.test(novo.planos[i]), 'o plano não mostra a marca: ' + m); assert.ok(novo.fotos.some((f) => f.includes(m) && f.includes('Film visual medium: photorealistic')), 'a foto não mostra a marca: ' + m) }
for (const l of [novo.planos, novo.fotos]) assert.ok(!tem(l, 'quiet town square') && !tem(l, 'velvet seats') && !tem(l, 'single spotlight'))
assert.ok(!novo.planos[0].includes(SEM_GENTE) && !novo.fotos.some((f) => f.includes(M1) && f.includes(SEM_GENTE)), 'a cena do sapateiro não pode dizer "No people"')
assert.equal(novo.registro.corte_na_fala_2612.naTroca2812.cortadas, 0, 'com a voz medida, a virada de bloco cai na troca de cena também na rota de verdade') // FILME-LONGO-2812
// as cenas de duas partes seguem iguais, e o registro do filme diz cena, quanto achou e se entrou
mesmo(novo.planos.slice(1, 5), antes.planos.slice(1, 5)); mesmo(novo.registro.marca_na_cena_2812, [[1, 0, 1], [4, 0.14, 1]])
// contraprova: sem a exceção da rota, a profissão que a lista não conhece ganha "No people" ao lado da marca
const semExcecao = await filme({ [ROTA]: troca(EXCECAO, '    if (false)') }); assert.ok(semExcecao.planos[0].includes(M1) && semExcecao.planos[0].includes(SEM_GENTE), 'contraprova viva: a exceção da rota')
console.log(`MARCA-NA-CENA-2812: OK · ${PARES.length} pares, ${SEM_QUEM.length + COM_QUEM.length} marcas de leitura, ${Object.keys(OUTRA_LINGUA).length} línguas, ${PURAS.length + 1} contraprovas, filme de seis partes em quatro cenas`)
