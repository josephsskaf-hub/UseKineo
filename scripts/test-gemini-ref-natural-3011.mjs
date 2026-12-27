// KINEO-GEMINI-REF-NATURAL-3011 [CEO semana 3, 30/11: Direção do filme, item 4 — guia oficial por motor] — guardião.
// A doc oficial do Omni manda não usar <IMAGE_REF_0> (descontinuada) e dizer em linguagem natural o papel de cada imagem.
//  G1 · Com G2 desligado e sem referência natural, igual a b3be388f7. Com G2 público, só muda a cláusula do cabeçalho.
//  G2 · com a opção: nenhum "<IMAGE_REF_" no texto; o cabeçalho diz "The first reference image shows <quem>"; cada plano diz "the person in the
//       first/second reference image"; imagens, duração, resolução e proporção iguais; os tempos e o resto do plano iguais.
//  G3 · interruptor: 'internal' só a casa; e a rota passa a opção pelo interruptor com isDryRunAccount.
// Mutantes: a opção ignorada no plano, no cabeçalho, interruptor sempre ligado, rota sem a opção.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

// KINEO-VIRAR-FICHA-3011 [dono 30/11 "Pode virar"] — a porta da rota avaliada nos casos: a expressão é tirada da própria linha da rota e rodada com
// os interruptores e as contas de mentira. 'all': cliente entra, casa só com o pedido; 'internal': só a casa com o pedido; 'off': ninguém.
function portaDaRota(rota, re, ligada) {
  const m = re.exec(rota)
  if (!m) return null
  const expr = m[1].replace(/ as \{[^}]*\}/g, '')
  return (modo, casa, pedido) => new Function('ligada', 'MODO', 'isDryRunAccount', 'user', 'direcaoPedida3011', 'body', `return (${expr})`)(ligada, modo, () => casa, { email: 'x' }, pedido, { direcao_3011: pedido, dry_run: false })
}
const CASOS_DA_PORTA = [['all', false, false, true], ['all', false, true, true], ['all', true, false, false], ['all', true, true, true], ['internal', false, false, false], ['internal', false, true, false], ['internal', true, false, false], ['internal', true, true, true], ['off', false, true, false], ['off', true, true, false]]

const MOD = 'lib/cinematic/geminiNaEsteira2511.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', BASE = 'b3be388f7'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (troca && rel === MOD ? troca(text) : text) })('@/' + MOD)
const velho = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (rel === MOD ? lf(execFileSync('git', ['show', `${BASE}:${MOD}`], { encoding: 'utf8', maxBuffer: 64 << 20 })) : text) })('@/' + MOD)
const UM = { duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: ['https://v3b.fal.media/files/b/x/um.jpg'], multi_prompt: [
  { duration: 4, prompt: 'Photoreal film. Identity: the wealthy man, 40-60, short gray hair. A wealthy man waking up in a luxurious bedroom. Keep the face and outfit of @Image1. Mouth closed, no speaking.' },
  { duration: 4, prompt: 'Photoreal film. Aerial view of a striking lineup of Bugatti supercars. Mouth closed, no speaking.' },
  { duration: 7, prompt: 'Photoreal film. @Image1 closes the jet door and walks to the window. Keep the face and outfit of @Image1. Mouth closed, no speaking.' },
] }
const DOIS = { ...UM, image_urls: ['https://v3b.fal.media/files/b/x/um.jpg', 'https://v3b.fal.media/files/b/x/dois.jpg'], multi_prompt: [
  { duration: 8, prompt: 'Photoreal film. Ana hugs Leo at the door. Keep the face and outfit of @Image1. Keep the face and outfit of @Image2. Mouth closed, no speaking.' },
  { duration: 7, prompt: 'Photoreal film. Leo waves goodbye. Keep the face and outfit of @Image2. Mouth closed, no speaking.' },
] }
function checagens(G, rota) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  for (const [nome, inp, quem] of [['um', UM, ['the wealthy man']], ['dois', DOIS, ['Ana', 'Leo']]]) {
    const hoje = velho.geminiDoKling4(inp, quem), sem = G.geminiDoKling4(inp, quem), off = G.geminiDoKling4(inp, quem, { referenciaNatural: false })
    const semG2 = G.geminiDoKling4(inp, quem, { modoG2: 'off' })
    const offSemG2 = G.geminiDoKling4(inp, quem, { referenciaNatural: false, modoG2: 'off' })
    ok(JSON.stringify(semG2) === JSON.stringify(hoje) && JSON.stringify(offSemG2) === JSON.stringify(hoje), `G1 ${nome}: sem G2 a entrada precisa ser a da base byte a byte`)
    const comG2 = { ...hoje, prompt: hoje.prompt.replace('\n', ' No dialogue. No on-screen text, no white text boxes, no subtitles.\n') }
    ok(JSON.stringify(sem) === JSON.stringify(comG2) && JSON.stringify(off) === JSON.stringify(comG2), `G1 ${nome}: fora da cláusula G2, a entrada mudou`)
    const nat = G.geminiDoKling4(inp, quem, { referenciaNatural: true })
    ok(!!nat && !/<IMAGE_REF_/u.test(nat.prompt), `G2 ${nome}: sobrou <IMAGE_REF_>`)
    ok(!!nat && nat.prompt.includes(`The first reference image shows ${quem[0]}`) && (quem.length < 2 || nat.prompt.includes(`the second reference image shows ${quem[1]}`)), `G2 ${nome}: cabeçalho sem a frase natural`)
    ok(!!nat && nat.prompt.includes('Keep the face and outfit of the person in the first reference image.') && (quem.length < 2 || nat.prompt.includes('Keep the face and outfit of the person in the second reference image.')), `G2 ${nome}: plano sem a frase natural`)
    ok(!!nat && JSON.stringify({ ...nat, prompt: '' }) === JSON.stringify({ ...hoje, prompt: '' }), `G2 ${nome}: imagens/duração/resolução mudaram`)
    const linhas = (p) => p.split('\n').slice(1).map((l) => l.replace(/the person in the (?:first|second) reference image/gu, 'R').replace(/<IMAGE_REF_\d>/gu, 'R'))
    ok(!!nat && JSON.stringify(linhas(nat.prompt)) === JSON.stringify(linhas(hoje.prompt)), `G2 ${nome}: o resto do plano mudou`)
  }
  ok(G.geminiRefNaturalLigada('internal', true) && !G.geminiRefNaturalLigada('internal', false) && !G.geminiRefNaturalLigada('off', true) && G.GEMINI_REF_NATURAL_3011 === 'all', 'G3 interruptor (all desde KINEO-VIRAR-FICHA-3011, dono 30/11)')
  { const porta = portaDaRota(rota, /const natural3011 = typeof geminiRefNaturalLigada === 'function' && typeof GEMINI_REF_NATURAL_3011 !== 'undefined' && typeof isDryRunAccount === 'function' && (\(!isDryRunAccount\(user\.email\) \|\| \(body as \{ direcao_3011\?: unknown \}\)\.direcao_3011 === true\)) && geminiRefNaturalLigada/u)
    ok(!!porta, 'G3 a porta do Gemini mudou de forma')
    if (porta) for (const [modo, casa, pedido, esperado] of CASOS_DA_PORTA) ok((G.geminiRefNaturalLigada(modo, casa) && porta(modo, casa, pedido)) === esperado, `G3 porta: modo ${modo}, casa ${casa}, pedido ${pedido} → esperado ${esperado}`) }
  ok(/const natural3011 = typeof geminiRefNaturalLigada === 'function' && [^\n]*\(!isDryRunAccount\(user\.email\) \|\| \(body as \{ direcao_3011\?: unknown \}\)\.direcao_3011 === true\) && geminiRefNaturalLigada\(GEMINI_REF_NATURAL_3011, isDryRunAccount\(user\.email\)\) \? geminiDoKling4\(wire\.input, [^\n]*\{ referenciaNatural: true \}\) : null/u.test(rota) && /if \(entrada && natural3011\) entrada\.prompt = natural3011\.prompt/u.test(rota), 'G3 a rota não troca o texto pelo interruptor e pelo pedido explícito')
  ok(rota.includes('const entrada = geminiDoKling4(wire.input, [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])])\n') || rota.includes('const entrada = geminiDoKling4(wire.input, [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])])\r\n'), 'G3 a linha do pedido de hoje (âncora do guardião da esteira) mudou')
  return f
}
const rota = fs.readFileSync(ROTA, 'utf8')
const base = checagens(carrega(null), rota)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · G1-G3 passam na ponta')
const MUT = [
  ['G2 omitido no cliente', (s) => s.replace('modo: opcoes.modoG2', "modo: 'off'")],
  ['a opção ignorada no plano', (s) => s.replace('linhas.push(natural ? linha.replace(', 'linhas.push(false ? linha.replace(')],
  ['a opção ignorada no cabeçalho', (s) => s.replace('const referencias = natural //', 'const referencias = false //')],
  ['interruptor sempre ligado', (s) => s.replace("modo === 'all' || (modo === 'internal' && contaDoEnsaio)", 'true')],
]
let vivos = 0
for (const [nome, troca] of MUT) {
  const src = fs.readFileSync(MOD, 'utf8')
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca), rota).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
{ const m = rota.replace('if (entrada && natural3011) entrada.prompt = natural3011.prompt', 'void natural3011')
  if (m === rota || !checagens(carrega(null), m).length) { console.error('MUTANTE VIVO: rota sem a opção'); vivos++ } else console.log('morto · rota sem a opção') }
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUT.length + 1} mutantes mortos`)
process.exit(0)
