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
// "hoje" dito por alguém entre aspas, com verbo no passado, ou nome de programa e de jornal: a cena continua na época
const CONTINUA_NA_EPOCA = [['1942',['soldiers in trench','He shouted: "Hold the line. Today we fight for Rome!"']],['1942',['soldiers','He shouted: “Hold the line. Today we fight!”']],['1942',['soldiers','Er rief: „Bleibt stehen. Heutzutage zählt nur Mut!“']],['1942',['soldiers','Il cria : «Tenez bon. Aujourd’hui nous gagnons !»']],['1942',['soldiers','Ele gritou: "Fiquem. Hoje a gente vence!"']],['1942',['soldiers',"He shouted: 'Hold the line. Today we fight!'"]],['1942',['soldiers','Él gritó: «Aguanten. Hoy ganamos.» Nadie se movió.']],
['1952',['vintage TV showing Today Show','The set hums.']],['1952',['studio camera','The anchor smiled. Today Show went live from New York.']],['1961',['newsstand selling Heute newspaper','He paid.']],['1961',['dark street, heute Nacht','Nobody slept.']],['1961',['street','Today was the last day before the wall.']],['1961',['rua','Hoje era dia de festa.']],['1961',['calle','Hoy fue el último día.']],['1961',['stand','He bought a paper. Today printed the photo on page one.']],['1990',['stack of USA Today','He read it.']],['1942',['soldiers','"Hold the line. Today we fight," he said.']],['1942',['soldiers','Today the bread was gone.']],['1942',['radio','The radio said "stay calm. Today']],['1942',['wall sign reading "open today"','Nobody came.']],['1912',['ship deck','The captain wrote: "Storm coming. Today we turn back." Then he slept.']],['1935',['kitchen','“Eat,” she said. “Today is your birthday.”']],['1916',['trench','"Hold on! Today we go home," he whispered. "Today."']]]
const E_DE_HOJE = [['1907',['city street','Today newspaper vendors accept mobile payments.']],['1907',['ticket booth','Today, you would buy the ticket on your phone.']],['1907',['ticket booth','Today you could cross it in an hour.']],['1907',['street','Today magazine covers are made on a phone.']],['1907',['tower','Today, millions still look up.']],['1907',['tower','He said "never." Today, the tower stands.']],['1907',['tower today','It stands.']],['1907',['tower','"Today, the tower still stands."']],['1907',['tower','Narrator: "Today, the tower still stands."']],['1907',['tower','Today, what was a prison is a hotel.']],['1907',['torre','Hoje, crianças brincam ali.']],['1907',['tower',"The baker's oven is cold. Today it's a museum."]],['1907',['tower','Today shows what they left us.']],['1907',['torre','Hoy, el puente sigue en pie.']],['1907',['modern city','It stands.']],['1907',['tour','Aujourd’hui, on y danse.']],['1907',['tower','A 6" pipe survived. Today it is on display.']],['1907',['tower',"In the '20s it closed. Today it's open."]],['1890',['bridge','"Never," they said. Today, ten thousand cars cross it.']],['1890',['bridge','Its builder called it "the beast". Today it still stands.']],['1890',['bridge',"The workers' tools were lost. Today, divers' lamps find them."]],['1890',['bridge today','“The beast” survived.']]]
// GPT, 25/12: fala citada ou gritada depois de dois-pontos, com aspas simples e a pontuação dentro ou fora; e o apóstrofo que não é aspa
const FALA_CITADA = ["Ele disse: 'Em frente. Hoje vencemos!'","Ele disse: ‘Em frente. Hoje vencemos!’","Ele gritou 'Em frente. Hoje vencemos!' e correu.","He shouted: 'Hold fast. Today we sail', then left.","He shouted: ‘Hold fast. Today we sail’, then left.","He shouted: 'Hold fast. Today we sail!' Then he left.","He shouted: “Hold fast. Today we sail”, then left.","He shouted: \"Hold fast. Today we sail\", then left.","He shouted: 'Don't move. Today we sail', and ran.","He shouted: ‘Don’t move. Today we sail’, and ran.","'Hold fast. Today we sail', he shouted.","He whispered, 'Stay. Today is ours' and closed the door.","He shouted: Hold fast! Today we sail!","The captain yelled: Today we sail!","She wrote: Today the bread ran out.","The sign read: Today only.","He said: «Tenez bon. Aujourd’hui on part», puis il partit.","Ele gritou: 'Fiquem. Hoje a gente vence', e saiu.","Él gritó: “Aguanten. Hoy ganamos”, y corrió.","He shouted: 'Hold the soldiers' line. Today we sail', then left.","He shouted: “Hold fast. ‘Today’ is a big word. Today we sail”, then left.","Two men argued: 'Go home. Today we rest.' 'No. Today we march.'","HE SHOUTED: \"HOLD FAST. TODAY WE SAIL\", THEN LEFT.","He shouted: 'Hold fast. Today we sail","'Wait. Today is my birthday', she said, smiling.","She told him, 'It's over. Today I leave.' He froze.","‘Run. Today they come for us’ — that was all she wrote.","The boy asked: 'Why? Today is Sunday?'","He roared: Forward! Today we win! Never stop!","The general said: “Men. Today we make history”.","'It's the King's order. Today the gates close', the guard replied.","He read the note: 'Leave. Today. Now.'","She cried, ‘No! Today’s the day they take him’, and fell.","Sie rief: „Komm. Heutzutage zählt jede Stunde“, und lief.","Il cria: 'Partez. Aujourd'hui tout brûle', et il disparut.","'We're lost. Today nobody comes'"]
const APOSTROFO_E_FALA_FECHADA = ["They beat 'em. Today the workers' tools hang in a museum.","He told 'em to wait. Today the ship is a museum.","He says 'em boys left. Today the ship is a museum.","Ele disse: 'Em frente.' Hoje o navio é um museu.","He shouted: \"Hold fast.\" Today the ship is a museum.","He shouted: 'Hold fast.' Today the ship is a museum.","He shouted: ‘Hold fast’. Today the ship is a museum.","The sailors' ship sank. Today it's a museum.","It's gone. Today, there's a park.","The '40s ended. Today, it's a hotel.","They called it 'the beast'. Today, it still stands.","The workers' tools and the captain's hat were lost. Today, divers' lamps find them.","He never said 'goodbye'. Today, his ship is a museum.","Rock 'n' roll was born here. Today, it's a parking lot.","Its nickname: \"the beast\". Today, it still stands.","The rule was simple: never sleep. Today, the tower is a hotel.","One thing survived: the bell. Today, it rings again.","Today, one sign remains: 'No entry'.","The dogs' house burned. Today the owners' children live there.","Here's the truth: nobody knew. Today, we do.","The '60s passed. Today, it's quiet.","He rang the bell 'til dawn. Today the workers' tools hang there.","'Twas a cold night. Today, the inn is a bank.","They named it 'Hope'. Today, 'Hope' is a museum.","The brothers' feud ended. Today, the brothers' sons share it.","He shouted: never! Today, the tower is a hotel.","Its motto: 'No fear'. Today, it hangs in a museum.","Dogs' names cover the wall. Today, it's a landmark.","She said 'never'. Today her statue stands there.","Cats 'n' dogs lived here. Today, tourists do.","'The Beast' sank in a storm. Today, divers visit it.","He asked: 'Why?' Nobody answered. Today, we know."]
const F = { look: 'photoreal' }
function prova(troca) {
  const L = carrega(troca), M = L(MOD), E = L(EL), G = L(PL), N = L(MON), O = L(OMNI)
  for (const [casos, quer] of [[CONTINUA_NA_EPOCA, false], [E_DE_HOJE, true], [FALA_CITADA.map((x) => ['1942', ['soldiers', x]]), false], [APOSTROFO_E_FALA_FECHADA.map((x) => ['1942', ['soldiers', x]]), true]]) for (const [ano, b] of casos) {
    const partes = P([`crowded street in ${ano}`, 'The day begins.'], b), e = M.epocasDoFilme2512({ partes, falas: partes.map((p) => p.voiceover), grupos: [[0], [1]] })
    assert.equal(e.frases[1].some((f) => f.data === H), quer, b.join(' | ')); assert.equal(e.frases[1].map((f) => f.texto).join(' '), b[1])
  }
  assert.equal(M.dataDaCena2512('', 'He shouted: "Hold the line. Today we fight!"'), '')
  // a mesma conta com metade do prazo, em textos quatro vezes maiores: aspa aberta e nunca fechada
  for (const x of ['“a '.repeat(4000), '«a '.repeat(4000), '„a '.repeat(4000), '»a '.repeat(4000)]) { const t0 = performance.now(); assert.equal(M.semAspas2512(x).length, x.length); assert.ok(performance.now() - t0 < 400, 'lento: ' + x.slice(0, 6)) }
  assert.equal(M.dataDaCena2512('', 'He said “hold the “line” today” and left.'), '', 'aspas dentro de aspas')
  // a carta lida em voz alta pode ter mais de mil letras: o "Today" dela continua sendo da carta
  for (const n of [1199, 1200, 1201, 3000]) for (const [a, z] of ['“”', '„“', '«»', '»«', '""']) assert.equal(M.dataDaCena2512('', `He said ${a}${'x'.repeat(n)}. Today we fight!${z} and left.`), '', a + n)
  const V = createOfflineLoader({ source: (rel, x) => { const y = x.replace(/\r\n/g, '\n'); return rel !== 'lib/cinematic/epocaPorCena2512.ts' ? y : y.replace(/return apagaAberta\(apagaPares2512\((semAspaSimples\(t, apaga\)\.replace\(GRITO_SEM_ASPA, .*\)), apaga\), apaga\)\n/, (_m, g) => 'return ' + g + '.replace(/“[^”"\\n]*["”]|„[^“”"\\n]*[“”"]|«[^»\\n]*»|»[^«»\\n]*«|(?<![\\p{L}\\p{N}])"(?=\\S)[^"\\n]*"/gu, apaga).replace(/(?:[“„«]|(?<![\\p{L}\\p{N}])"(?=\\S))[^”»"\\n]*$/u, apaga)\n') } })('lib/cinematic/epocaPorCena2512.ts'); assert.notEqual(String(V.semAspas2512), String(M.semAspas2512), 'a versão de antes foi montada')
  // a busca de uma passada só apaga exatamente o que a expressão de antes apagava: 6.000 textos sorteados com as mesmas aspas, letras, números, espaços e linhas
  { const ANTES = /“[^”"\n]*["”]|„[^“”"\n]*[“”"]|«[^»\n]*»|»[^«»\n]*«|(?<![\p{L}\p{N}])"(?=\S)[^"\n]*"/gu, apaga = (s) => s.replace(/[^\s]/gu, '·'), P2 = ['“', '”', '„', '«', '»', '"', '"', 'a', 'é', '7', ' ', ' ', '\n', '.', '🎬', 'hoje ']; let s = 20261225; const sorteia = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return s % n }
    for (let k = 0; k < 6000; k++) { const x = Array.from({ length: 1 + sorteia(24) }, () => P2[sorteia(P2.length)]).join(''); assert.equal(M.apagaPares2512(x, apaga), x.replace(ANTES, apaga), JSON.stringify(x)); assert.equal(M.semAspas2512(x), V.semAspas2512(x), 'inteira: ' + JSON.stringify(x)) } }
  for (const x of ['"'.repeat(4000), '“a '.repeat(2000), "'a. ".repeat(2000), 'today '.repeat(1500), '« '.repeat(3000)]) { assert.equal(M.semAspas2512(x).length, x.length); const t0 = performance.now(); M.dataDaCena2512(x, x); assert.ok(performance.now() - t0 < 400, 'lento: ' + x.slice(0, 6)) }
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
  [MOD, "if (marcaDeHoje(String(marca ?? ''))) return HOJE_2512", ''],
  [MOD, 'falaSemAspas = semAspas2512(fala)', 'falaSemAspas = fala'],
  [MOD, 'dataDaCena2512(\'\', texto, limpo.slice(i, cursor))', 'dataDaCena2512(\'\', texto)'], // Gemini: a 2ª frase dentro das aspas
  [MOD, 'semAspaSimples(t, apaga)', 't'],
  [MOD, '.replace(GRITO_SEM_ASPA, (_m, a: string, b: string) => a + apaga(b))', ''],
  [MOD, 'fechos.find((i) => !posse(i)) ?? ', ''],
  [MOD, 'fechos.find((i) => !posse(i))', 'fechos[0]'],
  [MOD, '(?!(?:til|tis|twas|twere|cause|bout|round|neath|n)(?![\\p{L}]))', ''],
  [MOD, '!HOJE_NO_PASSADO.test(depois) && ', ''],
  [MOD, ' && !NOME_HOJE_DEPOIS.test(depois) })', ' })'],
  [MOD, ' && !NOME_HOJE_ANTES.test(texto.slice(0, m.index))', ''],
  [MOD, '...semAspas2512(texto).matchAll(HOJE_NA_MARCA)', '...texto.matchAll(HOJE_NA_MARCA)'],
  [MOD, "|| (ANO_ABRE_A_FRASE.exec(t)?.[1] ?? '')", ''],
  [MOD, ".replace(DESDE, ' ')", ''],
  [MOD, '.replace(ANO_E_GENTE, (_m, a, b) => `${a ?? b} , `)', ''],
  [MOD, 'else if (NAQUELE_TEMPO.test(f.texto)) atual = ultima; ', ''],
  [MOD, '|hoy|actualmente|', '|hoy|actual|actualmente|'],
  [MOD, 'if (em && !apresentada) continue', ''], [MOD, 'if (em && !apresentada) continue', 'if (em) continue'], [MOD, 'apresentada && !em ?', 'apresentada ?'],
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
