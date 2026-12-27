#!/usr/bin/env node
// KINEO-ACAO-INTEIRA-NO-GEMINI-2412 — o teto de 512 por plano do Kling 4 corta o fim da ação; o texto do Gemini recebe o pedaço de volta.
//   A · o defeito: o caminho real (promptDaCenaKling4 → buildKling4TrialInput → geminiDoGratis0212) perde o desfecho; com o conserto ele volta.
//   B · abreviação ("Mrs."), frases seguintes, nome limpo, um plano por vez.
//   C · o que não muda: ficha, moldura, proibição, texto na tela, só intenção, cena em dois planos, âncora em duas cenas, desligado, fora do formato.
//   D · a rota: os três pedidos ao Gemini, a reserva do Kling 4 intacta, a marca no evento.
// Casos inventados para o teste. Offline, sem custo. Rodar: node scripts/test-acao-inteira-gemini-2412.mjs
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const ALVO = 'lib/cinematic/acaoInteira2412.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const load = createOfflineLoader({ evaluationTimeoutMs: 25000 })
const { promptDaCenaKling4 } = load('lib/cinematic/cenaKling4.ts'), { deriveStyleAnchor } = load('lib/cinematic/sceneStyle.ts')
const { buildKling4TrialInput } = load('lib/kling4Trial.ts'), { geminiDoGratis0212 } = load('lib/cinematic/geminiNaEsteira2511.ts')
const { aplicarOmni15Nota95_0812 } = load('lib/cinematic/omni15Nota95_0812.ts')

const FICHA = "The same main character appears in this scene, consistent design: Otto, an old lighthouse keeper; appearance anchors: 60-70, short white hair, full grey beard, light skin, wearing a yellow raincoat, dark trousers and tall rubber boots; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing"
const PROT = '9:16 vertical framing, subject framed in the upper two-thirds with the lower third clear for captions, no readable text, letters, numbers, labels or signage anywhere in the frame, no subtitles, no watermark, no logo'
const cena = (acao, ficha = FICHA) => `Film visual medium: photorealistic, ultra-detailed. ${acao} ${ficha}. ${PROT}`
const LONGA = 'A slow tracking shot following Otto as he climbs the last steps of the old lighthouse, holding a heavy brass lantern close to his chest while the storm shakes the windows and the rope swings beside him, reaching out toward the balcony door. Behind the glass a young sailor waves both arms, and the two men embrace as the rescue boat arrives.'
const cenas = [cena('Otto stands on the wet rocks and looks at the dark sea.'), cena('Otto runs along the pier carrying a rope.'), cena(LONGA)]
const CAUDA = 'no readable text, letters, numbers, labels or signage Mouth closed, no speaking.'
const texto = (linhas) => ['15-second vertical 9:16 film, 3 shots with hard cuts.', ...linhas.map((l, i) => `${i * 5}-${i * 5 + 5} s (shot ${i + 1}, hard cut): ${l}`)].join('\n')

function suite(fn, rota) {
  const f = []
  const ok = (nome, c) => { if (!c) f.push(nome) }
  const estilo = deriveStyleAnchor('photorealistic film about a lighthouse keeper')
  const kling = cenas.map((c, i) => promptDaCenaKling4(c, estilo, i, true))
  const wire = buildKling4TrialInput(kling, [], { voiceovers: ['Otto waited every night.', 'Then the storm came.', 'And he was not alone anymore.'], wordsPerSecond: 2.5 })
  const antes = JSON.stringify(wire.input), pedido = geminiDoGratis0212('on', wire.model, wire.input).entrada.prompt
  ok('A1 o caminho de hoje perde o desfecho', !/embrace as the rescue boat/.test(pedido) && /climbs the last steps/.test(pedido))
  const r = fn(pedido, cenas)
  ok('A2 o desfecho volta, uma vez só', r.prompt.split('the two men embrace as the rescue boat arrives.').length === 2)
  ok('A3 só o plano 3 muda', r.planos.join() === '3' && r.prompt.split('\n').slice(0, 3).join('\n') === pedido.split('\n').slice(0, 3).join('\n'))
  ok('A4 ficha uma vez e a boca fechada no fim', (r.prompt.split('\n')[3].match(/Identity:/g) ?? []).length === (pedido.split('\n')[3].match(/Identity:/g) ?? []).length && /Mouth closed, no speaking\.$/.test(r.prompt))
  ok('A5 a reserva do Kling 4 fica igual e dentro de 512', JSON.stringify(wire.input) === antes && wire.input.multi_prompt.every((p) => Array.from(p.prompt).length <= 512))
  ok('A6 o acabamento do Gemini ainda lê os planos', aplicarOmni15Nota95_0812(r.prompt, { casaExata: false, look: 'photoreal', falas: ['a', 'b', 'c'] }) !== r.prompt)

  const um = (nucleo, acao, extra = {}) => fn(texto([`Photoreal film. ${nucleo} ${CAUDA}`, 'Photoreal film. A quiet harbor at night.', 'Photoreal film. A gull lands on a post.']), [cena(acao, extra.ficha ?? FICHA), ...(extra.mais ?? [])], extra.opcoes)
  const l1 = (x) => x.prompt.split('\n')[1]
  const mrs = um('Rain drips on the greenhouse roof, and Mrs.', 'Rain drips on the greenhouse roof, and Mrs. Pear hides a seed under the bench, Mr. Plum counts the pots again, Dr. Fig pouring tea and Mr. Kiwi leaving the room.')
  ok('B1 "Mrs." não é fim de frase: a segunda personagem volta', /and Mrs\. Pear hides a seed under the bench, Mr\. Plum counts the pots again, Dr\. Fig pouring tea and Mr\. Kiwi leaving the room\. no readable text/.test(l1(mrs)))
  ok('B2 frase seguinte entra', /in the empty square\. A tall rival whispers behind them\. no readable/.test(l1(um('Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, alone in the empty square. A tall rival whispers behind them.'))))
  ok('B3 a limpeza de nomes passa no plano devolvido', /beside a famous rival/.test(l1(um('Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, standing beside Zorblax at dawn.', { opcoes: { limpar: (p) => p.replace('Zorblax', 'a famous rival') } }))))
  const longa = l1(um('Bright lanterns hang above the dancing couple,', `Bright lanterns hang above the dancing couple, ${'while children run around the fountain, '.repeat(12)}and the bell rings.`))
  ok('B4 resto longo tem teto e para na vírgula', longa.length < 520 && /around the fountain\. no readable/.test(longa))

  const igual = (nome, nucleo, acao, extra) => ok(nome, um(nucleo, acao, extra).planos.length === 0)
  igual('C1 fim de ficha não é ação', 'Otto waits. Identity: Otto, an old lighthouse keeper; appearance anchors: 60-70, short white hair', 'Otto waits.')
  igual('C2 moldura não volta', 'The dancing couple spins, dramatic cinematic lighting, smooth camera motion', 'The dancing couple spins, dramatic cinematic lighting, smooth camera motion, subject clearly framed with the lower third clear.')
  igual('C3 só intenção não volta', 'Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, creating a feeling of slow Sunday calm.')
  igual('C4 proibição não volta', 'Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, with no parked cars near the bridge.')
  igual('C5 fala entre aspas não volta', 'Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, while a stranger shouts "Maria" from the pier.')
  igual('C6 aparência solta não volta', 'Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, with short curly red hair and small round glasses.')
  igual('C7 plano inteiro fica igual', 'Bright lanterns hang above the dancing couple.', 'Bright lanterns hang above the dancing couple.')
  igual('C8 a mesma ação em duas cenas: não adivinha', 'Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, near the old stone fountain.', { mais: [cena('Bright lanterns hang above the dancing couple, near the broken wooden gate.')] })
  igual('C9 desligado', 'Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, near the old stone fountain.', { opcoes: { ativo: false } })
  igual('C10 parou no meio da palavra', 'Bright lanterns hang above the dancing cou', 'Bright lanterns hang above the dancing couple, near the old stone fountain.')
  const met = `Photoreal film. Bright lanterns hang above the dancing couple, ${CAUDA}`
  ok('C11 a cena em dois planos não repete a ação', fn(texto([met, met, 'Photoreal film. A gull.']), [cena('Bright lanterns hang above the dancing couple, near the old stone fountain.')]).planos.length === 0)
  ok('C12 fora do formato = o mesmo texto', fn('um texto\nsem planos', cenas).prompt === 'um texto\nsem planos')
  ok('C13 limpeza que falha = o texto de hoje', um('Bright lanterns hang above the dancing couple,', 'Bright lanterns hang above the dancing couple, near the old stone fountain.', { opcoes: { limpar: () => { throw new Error('x') } } }).planos.length === 0)

  const i = (s, de = 0) => rota.indexOf(s, de)
  const grat = i('simples0212.entrada.prompt = comAcaoInteira2412(simples0212.entrada.prompt)'), ref = i('entrada.prompt = comAcaoInteira2412(entrada.prompt)', i('const entrada = geminiDoKling4(wire.input')), h16 = i('g16x9.entrada.prompt = comAcaoInteira2412(g16x9.entrada.prompt)')
  ok('D1 os três pedidos, antes do acabamento e do envio', h16 > 0 && h16 < i('submitGeminiTrialVideo(g16x9.entrada') && grat > 0 && grat < i('simples0212.entrada.prompt = aplicarOmni15Nota95_0812') && ref > 0 && ref < i(' entrada.prompt = aplicarOmni15Nota95_0812', ref))
  ok('D2 a reserva do Kling 4 segue o pedido original', rota.includes('gemini2511.kling4 = { model: wire.model, input: wire.input }'))
  ok('D3 a marca vai nos três eventos', rota.split('marcaAcaoInteira2412()').length === 4)
  ok('D4 personagem fixo de fora; cena editada na tela só com a ficha fiel (KINEO-FICHA-FIEL-2612); roteiro com marcador de busca entra (MARCADOR-SEM-ACAO-2712)', /comAcaoInteira2412 = [\s\S]{0,300}manualShots === true && \(typeof planScenes === 'undefined' \|\| planScenes\.length > 0 \|\| body\.globalStyle !== undefined\) \/\*[^*]*\*\/ && !\(typeof fielAoPedido2612 !== 'undefined' && fielAoPedido2612 && elencoDoPlano2612\(\)\.some\(\(x\) => x\.canonica\.includes\(DO_PEDIDO_2612\)\)\)\) \|\| e\.timing\?\.fixedCharacter\) return texto/.test(rota))
  return f
}

const rota = readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n')
const falhas = suite(load(ALVO).acaoInteiraNoGemini2412, rota)
if (falhas.length) { console.log('FALHA\n  ' + falhas.join('\n  ')); process.exit(1) }

const fonte = readFileSync(ALVO, 'utf8')
const mutantes = [
  ['desligado', 'ACAO_INTEIRA_NO_GEMINI_2412: boolean = true', 'ACAO_INTEIRA_NO_GEMINI_2412: boolean = false'],
  ['ficha vira ação', "t.replace(re, BARREIRA)", 't'],
  ['proibição passa', 'if (NAO_DEVOLVER.test(pedaco) || ', 'if ('],
  ['aparência passa', ' || FICHA_SOLTA.test(pedaco)', ''],
  ['intenção passa', 'if (SO_INTENCAO.test(escolhido)', 'if (false && SO_INTENCAO.test(escolhido)'],
  ['moldura passa', 'if (moldura) {', 'if (false as boolean && moldura) {'],
  ['repete nas metades', 'b !== a && b.cena === a.cena', 'false'],
  ['duas cenas', 'if (quais.length !== 1) continue', 'if (!quais.length) continue'],
  ['Mrs. fecha a frase', '(?<!\\b(?:Mrs|Mr|Ms|Dr|St|Jr|Sr|Prof|vs|\\p{Lu}))', ''],
  ['sem teto', 'const TETO_DO_RESTO = 300', 'const TETO_DO_RESTO = 9000'],
  ['meio da palavra', "if (/^[\\p{L}\\p{N}]/u.test(depois)) return null", ''],
  ['sem limpeza', 'opcoes.limpar ? opcoes.limpar(inteiro) : inteiro', 'inteiro'],
]
let vivos = 0
for (const [nome, de, para] of mutantes) {
  if (fonte.split(de).length !== 2) { console.log(`mutante sem alvo: ${nome}`); vivos++; continue }
  const M = createOfflineLoader({ evaluationTimeoutMs: 25000, source: (p, s) => (p.replace(/\\/g, '/').endsWith(ALVO) ? fonte.replace(de, () => para) : s) })
  let morto = false
  try { morto = suite(M(ALVO).acaoInteiraNoGemini2412, rota).length > 0 } catch { morto = true }
  if (!morto) { console.log(`mutante vivo: ${nome}`); vivos++ }
}
if (vivos) process.exit(1)
console.log(`PASS KINEO-ACAO-INTEIRA-NO-GEMINI-2412 · ${mutantes.length} mutantes mortos`)
