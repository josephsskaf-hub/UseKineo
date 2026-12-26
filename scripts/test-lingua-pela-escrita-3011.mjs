// KINEO-LINGUA-PELA-ESCRITA-3011 [CEO semana 3, 30/11] — guardião. O filme 01 (turco) saiu com language 'en': o ano falado em inglês e a legenda
// acusada na língua errada. Aqui:
//  L1 · o roteiro do filme 01 (com os marcadores em inglês): 'tr' com o interruptor; sem ele, o resolveNarrationLanguage de sempre ('en'), byte a byte.
//  L2 · polonês, romeno, tcheco, vietnamita e dinamarquês pelas letras próprias; russo e urdu pela escrita (a fórmula da prévia).
//  L3 · o que já funcionava não muda: escolha explícita (es) vence; português e alemão pelo detector de palavras; inglês com "café"/"naïve" fica 'en';
//       texto curto ou com 1-2 letras soltas ("Kraków trip", "Erdoğan") fica 'en'.
//  L4 · a rota usa linguaDaNarracao com o interruptor + conta exata + pedido explícito (dry_run ou direcao_3011).
// Mutantes: os marcadores não saem; o limiar cai para 1; o interruptor ignorado; a rota sem o pedido explícito.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

// KINEO-VIRAR-PACOTE2-3011 [dono 30/11 "Videos ficaram perfeitos"] — a porta da rota avaliada nos casos: 'all' = cliente entra, casa só com o pedido;
// 'internal' = só a casa com o pedido; 'off' = ninguém. A expressão sai da própria linha da rota e roda com contas e pedidos de mentira.
function portaDaRota(rota, re) {
  const m = re.exec(rota)
  if (!m) return null
  const expr = m[1].replace(/ as \{[^}]*\}/g, '')
  return (casa, pedido) => new Function('isDryRunAccount', 'user', 'direcaoPedida3011', 'body', `return (${expr})`)(() => casa, { email: 'x' }, pedido, { direcao_3011: pedido, dry_run: false })
}
const CASOS_DA_PORTA = [['all', false, false, true], ['all', false, true, true], ['all', true, false, false], ['all', true, true, true], ['internal', false, false, false], ['internal', false, true, false], ['internal', true, false, false], ['internal', true, true, true], ['off', false, true, false], ['off', true, true, false]]

const MOD = 'lib/linguaPelaEscrita3011.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
// KINEO-LINGUA-DA-IDEIA-2612 — esta camada é provada sozinha: o leitor novo (que vem antes dela) tem guardião próprio, scripts/test-lingua-da-ideia-2612.mjs
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (rel === 'lib/linguaDoTexto2612.ts' ? text.replace("ModoLinguaDaIdeia2612 = 'public'", "ModoLinguaDaIdeia2612 = 'off'") : troca && rel === MOD ? troca(text) : text) })
const FILME01 = "[HOOK: Pexels: compass spinning] Pusulan sana yalan söylüyor — kuzey başka yeri gösteriyor. [MICRO REWARD 1: Pexels: old book on table] 1965'te Amerika'da Chan Thomas'ın kitabı yayımlandı. [MICRO REWARD 2: Pexels: cia archive room] Yıllar sonra bu kitap CIA arşivinde bulundu. [PAYOFF: Pexels: northern lights sky] Ve şimdi... manyetik kutuplar gerçekten hareket ediyor. Kuzey kutbu Sibirya'ya kayıyor."
const CASOS = [
  ['pl', 'Wczoraj w Krakowie spadł śnieg. Ludzie wyszli na ulicę, żeby zobaczyć białe dachy i zamknięte szkoły.'],
  ['ro', 'Într-o noapte, un pescar a găsit o sticlă pe țărm. Înăuntru era o scrisoare veche de o sută de ani.'],
  ['cs', 'Před sto lety zmizel celý vlak. Nikdo neví, kam se poděl, ale svědci říkají, že slyšeli hvízdání.'],
  ['vi', 'Một người đàn ông tìm thấy chiếc hộp cũ dưới sàn nhà. Bên trong là những lá thư chưa từng được gửi.'],
  ['da', 'Den gamle kæmpe gik over søen om natten. Hun så et lys bag døren og hørte nøglerne falde på gulvet foran ham.'],
  ['ru', 'Сто лет назад в этой деревне исчез целый поезд. Никто не знает, куда он пропал.'],
  ['ur', 'پاکستان کی تاریخ میں یہ سب سے بڑا راز ہے جو آج تک کوئی نہیں جانتا۔'],
]
function checagens({ L, T }, rota) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  // L1
  ok(L.linguaDaNarracao('en', FILME01, true).language === 'tr', `L1 filme 01: ${JSON.stringify(L.linguaDaNarracao('en', FILME01, true))}`)
  ok(JSON.stringify(L.linguaDaNarracao('en', FILME01, false)) === JSON.stringify(T.resolveNarrationLanguage('en', FILME01)), 'L1 sem o interruptor não é o de sempre')
  ok(L.linguaDaNarracao(undefined, FILME01, true).language === 'tr', 'L1 sem língua pedida')
  // L2
  for (const [l, t] of CASOS) ok(L.linguaDaNarracao('en', t, true).language === l, `L2 ${l}: ${L.linguaDaNarracao('en', t, true).language}`)
  // L3
  ok(L.linguaDaNarracao('es', FILME01, true).language === 'es', 'L3 a escolha explícita (es) não venceu')
  ok(L.linguaDaNarracao('en', 'Hoje eu acordei e descobri que o meu cachorro sabe abrir a geladeira sozinho de madrugada.', true).language === 'pt', 'L3 português')
  ok(L.linguaDaNarracao('en', 'Gestern hat der Hund die Tür geöffnet und ist mit dem Nachbarn über die Straße gelaufen.', true).language === 'de', 'L3 alemão')
  ok(L.linguaDaNarracao('en', 'The naïve tourist ordered a café au lait and a crème brûlée in the middle of the desert.', true).language === 'en', 'L3 inglês com acento')
  ok(L.linguaDaNarracao('en', 'Our Kraków trip: the best pierogi in town, according to locals.', true).language === 'en', 'L3 uma letra solta (Kraków) virou outra língua')
  ok(L.linguaDaNarracao('en', 'President Erdoğan met the delegation in the capital yesterday afternoon to discuss trade.', true).language === 'en', 'L3 um nome turco (Erdoğan) virou turco')
  { const pt = '[HOOK: Pexels: old man walking on the beach at sunset with his dog and the waves] Meu avô caminhava todo dia na praia com o cachorro. [PAYOFF: Pexels: footprints in the sand and the waves washing them away at night] Um dia ele não voltou mais para casa e o cachorro ficou esperando.'
    ok(T.resolveNarrationLanguage('en', pt).language === 'en' && L.linguaDaNarracao('en', pt, true).language === 'pt', `L3 os marcadores em inglês puxavam o português para en: hoje ${T.resolveNarrationLanguage('en', pt).language}, novo ${L.linguaDaNarracao('en', pt, true).language}`) }
  // L5 · [revisor 30/11] inglês com NOME estrangeiro fica inglês (o nome repetido é uma palavra só; o inglês claro manda)
  for (const t of [
    'President Erdoğan spoke in Ankara today. Erdoğan said the deal is close, and Erdoğan will travel to Brussels next week to sign it.',
    'The opposition leader Kılıçdaroğlu lost the election by a narrow margin, and his party is now asking for a recount in the capital.',
    'In 1954 the French army was surrounded at Điện Biên Phủ, and the battle changed the history of Southeast Asia for decades to come.',
    'The ferry from Gdańsk was late again, so we took the night train to Łódź and arrived just before the museum opened in the morning.',
    'Søren grew up on the tiny island of Ærø, where everyone knows the ferry schedule better than their own birthday and the school bell.',
    'Ceaușescu ruled for decades. Ceaușescu built a giant palace in the capital, and in the end Ceaușescu fled by helicopter from the roof.',
    'We visited Gdańsk, Łódź and Toruń, then Wrocław on the same trip, and the food in every city was amazing for the price we paid.', // 4 palavras distintas com letra polonesa: só o inglês claro segura
    'Erdoğan, Erdoğan, Erdoğan: Ankara 2024.', // texto que o detector não decide: só as palavras distintas seguram
  ]) ok(L.linguaDaNarracao('en', t, true).language === 'en', `L5 inglês com nome estrangeiro virou ${L.linguaDaNarracao('en', t, true).language}: ${t.slice(0, 40)}`)
  // L4
  { const porta = portaDaRota(rota, /const linguaPelaEscrita3011 = linguaPelaEscritaLigada\(LINGUA_PELA_ESCRITA_3011, isDryRunAccount\(user\.email\)\) && (\(!isDryRunAccount\(user\.email\) \|\| body\.dry_run === true \|\| \(body as \{ direcao_3011\?: unknown \}\)\.direcao_3011 === true\)) \/\//u)
    ok(!!porta, 'L4 a porta da rota mudou de forma')
    if (porta) for (const [modo, casa, pedido, esperado] of CASOS_DA_PORTA) ok((L.linguaPelaEscritaLigada(modo, casa) && porta(casa, pedido)) === esperado, `L4 porta: modo ${modo}, casa ${casa}, pedido ${pedido} → esperado ${esperado}`) }
  ok(/const narrationLanguage = linguaDaNarracao\(body\.language, prompt, linguaPelaEscrita3011\)/u.test(rota), 'L4 a rota não usa linguaDaNarracao')
  ok(L.LINGUA_PELA_ESCRITA_3011 === 'all' && L.linguaPelaEscritaLigada('internal', true) && !L.linguaPelaEscritaLigada('internal', false) && !L.linguaPelaEscritaLigada('off', true), 'L4 interruptor')
  return f
}
const rota = fs.readFileSync(ROTA, 'utf8')
const um = (troca) => { const ld = carrega(troca); return { L: ld('@/' + MOD), T: ld('@/lib/textLanguage.ts') } }
const base = checagens(um(null), rota)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · L1-L4 passam na ponta')
const MUT = [
  ['os marcadores não saem', (s) => s.replace(".replace(/\\[[^\\]]*\\]/gu, ' ')\n", "\n")],
  ['o limiar cai para 1', (s) => s.replace('a.n >= 3 && a.n >= 2 * (b?.n ?? 0)', 'a.n >= 1')],
  ['as letras depois do detector de palavras', (s) => s.replace('  if (pelasLetras) return {', '  if (pelasLetras && !hoje.switched) return {')],
  ['o interruptor ignorado', (s) => s.replace('if (!porEscrita) return hoje', 'if (false) return hoje')],
  ['sem o inglês claro mandando', (s) => s.replace("if (detectNarrationLanguage(t).language === 'en') return null", '')],
  ['letras contadas sem palavras distintas', (s) => s.replace("const palavras = [...new Set((t.match(/[\\p{L}'’-]+/gu) ?? []).map((w) => w.toLowerCase()))]", "const palavras = (t.match(/[\\p{L}'’-]+/gu) ?? []).map((w) => w.toLowerCase())")],
  ['sem a escrita não latina', (s) => s.replace("if (dominantScript(fala)) {", 'if (false) {')],
]
let vivos = 0
for (const [nome, troca] of MUT) {
  const src = fs.readFileSync(MOD, 'utf8').replace(/\r\n/g, '\n')
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(um((t) => troca(t.replace(/\r\n/g, '\n'))), rota).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
{ const m = rota.replace('(!isDryRunAccount(user.email) || body.dry_run === true || (body as { direcao_3011?: unknown }).direcao_3011 === true) // KINEO-LINGUA-PELA-ESCRITA-3011', '(true) // KINEO-LINGUA-PELA-ESCRITA-3011')
  if (m === rota || !checagens(um(null), m).length) { console.error('MUTANTE VIVO: rota sem o pedido explícito'); vivos++ } else console.log('morto · rota sem o pedido explícito') }
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUT.length + 1} mutantes mortos`)
process.exit(0)
