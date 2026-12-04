// KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412 (N4-b) [CEO 04/12; varredura V1 e munição V5 do Gemini, docs/revisao-videos/varredura-0412/] — guardião
// (Node, sem rede, sem render). O texto curto do Kling 4 / Gemini Omni (promptDaCenaKling4 → promptCurtoDoFilmeKling4) com 11 cenas REAIS de cliente:
//  A1 a main 369b735a8 reproduz byte a byte o texto curto enviado (sem a referência "Scene N:" e o "@Image"), com o defeito;
//  A2 com a chave: nenhuma meia palavra ("natura", "fath", "acti"), nenhum "(" sem ")", nenhum ".," solto, ≤ 512, a mesma cauda; e o que cada
//     caso tem de trazer (a ficha inteira da pessoa, a ação sem o adjetivo órfão, a ficha sem a cláusula de estilo que repete o meio);
//  A3 o compactador do texto longo (1800/650) começa a cauda na oração seguinte, nunca no meio da palavra ("cross all scenes", 31846bbc c1);
//  A4 chave desligada = a main byte a byte; e mutantes (cada um tem de ficar vermelho).
//  A5 [ajuste 2, bateria da ponta 9f9b05bfc] a ficha "Identity:" não corta no "; " (o espaço fica com a ação que o N3-f conta): o ensaio Mary Celeste c1
//     leva "fog swirling around her" (com o ";" a ação caía de 121 para 54) e o Roland c1 (Pedido BC) leva "under storm clouds";
//  A6 o "; " do elenco e do texto em geral segue fronteira (o mutante "; não é fronteira" morre nos casos reais), e a oração com colchete (sobra de corte de antes, 2d5fa9c9) não entra: direto em cortaEmFronteira,
//     porque o 2d5fa9c9 é ficha Identity e não passa mais pelo "; ";
//  A7 a ficha Identity: cortada não acaba num toco de cláusula genérica ("; period look: a person", 0459d081 c1; "; a real living akita filmed", 6cdfd944 c2:
//     a ponta 9f9b05bfc e o corte só por vírgula deixavam); a genérica que diz o que tem a dizer ("a real person filmed in photorealistic live action") fica.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MAIN = '369b735a8'
const FQ = 'lib/cinematic/filmQuality.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const J = JSON.parse(fs.readFileSync('scripts/test-support/n4b-casos-reais-0412.json', 'utf8'))
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (troca ? troca(r, t) : t) })
const cps = (s) => Array.from(s).length
const limpa = (s) => s.replace(/^Scene \d+: [^.]+\.\s*/u, '').replace(/\s*Keep the face and outfit of @Image\d\./u, '').replace(/\s+/gu, ' ').trim()
const chave = (c) => `${c.filme} c${c.cena}`
const MOLDE = new Set(['photoreal', 'readable'])
const meias = (t, longo) => { const W = new Set(longo.toLowerCase().match(/\p{L}+/gu) ?? []); return [...new Set(t.toLowerCase().match(/\p{L}{3,}/gu) ?? [])].filter((w) => !MOLDE.has(w) && !W.has(w) && [...W].some((x) => x.length > w.length && (x.startsWith(w) || x.endsWith(w)))) }

// o que cada caso real tem de trazer com a chave [deve conter, não deve conter]
const ESPERA = {
  '07f13732 c1': [['appearance anchors: 18-25, long wavy brown, clean-shaven, light skin, wearing white tank top, beige pants.'], ['natura', ', ;']], // (1) a pessoa em fronteira, inteira
  '50a39117 c1': [['yellow skin. A cluttered office desk is shown up close, with a ripe banana placed next to a stack of disheveled documents'], ["drawn in the film's own look", '(']], // (2) a cláusula de estilo sai
  '9e60de01 c3': [['adding a distinctive touch. no readable text'], ["drawn in the film's own look", '(']], // (3) a ficha em frases dentro da ação cabe
  '07a146d4 c1': [['in a luxurious bedroom, looking shocked, no readable text'], ['at a digital']], // (4) o sintagma sem núcleo sai
  '625707ac c3': [['A confident young man focused on trading stocks, no readable text'], ['multiple stock market', 'surrounded']], // (4) a oração de uma palavra volta à vírgula
  'f08cbcdf c3': [['Sentinelese warrior holding a traditional wooden weapon'], ['holding a traditional,', '(']], // (2): sem a cláusula de estilo, a frase cabe inteira
  'd8bb27ad c2': [['Visible: the weary father, exactly as the author wrote: "weary father"; appearance anchors: 60-70, gray, thinning, facial hair: short white beard'], ['facia;', 'acti.']], // (1) a pessoa não é dividida em 3
  '9236db50 c2': [['She has sharp green eyes'], ['She has ;', '..']], // (1) o traço da ficha volta
  '06a81dc2 c1': [['vintage locket around her neck'], []], // o parêntese com conteúdo fecha (a ficha fica)
  '2d5fa9c9 c1': [['in a dimly lit home office. A dimly lit home office'], ['softl]', 'Sittin']], // o ";" não puxa a sobra com colchete
  '31846bbc c1': [['emphasizing their historical significance.'], []],
  '312da16c c1': [['A close-up of Felix, eyes heavy with emotion, no readable text'], ['sitting on the edge']],
  'f3b4f335 c3': [['resting on the ocean floor with soft sand, no readable text'], []], // [ajuste 04/12, 657ad797 no test-k4-plano-variado-1111] a palavra seguinte abre outro sintagma: o de antes está inteiro, não volta ao artigo // (4) "sitting on the edge" sem o resto: a oração de uma palavra volta à vírgula
}

const MARY = JSON.parse(fs.readFileSync('scripts/test-support/ensaio-n2-mary-celeste-0312.json', 'utf8'))
const BC = JSON.parse(fs.readFileSync('scripts/test-support/bc-cinco-roteiros-0412.json', 'utf8')).cenas
const TOCO = JSON.parse(fs.readFileSync('scripts/test-support/n4b-toco-da-ficha-0412.json', 'utf8')).casos
const TOCO_ESPERA = { '0459d081': ['wearing a white shirt with rolled sleeves and dark trousers. ', '; period look: a person.'], '6cdfd944': ['appearance anchors: medium. ', '; a real living akita filmed.'] }
const ROLAND = BC.find((c) => c.roteiro === 'S5_1348_Knight_Carcassonne' && c.cena === 1)
const COLCHETE = 'Mark, a 35-year-old man with short brown hair, sits at a wooden desk in a dimly lit home office, smiling softl] Sittin; facial hair as written: stubble; a real person'
function rodar(ld) {
  const K = ld('@/lib/cinematic/cenaKling4.ts'), S = ld('@/lib/cinematic/sceneStyle.ts'), Q = ld('@/' + FQ)
  const o = {}
  for (const c of J.casos) {
    const style = S.deriveStyleAnchor(c.estilo === 'animated3d' ? 'stylized 3D animated film' : 'photorealistic documentary', undefined, c.estilo)
    o[chave(c)] = K.promptDaCenaKling4(c.texto_longo, style, c.cena - 1, true)
  }
  const foto = (r) => S.deriveStyleAnchor(r + ' photoreal', undefined, 'photoreal')
  o.mary1 = K.promptDaCenaKling4(MARY.cenas[0], foto(MARY.roteiro), 0, true)
  o.roland1 = K.promptDaCenaKling4(ROLAND.longo, foto(ROLAND.roteiro), 0, true)
  o.colchete = Q.cortaEmFronteira(COLCHETE, 150)
  for (const c of TOCO) o['toco ' + c.filme] = K.promptDaCenaKling4(c.texto_longo, S.deriveStyleAnchor(c.estilo === 'animated3d' ? 'stylized 3D animated film' : 'photorealistic documentary', undefined, c.estilo), c.cena - 1, true)
  const ANA = 'Photoreal film. Identity: Ana, a tall woman with red hair, wearing a green coat; '
  o.generica = Q.semTocoNaFicha0412 ? Q.semTocoNaFicha0412(ANA + 'a real person filmed in photorealistic live action. She walks.', 'Ana, a tall woman with red hair, wearing a green coat; a real person filmed in photorealistic live action, natural skin texture') : ''
  o.inteira = Q.semTocoNaFicha0412 ? Q.semTocoNaFicha0412(ANA + 'period look: a person. She walks.', 'Ana, a tall woman with red hair, wearing a green coat; period look: a person; a real person filmed') : ''
  const cmp = J.compactador
  o.compactado = Q.compactarTextoDoFilme ? Q.compactarTextoDoFilme(cmp.entrada, 1800, cmp.janela) : null
  return o
}
function problemas(t, main) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  for (const c of J.casos) {
    const k = chave(c), s = t[k]
    no(cps(s) > 512 || !s.endsWith(' Mouth closed, no speaking.'), `${k}: tamanho ${cps(s)} ou cauda: ${s}`)
    no(meias(s, c.texto_longo).length > 0, `A2 ${k}: meia palavra [${meias(s, c.texto_longo)}]: ${s}`)
    no((s.match(/\(/g) ?? []).length > (s.match(/\)/g) ?? []).length, `A2 ${k}: parêntese aberto: ${s}`)
    no(/[.!?],\s/u.test(s), `A2 ${k}: ".," solto: ${s}`)
    const [tem, naoTem] = ESPERA[k] ?? [[], []]
    for (const x of tem) no(!s.includes(x), `A2 ${k}: faltou "${x}": ${s}`)
    for (const x of naoTem) no(s.includes(x), `A2 ${k}: sobrou "${x}": ${s}`)
  }
  no(!t.mary1.includes('Captain Elena Ward steps onto the weathered deck of the Mary Celeste, fog swirling around her'), `A5 Mary Celeste c1 sem a 1ª frase inteira: ${t.mary1}`)
  no(!t.roland1.includes('strides across the wet stone drawbridge of medieval Carcassonne under storm clouds'), `A5 Roland c1 sem "under storm clouds": ${t.roland1}`)
  no(t.colchete.includes(String.fromCharCode(93)), `A6 a oração com colchete entrou: ${t.colchete}`)
  for (const c of TOCO) { const x = t['toco ' + c.filme], [tem, naoTem] = TOCO_ESPERA[c.filme]; no(!x.includes(tem) || x.includes(naoTem), `A7 ${c.filme} c${c.cena}: toco da ficha: ${x}`) }
  no(!t.generica.endsWith('; a real person filmed in photorealistic live action. She walks.'), `A7 a genérica que diz o que tem a dizer saiu da ficha: ${t.generica}`)
  no(!t.inteira.endsWith('; period look: a person. She walks.'), `A7 a cláusula genérica INTEIRA (não partida) saiu: ${t.inteira}`)
  const z = String(t.compactado)
  no(/(?:^|\s)cross all scenes/u.test(z) || !/significance\. characters act naturally within the scene/u.test(z), `A3 o compactador começou a cauda no meio da palavra: …${z.slice(1000, 1180)}`)
  return p
}

let falhas = 0
const fqMain = execFileSync('git', ['show', `${MAIN}:${FQ}`], { encoding: 'utf8', maxBuffer: 64 << 20 })
// a main com o compactador exportado (só para o teste o chamar: a mesma função, byte a byte)
const main = rodar(carrega((r, t) => (r === FQ ? fqMain.replace('function compactarTextoDoFilme(', 'export function compactarTextoDoFilme(') : t)))
// os 7 casos do V5/V1 saem byte a byte o enviado; os da varredura da Div. 2 (o enviado passou por outra montagem da rota) têm de mostrar o defeito
// na main; o 2d5fa9c9 é só guarda (o ";" não pode puxar a sobra com colchete que já vem na ficha)
const SO_DEFEITO = ['d8bb27ad c2', '9236db50 c2', '06a81dc2 c1', '312da16c c1'], GUARDA = ['2d5fa9c9 c1']
const defeitoNaMain = (c) => { const s = main[chave(c)]; return meias(s, c.texto_longo).length > 0 || (s.match(/\(/g) ?? []).length > (s.match(/\)/g) ?? []).length || (ESPERA[chave(c)]?.[1] ?? []).some((x) => s.includes(x)) }
const naoRepro = J.casos.filter((c) => !GUARDA.includes(chave(c)) && (SO_DEFEITO.includes(chave(c)) ? !defeitoNaMain(c) : limpa(main[chave(c)]) !== limpa(c.texto_curto_enviado)))
if (naoRepro.length) { console.error(`FAIL A1 a main não reproduz: ${naoRepro.map(chave).join(', ')}`); falhas++ } else console.log(`ok · A1 a main ${MAIN} reproduz byte a byte os ${J.casos.length - SO_DEFEITO.length - GUARDA.length} textos curtos enviados e mostra o defeito nos ${SO_DEFEITO.length} da varredura`)
if (!/significance\. cross all scenes/u.test(String(main.compactado))) { console.error(`FAIL A1 a main não reproduz o "cross all scenes" do compactador: ${String(main.compactado).slice(1000, 1180)}`); falhas++ } else console.log('ok · A1 a main reproduz o "cross all scenes" do 31846bbc c1 no compactador')

const atual = rodar(carrega())
const p = problemas(atual, main)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log(`ok · A2 ${J.casos.length} casos reais sem meia palavra, sem "(" aberto, sem ".," e com o que cada um tem de trazer · A3 o compactador começa na oração seguinte`)
for (const k of ['07f13732 c1', '50a39117 c1', '07a146d4 c1', 'd8bb27ad c2']) console.log(`   ${k}\n     main:  ${limpa(main[k])}\n     agora: ${limpa(atual[k])}`)

const fqAtual = lf(fs.readFileSync(FQ, 'utf8'))
const LIGADA = 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = true'
const desl = fqAtual.replace(LIGADA, 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = false')
if (desl === fqAtual) { console.error('FAIL A4 chave não encontrada'); falhas++ } else {
  const d = rodar(carrega((r, t) => (r === FQ ? desl : t)))
  const dif = [...J.casos.map(chave), 'compactado', 'mary1', 'roland1', 'toco 0459d081', 'toco 6cdfd944'].filter((k) => d[k] !== main[k])
  if (dif.length) { console.error(`FAIL A4 chave desligada difere da main: ${dif.join(', ')}`); falhas++ } else console.log(`ok · A4 chave desligada = main ${MAIN} byte a byte (${J.casos.length} casos e o compactador)`)
}

const MUTANTES = [
  ['volta à main', LIGADA, 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = false'],
  ['a palavra seguinte que abre outro sintagma não conta ("resting on the ocean floor | with soft sand")', "  if (PROXIMA_ABRE_0412.test(", '  if (false && PROXIMA_ABRE_0412.test('],
  ['a pessoa volta ao take()', "? cortaEmFronteira(person, budget).replace(/[\\s,;:—-]+$/u, '') : take(person, budget)", '? take(person, budget) : take(person, budget)'],
  ['o elenco volta a se dividir em todo "; "', 'pessoasDoElenco0412(cast[1])', "cast[1].split('; ')"],
  ['a cláusula de estilo fica na ficha e na ação', "if (FRASE_INTEIRA_NO_TEXTO_CURTO_0412 && style.look !== 'photoreal') {", 'if (false) {'],
  ['o parêntese aberto fica', 'return semParenteseAberto0412(Array.from(melhor)', 'return ((x) => x)(Array.from(melhor)'],
  ['"; " não é fronteira', 'if (Array.from(porPontoEVirgula).length > Array.from(melhor).length && !', 'if (false && !'],
  ['o ";" puxa a sobra com colchete', "&& !/[[\\]]/u.test(porPontoEVirgula", '&& !/(?!)/u.test(porPontoEVirgula'],
  ['o adjetivo órfão fica', ': semModificadorOrfao0412(porPalavra, texto, limite))', ': porPalavra)'],
  ['a oração de uma palavra fica', ".replace(/,\\s*\\S+$/u, '') // a oração", ".replace(/(?!)/u, '') // a oração"],
  ['o compactador volta a cortar no meio da palavra', 'if (!nextSentence && FRASE_INTEIRA_NO_TEXTO_CURTO_0412) {', 'if (false) {'],
  ['a ficha Identity: (sem N3-f) volta a cortar no "; "', 'Identity: ${cortaEmFronteira(identity[1], budget, false)', 'Identity: ${cortaEmFronteira(identity[1], budget)'],
  ['a ficha do N3-f volta a cortar no "; "', 'cortaEmFronteira(f, Math.min(identityBudget, cps(f)), false)', 'cortaEmFronteira(f, Math.min(identityBudget, cps(f)))'],
  ['o toco da cláusula genérica fica', "semTocoNaFicha0412(cortaEmFronteira(core, coreBudget), cast ? undefined : identity?.[1])", 'cortaEmFronteira(core, coreBudget)'],
  ['a genérica longa também sai', "if (!id || !m || Array.from(m[0].replace(/^;\\s*/u, '')).length >= 32) return nucleo", 'if (!id || !m) return nucleo'],
  ['a cláusula genérica inteira também sai', "if (k < 0 || /^[\\s.]*(?:;|$)/u.test(ficha.slice(k + m[0].length))) return nucleo", 'if (k < 0) return nucleo'],
  ['".," volta', "if (FRASE_INTEIRA_NO_TEXTO_CURTO_0412 && /[.!?]\\s*$/u.test(nucleo)", 'if (false && /[.!?]\\s*$/u.test(nucleo)'],
]
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const m = fqAtual.replace(de, para)
  if (m === fqAtual) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let pr
  try { pr = problemas(rodar(carrega((r, x) => (r === FQ ? m : x))), main) } catch { mortos++; console.log(`morto · ${nome} (não carrega)`); continue }
  if (pr.length) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
