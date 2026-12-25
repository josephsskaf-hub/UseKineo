// KINEO-EPOCA-POR-CENA-2512 — cada cena leva a data dela, até a frase; o marco datado é o da data; filme sem data, ou com uma só, sai igual. Offline, pedidos inventados.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/epocaPorCena2512.ts', EL = 'lib/cinematic/elencoEpoca.ts', MON = 'lib/cinematic/monumentoReal.ts', OMNI = 'lib/cinematic/omniMultiBloco0612.ts', PL = 'lib/kling4QuatroPlanos.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (troca) => createOfflineLoader({ source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const rota = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')
// a trava de época da própria rota, executada
const trava = (() => {
  const a = rota.indexOf('const ERA_YEAR_RE ='), b = rota.indexOf('// #441 — AI Gen quality', a); assert.ok(a > 0 && b > a)
  return new Function(ts.transpileModule(rota.slice(a, b), { compilerOptions: { target: 'ES2022' } }).outputText + '\nreturn eraLockSuffix')()
})()
const P = (...linhas) => linhas.map(([pexelsQuery, voiceover]) => ({ pexelsQuery, voiceover }))
const H = 'hoje'
// dez pedidos inventados: [partes, data de cada parte]
const PEDIDOS = {
  'três épocas de um relógio': [P(['clock tower crowd', 'In 1907, the first bell rang.'], ['dark tower', 'But in 1942, the bell stayed silent.'], ['modern city tower', 'Now it rings for everyone.']), ['1907', '1942', H]],
  'cena sem data herda a anterior': [P(['harbor at dawn', 'In 1850, a ship left port.'], ['open sea', 'The crew sang every night.'], ['harbor crowd', 'In 1853, only the ship came back.'], ['empty deck', 'Nobody was on board.']), ['1850', '1850', '1853', '1853']],
  'abertura sem data usa a do filme': [P(['storm over a village', 'One night changed this village.'], ['village square', 'It was June 1784.'], ['museum hall today', 'You can still see the bell.']), ['1784', '1784', H]],
  'a marcação vence a fala': [P(['1920s dance hall', 'My grandmother told me this in 1990.'], ['bedroom in 1990', 'She was still smiling.']), ['1920s', '1990']],
  'ano preso ao objeto não data a cena': [P(['museum today', 'A guide holds a coin minted in 1888.'], ['workshop in 1888', 'An old man strikes the metal.']), [H, '1888']],
  'ano seguido de gente, e o "naquele tempo"': [P(['village', 'In 1518, people danced.'], ['alley', 'In 1942 people hid.'], ['modern city', 'Now it is quiet.'], ['alley at night', 'Back then, nobody slept.'], ['actual ship deck', 'The ship sank in 1912.']), ['1518', '1942', H, '1942', '1912']],
  'actual em inglês não é hoje': [P(['ship', 'In 1912, a ship sank.'], ['actual ship deck', 'The deck was silent.'], ['museum today', 'It is a museum.']), ['1912', '1912', H]],
  'antes de Cristo': [P(['roman senate', 'In 44 BC, a leader fell.'], ['ruins today', 'Cats sleep there now.']), ['44 BC', H]],
  ...Object.fromEntries(Object.entries({ de: 'Heute steht sie im Schaufenster.', it: 'Oggi è in una vetrina.', nl: 'Vandaag staat hij in een etalage.', pl: 'Dziś stoi na wystawie.', pl2: 'Dzisiaj stoi na wystawie.', ru: 'Сегодня они стоят в витрине.', he: 'היום הוא עומד בחלון.', tr: 'Bugün bir vitrinde duruyor.' })
    .map(([k, fala]) => ['hoje em ' + k, [P(['crowded street in 1961', 'Tick.'], ['shop window', fala]), ['1961', H]]])),
  'a palavra que só começa por hoje': [P(['crowded street in 1961', 'Tick.'], ['train', 'Bugünkü tren geç kaldı.'], ['train', 'Heutige Züge fahren schneller.']), ['1961', '1961', '1961']],
  'esta noite não é hoje': [P(['clock', 'In 1961, the clock stopped.'], ['room', 'Heute Nacht schläft niemand.']), ['1961', '1961']],
  'o primeiro dia, em hebraico, não é hoje': [P(['clock', 'In 1961, the clock stopped.'], ['room', 'היום הראשון היה ארוך.']), ['1961', '1961']],
  'ano de 2010 em diante é hoje': [P(['desert dig', 'In 1925, a tomb was opened.'], ['laboratory', 'In 2016, scientists tested the blade.']), ['1925', H]],
  'século e ano do mesmo filme': [P(['19th-century barn', 'It started small.'], ['burning street', 'On October 8, 1871, the city burned.'], ['modern skyline', 'It was rebuilt.']), ['1871', '1871', H]],
  'português e russo': [P(['praça antiga', 'Em 1822, a praça estava cheia.'], ['bandeira', '«1917. Империя рушится»'], ['praça', '25 декабря 1991 года.']), ['1822', '1917', '1991']],
  'closed since não é data': [P(['cave paintings', 'In 1940, four boys found the cave.'], ['locked gate', 'Closed since 1963.'], ['road today', 'Cars pass by.']), ['1940', '1940', H]],
}
const LISTA = ['Four strange stories nobody ever solved. One. The singing well. In 1702, a stone well began to hum every single night.', 'Two. The lost bakery. The whole bakery vanished overnight with its ovens. Three. The blue rain. In 1931, blue rain fell over the valley for an hour.', 'Nobody knows where it came from. Four. The silent bell. A heavy bell rang without making any sound at all.']
const IGUAIS = [ // sem data, ou uma só: nada muda
  P(['a cat on a sofa', 'My cat runs this house.'], ['kitchen', 'Every morning she wins.']),
  P(['modern office', 'Now you can save time.'], ['phone', 'Today is the day.']),
  P(['phone 1080x1920', 'It costs 1500 dollars and has 1200 pixels.']),
]
// o ano no meio da frase, com o marcador de cada língua; e o que tem número e não é a data da cena (preço, distância, gente, "desde", moeda, prédio)
const ANO_LIDO = [['Im Jahr 1961 stand die Uhr still.','1961'],['Die Uhr blieb im Jahre 1961 stehen.','1961'],['Im Januar 1961 fiel Schnee.','1961'],['Im Sommer 1961 kam er zurück.','1961'],['Anna traf ihn im Winter des Jahres 1923.','1923'],['In den 1960er Jahren tanzten alle.','1960s'],
['Nel 1961 si fermò.','1961'],["L'orologio si fermò nel 1961.",'1961'],["Nell'anno 1492 partirono.",'1492'],["Nell'estate del 1943 tacque.",'1943'],['Nel gennaio 1961 nevicò.','1961'],['Nel gennaio del 1961 nevicò.','1961'],
['W 1961 roku zegar stanął.','1961'],['Zegar stanął w 1961 roku.','1961'],['W roku 1939 wszystko ucichło.','1939'],['Latem 1961 roku wrócił.','1961'],['W styczniu 1961 spadł śnieg.','1961'],
['В 1961 году часы встали.','1961'],['Часы встали в 1961 году.','1961'],['В 1812 г. город сгорел.','1812'],['Летом 1961 года он вернулся.','1961'],['В январе 1961 года выпал снег.','1961'],['В 1960-х все танцевали.','1960s'],
['בשנת 1961 השעון נעצר.','1961'],['ב-1961 השעון נעצר.','1961'],['השעון נעצר ב־1961.','1961'],['בקיץ 1961 הוא חזר.','1961'],['בינואר 1961 ירד שלג.','1961'],
['En el año 1961 se detuvo.','1961'],['No ano de 1961 parou.','1961'],["En l'an 1500, la ville dormait.",'1500'],['Pendant l’été 1961, elle partit.','1961'],['In het jaar 1961 stopte de klok.','1961'],['Saat 1961 yılında durdu.','1961'],['O relógio parou em 1961.','1961'],['Berlin, im November 1989: die Mauer fällt.','1989'],['Nel lontano 1890 un pescatore sparì.','1890'],['Зимой 1941 года город замер.','1941'],['Город замер в 1941.','1941'],['בחורף 1948 העיר שתקה.','1948'],['En invierno de 1936, nadie hablaba.','1936'],["À l'automne 1888, Paris attend.",'1888'],['W latach 1980 wszyscy tańczyli.','1980s'],['Negli anni 1950 il bar era pieno.','1950s']]
const ANO_QUE_NAO_E = ['Es kostet 1500 Euro im Monat.','Im Dorf leben 1200 Menschen.','Um 1500 Meter höher liegt Schnee.','Die Uhr ist seit dem Jahr 1961 kaputt.','Die Tür ist seit 1961 zu.','Ein Auto aus dem Jahr 1961 steht im Hof.','Costa 1500 euro.','È chiuso dal 1961.','Una moneta del 1888 brilla.','Nel 1500 metri vince lei.','Zamknięte od 1961 roku.','Moneta z 1888 roku lśni.','To kosztuje 1500 złotych.','Закрыто с 1961 года.','Монета 1888 года блестит.','В 1500 километрах отсюда море.','Он стоит 1500 рублей.','סגור מאז 1961.','מטבע משנת 1888 נוצץ.','הוא נמכר ב-1500 שקלים.','ב-1500 מטר הוא ניצח.','Ze fabriek is dicht sinds 1961.','1961’den beri kapalı.','Il compte 1500 pas.','Im 1500. Raum brennt Licht.','Nel 2300 le città volano.','Im Jahr 2300 fliegen Autos.','Im Jahr 1888 erbaut, steht das Haus leer.','Il ponte, costruito nel 1888, è chiuso.','Дом, построенный в 1888 году, пуст.','הבית שנבנה בשנת 1888 ריק.','Dom zbudowany w 1888 roku stoi pusty.','W 1500 osób weszli na plac.','Nel 1200 persone vivevano qui.','In den 1200 Zimmern brennt Licht.','В 1200 домах нет света.','ב-1200 בתים אין אור.','Im Winter 1200 Kilometer zu Fuß.']
const F = { look: 'photoreal' }
function prova(troca) {
  const L = carrega(troca), M = L(MOD), E = L(EL), G = L(PL), N = L(MON), O = L(OMNI)
  for (const [t, ano] of ANO_LIDO) assert.equal(M.dataDaCena2512('', t), ano, t)
  for (const t of ANO_QUE_NAO_E) assert.equal(M.dataDaCena2512('', t), '', t)
  for (const x of ['im '.repeat(3000), '1961 '.repeat(1500), 'в 1961 '.repeat(900), 'a'.repeat(9000), 'ב-'.repeat(3000)]) { const t0 = performance.now(); M.dataDaCena2512('', x); assert.ok(performance.now() - t0 < 300, 'lento: ' + x.slice(0, 8)) }
  for (const [nome, [partes, datas]] of Object.entries(PEDIDOS)) {
    const falas = partes.map((p) => p.voiceover), e = M.epocasDoFilme2512({ partes, falas, grupos: G.secoesDasCenas(partes, falas) })
    assert.deepEqual([...e.partes], datas, nome); assert.deepEqual([...e.cenas], datas, nome); assert.deepEqual([...e.frases].map((c) => c[0].data), datas, nome); assert.equal(e.variasDatas, new Set(datas).size > 1, nome)
    // a trava e a linha de época de cada cena falam só do ano dela
    const prompts = partes.map((p) => `Photoreal film. A man stands in the ${p.pexelsQuery.replace(/\d+\w*/g, '')}.`)
    const epocaDaCena = e.cenas.map((d) => (M.contextoDaData2512(d) ? E.epocaDaHistoria(M.contextoDaData2512(d)) : null))
    const saida = E.aplicarElencoEEpoca({ prompts, falas, contextoOriginal: falas.join(' '), contextoFiltro: null, modo: 'documentary_faceless', tagFaceless: false, epocaDaCena }).prompts
    datas.forEach((d, i) => {
      const sufixo = trava(M.contextoDaData2512(d)), linha = /Period setting: (\d{4})/.exec(saida[i])?.[1] ?? ''
      if (d === H) { assert.equal(sufixo, '', nome); assert.equal(linha, '', nome + ': ' + saida[i]) }
      else if (/^\d{4}$/.test(d)) { if (Number(d) < 1940) assert.ok(sufixo.includes(`the year ${d}:`), nome); if (Number(d) >= 1800) assert.equal(linha, d, nome) }
      else if (d === '44 BC') assert.ok(sufixo.includes('the year 44 BC:'))
      else assert.equal(linha, d.slice(0, 4), nome) // "1920s" sai como "1920 (1920s)", como sempre saiu
    })
  }
  // lista numerada: a data vale para o item inteiro, e o item sem data não veste a do vizinho
  const l = M.epocasDoFilme2512({ partes: [], falas: LISTA, grupos: null })
  assert.deepEqual([...l.cenas], ['1702', '1931', H])
  assert.deepEqual(l.frases.map((c) => [...c].map((f) => f.data)), [[H, '1702', '1702', '1702'], [H, H, H, '1931', '1931', '1931'], ['1931', H, H, H]])
  // no Omni cada frase vira um plano: o plano leva a data da frase, não a da cena
  const cenas = LISTA.map((voiceover, i) => ({ voiceover, prompt: 'Period setting: 1702. Photoreal film. An old village square at dusk.', seconds: 10, epocaDasFrases: l.frases[i] }))
  const blocos = (c) => O.montarBlocosOmni0612({ segundosAlvo: 30, aspecto: '9:16', cenas: c, narracaoCompleta: LISTA.join(' '), estiloVisual: 'photorealistic', modo: 'public' })
  const linhas = (b) => b.blocos.flatMap((x) => String(x.input?.prompt ?? x.prompt).split('\n').filter((t) => /\(shot \d/.test(t)))
  const com = linhas(blocos(cenas)), sem = linhas(blocos(cenas.map(({ epocaDasFrases: _, ...c }) => c)))
  const chuva = com.filter((t) => /blue rain fell/.test(t)), padaria = com.filter((t) => /bakery vanished overnight/.test(t))
  assert.ok(chuva.length && padaria.length, com.join('\n'))
  for (const t of chuva) { assert.match(t, /Period setting: 1931 \(1930s\)\./); assert.doesNotMatch(t, /1702/) }
  for (const t of padaria) assert.doesNotMatch(t, /Period setting/)
  assert.ok(sem.some((t) => /blue rain fell/.test(t) && /Period setting: 1702/.test(t)), 'o defeito de antes não apareceu')
  // o carimbo troca no mesmo lugar, e o texto certo não muda uma letra
  const c = 'Photoreal film. Light: soft dusk. Period setting: 1907 (1900s). A crowd waits. Mouth closed, no speaking.'
  assert.equal(M.trocarCarimbo2512(c, '1907'), c); assert.equal(M.trocarCarimbo2512(c, ''), c)
  assert.equal(M.trocarCarimbo2512(c, '1942'), c.replace('1907 (1900s)', '1942 (1940s)'))
  assert.equal(M.trocarCarimbo2512(c, H), 'Photoreal film. Light: soft dusk. A crowd waits. Mouth closed, no speaking.')
  const v = 'Photoreal film. A lamp burns, period piece set strictly in the year 1907. Mouth closed, no speaking.'
  assert.equal(M.trocarCarimbo2512(v, '1518'), 'Photoreal film. Period setting: 1518. A lamp burns. Mouth closed, no speaking.')
  assert.equal(M.trocarCarimbo2512('Photoreal film. A cat.', H), 'Photoreal film. A cat.')
  // o marco reconhecível é o de hoje: na cena datada ele é o da data, sem "não tem tela"
  const praca = N.lugarPrincipal('The story of Times Square in New York, a tour of Times Square')
  assert.ok(praca, 'marco de teste não reconhecido')
  assert.match(N.ancoraDoLugar(praca, '1907'), /as it looked in 1907, with the buildings, signs, street lamps and vehicles of that time\.$/); assert.doesNotMatch(N.ancoraDoLugar(praca, '1907'), /recognizable|\bno\b/)
  for (const d of [undefined, null, '', H]) assert.equal(N.ancoraDoLugar(praca, d), N.ancoraDoLugar(praca))
  const semDescritor = { ...praca, descritores: [] }
  assert.match(N.ancorarLugarNoPrompt('A crowd waits.', semDescritor, '1907'), /as it looked in 1907/); assert.match(N.ancorarLugarNoPrompt('A crowd waits.', semDescritor), /recognizable landmark/)
  // sem data, ou com uma só: nada muda
  for (const partes of IGUAIS) { const falas = partes.map((p) => p.voiceover); assert.equal(M.epocasDoFilme2512({ partes, falas, grupos: G.secoesDasCenas(partes, falas) }), null) }
  const uma = P(['harbor', 'In 1850, a ship left.'], ['sea', 'It was never seen again.']); assert.equal(M.epocasDoFilme2512({ partes: uma, falas: uma.map((p) => p.voiceover), grupos: [[0], [1]] }).variasDatas, false)
  assert.equal(M.epocasDoFilme2512({ partes: uma, falas: uma.map((p) => p.voiceover), grupos: [[0], [1]] }, 'off'), null)
  const base = { prompts: ['A man waits.', 'A woman walks.'], falas: ['In 1955, he waited.', 'She came.'], contextoOriginal: 'In 1955, he waited. She came.', contextoFiltro: null, modo: 'documentary_faceless', tagFaceless: false }
  assert.deepEqual([...E.aplicarElencoEEpoca(base).prompts], [...E.aplicarElencoEEpoca({ ...base, epocaDaCena: undefined }).prompts]); assert.match(E.aplicarElencoEEpoca(base).prompts[1], /Period setting: 1955/)
  // no FIM da linha: o texto curto que vai ao motor, depois da moldura, do elenco e do corte de 512
  const estilo = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story')
  const partesF = P(['village dance', 'In 1518, a village could not stop dancing.'], ['plane', 'In 1937, a plane vanished.'], ['tower', 'In 1971, a bell cracked.'], ['modern city', 'Now it rings again.']), falasF = partesF.map((p) => p.voiceover)
  const visF = ['A crowd dances in a village square until night falls and the drums go silent beside the old stone well.', 'A silver plane crosses heavy clouds.', 'A bell cracks in a tower.', 'A city skyline glows at night.']
  const eF = M.epocasDoFilme2512({ partes: partesF, falas: falasF, grupos: [[0], [1], [2], [3]] })
  const planosF = visF.map((v, i) => L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(v, { mode: 'character_story', style: estilo, aspect: '9:16', eraSuffix: trava(M.contextoDaData2512(eF.cenas[i])), opening: i === 0 }))
  const curtos = L('lib/cinematic/filmQuality.ts').prepararQualidadeDoFilme({ prompts: planosF, falas: falasF, contextoOriginal: falasF.join(' '), contextoFiltro: null, modo: 'character_story', tagFaceless: false, style: estilo,
    epocaDaCena: eF.cenas.map((d) => (M.contextoDaData2512(d) ? E.epocaDaHistoria(M.contextoDaData2512(d)) : null)) }).prompts.map((x, i) => L('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(x, estilo, i))
  curtos.forEach((x, i) => { assert.ok(x.length <= 512); assert.ok(x.includes(visF[i].slice(0, 30)), x); assert.deepEqual([...new Set(x.match(/1518|1937|1971/g) ?? [])], [['1518'], ['1937'], ['1971'], []][i], x) })
  // os dois casos do Gemini (25/12), no texto final do Omni em 35 e 60 s: cena que junta duas datas e cruza a fronteira do bloco, com o marco real no plano
  const FILMES = {
    'duas cenas, a 1ª junta 1907 e 1942': ['In 1907, a glowing ball slid down a pole while the whole crowd cheered in the snow. By 1942, wartime blackouts dimmed every bright marquee along the dark avenue.', 'Today, millions of people still look up at the same tower and count down together every winter.'],
    'uma cena com as três datas': ['In 1907, a glowing ball slid down a pole while the whole crowd cheered in the snow. By 1942, wartime blackouts dimmed every bright marquee along the dark avenue. Today, millions of people still look up at the same tower and count down together.'],
    'a 2ª junta 1942 e hoje': ['In 1907, a glowing ball slid down a pole while the whole crowd cheered in the snow.', 'By 1942, wartime blackouts dimmed every bright marquee along the dark avenue. Today, millions of people still look up at the same tower and count down together every winter.'],
  }
  const CARIMBOS = /(?:Period setting: |strictly in the year |as it looked in )(\d{4})/g
  let continuacoes = 0
  for (const segundosAlvo of [35, 60]) for (const [caso, falasM] of Object.entries(FILMES)) {
    const e = M.epocasDoFilme2512({ partes: [], falas: falasM, grupos: null })
    const planosM = falasM.map((_, i) => L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(N.ancorarLugarNoPrompt('A crowd looks up at a tower at night.', { ...praca, descritores: [] }, e.cenas[i]), { mode: 'character_story', style: estilo, aspect: '9:16', eraSuffix: trava(M.contextoDaData2512(e.cenas[i])), opening: i === 0 }))
    const curtosM = L('lib/cinematic/filmQuality.ts').prepararQualidadeDoFilme({ prompts: planosM, falas: falasM, contextoOriginal: falasM.join(' '), contextoFiltro: null, modo: 'character_story', tagFaceless: false, style: estilo,
      epocaDaCena: e.cenas.map((d) => (M.contextoDaData2512(d) ? E.epocaDaHistoria(M.contextoDaData2512(d)) : null)) }).prompts.map((x, i) => L('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(x, estilo, i))
    const b = O.montarBlocosOmni0612({ segundosAlvo, aspecto: '9:16', cenas: falasM.map((voiceover, i) => ({ voiceover, prompt: curtosM[i], seconds: segundosAlvo / falasM.length, epocaDasFrases: e.frases[i] })), narracaoCompleta: falasM.join(' '), estiloVisual: 'photorealistic', modo: 'public' })
    assert.ok(b.blocos.length >= 3, caso)
    let ultima = ''
    for (const linha of linhas(b)) {
      const datas = [...new Set([...linha.matchAll(CARIMBOS)].map((m) => m[1]))], dito = e.frases.flat().filter((q) => linha.includes(q.texto.slice(0, 24))).map((q) => q.data), alvo = `${segundosAlvo} s, ${caso}: ${linha}`
      assert.ok(datas.length <= 1, 'duas datas no mesmo plano · ' + alvo)
      if (/Continuation of the same moment/.test(linha) && !dito.length) { continuacoes++; assert.equal(datas[0] ?? 'hoje', ultima, 'a continuação voltou no tempo · ' + alvo); }
      else if (dito.length) { assert.ok(dito.includes(datas[0] ?? 'hoje'), 'plano com a data de outra frase · ' + alvo) }
      ultima = dito.length ? dito[dito.length - 1] : datas[0] ?? 'hoje' // cena de uma frase só mostra o plano dela, sem o texto da fala
      if (!datas.length) assert.doesNotMatch(linha, /as it looked in/)
    }
  }
  assert.ok(continuacoes >= 3, 'nenhum bloco de continuação foi provado: ' + continuacoes)
  // o marco troca com o carimbo, nos dois sentidos, e o descrito por nós não muda
  for (const lugar of [semDescritor, { ...semDescritor, onde: 'New York' }]) for (const de of ['1907', H]) for (const para of ['1942', H, '1970s', '44 BC']) {
    const x = M.trocarCarimbo2512(`Photoreal film. ${N.ancoraDoLugar(lugar, de)} A crowd waits.${de === H ? '' : ' Period setting: 1907 (1900s).'}`, para); assert.ok(x.includes(N.ancoraDoLugar(lugar, para)), `${de} → ${para}: ${x}`); assert.equal(/1907/.test(x), false)
  }
  const curado = 'Photoreal film. Setting: the old palace (golden gates, long gardens). A crowd waits. Period setting: 1907 (1900s).'; assert.match(M.trocarCarimbo2512(curado, '1942'), /the old palace \(golden gates, long gardens\)/)
}
prova()
const contra = [
  [OMNI, 'ultimaFrase2512 ? trocarCarimbo2512(daVez2512, ultimaFrase2512.data) : daVez2512', 'daVez2512'], // Gemini (a): a continuação com o carimbo da 1ª frase
  [MOD, 'const p = data ? trocarMarco2512(original, data) : original', 'const p = original'], // Gemini (b): o marco fica em 1907
  [MOD, "ModoEpocaPorCena2512 = 'public'", "ModoEpocaPorCena2512 = 'off'"],
  [MOD, 'if (daMarca) return daMarca', 'if (daMarca) void 0'],
  [MOD, "if (HOJE_NA_MARCA.test(String(marca ?? ''))) return HOJE_2512", ''],
  [MOD, "|| (ANO_ABRE_A_FRASE.exec(t)?.[1] ?? '')", ''],
  [MOD, ".replace(DESDE, ' ')", ''],
  [MOD, '.replace(ANO_E_GENTE, (_m, a, b) => `${a ?? b} , `)', ''],
  [MOD, 'else if (NAQUELE_TEMPO.test(f.texto)) atual = ultima; ', ''],
  [MOD, 'const t = anoDaLingua(', 'const t = String('],
  [MOD, '(FEITO_NO_ANO.test(f) ? f : ', '(false ? f : '],
  [MOD, '${r}${MEDIDA}`', '${r}`'],
  [MOD, ".replace(DECADA_EM_OUTRAS, (_m, a, b, c, d) => `in the ${a ?? b ?? c ?? d}s `)", ''],
  [MOD, '|heutzutage|${HOJE_EM_OUTRAS})', '|heutzutage)'], // CEO: "Heute" herdava 1961
  [MOD, '(?!\\\\s+(?:nacht|abend|morgen|früh|vor)(?!\\\\p{L}))', ''],
  [MOD, '|hoy|actualmente|', '|hoy|actual|actualmente|'],
  [MOD, 'filter((f) => f.item).length >= 2', 'filter((f) => f.item).length >= 99'],
  [MOD, 'for (const f of frases) f.data = fina(f.data)', ''],
  [MOD, '/^20[1-9]\\d/.test(d) ? HOJE_2512 : d', 'd'],
  [EL, 'if (args.epocaDaCena) args.epocaDaCena', 'if (false) args.epocaDaCena!'],
  [MON, "if (naData) return `Setting: ${naData}.`", ''],
  [OMNI, 'cena.epocaDasFrases?.length ? trocarCarimbo2512(', 'false ? trocarCarimbo2512('],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
// a rota: a trava por cena, a linha por cena, o marco por cena, a parte e a frase — e nada disso quando o filme tem uma data só
const tem = (t, n = 1) => assert.equal(rota.split(t).length - 1, n, 'rota: ' + t.slice(0, 90))
tem('epocas2512?.variasDatas ? eraLockSuffix(contextoDaData2512(epocas2512.cenas[i] ?? \'\')) : eraSuffix')
tem("eraSuffix: typeof eraDaCena2512 === 'function' ? eraDaCena2512(sceneIndex) : eraSuffix", 2)
tem("lugarDoPedido, typeof epocas2512 !== 'undefined' ? epocas2512?.cenas[i] : null)"); tem('ancoraDoLugar(lugarDoPedido, epocas2512.cenas[n - 1])')
tem('epocas2512?.variasDatas ? { epocaDaCena:'); tem('epocas2512?.variasDatas ? { epocaDasFrases: epocas2512.frases[i] } : {}', 3)
tem('trocarCarimbo2512(inteiro, epocas2512.partes[grupo[k]]'); tem("trocarCarimbo2512(p, epocas2512.partes[indices[i]] ?? '')")
console.log(`ok: época por cena (${Object.keys(PEDIDOS).length} pedidos inventados + 1 lista, ${contra.length}/${contra.length} contraprovas reprovadas)`)
