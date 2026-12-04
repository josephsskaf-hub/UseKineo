// KINEO-N3-REGUA-DO-VERBO-E-LUGAR-0412 [CEO 04/12, N3-g; VOLTA do Gemini no Pedido BC, docs/semana-3/REVISAO-PEDIDO-BC-669516099-0412.md] — guardião
// (Node, sem rede, sem render), sempre pelo caminho de produção (promptDaCenaKling4). Trava:
//  R1 a roupa que o AUTOR escreveu fica: "Elena, wearing her dead father's red scarf, walks onto…" mantém o cachecol, e verbo e lugar entram;
//     a roupa aposta que repete o papel ("robes" ~ "a judge's black robe") ou é enchimento de época ("period-appropriate …") sai.
//  R2 os 5 roteiros do Gemini (15 cenas, prompts longos congelados em scripts/test-support/bc-cinco-roteiros-0412.json): cada cena tem o verbo e o
//     lugar da sua frase; S2 e S4 cena 1 (os dois que voltaram) inteiros; nenhum traço da ficha sai (cabelo, âncoras, roupa do papel); ≤ 512.
//  R3 a régua é o núcleo (sujeito + verbo + lugar), não a frase inteira: verboELugar0412 corta na 1ª vírgula ou em "as/while…".
//  R4 a frase genérica do último plano sai com ",", ".", ":" ou ";" (sem ": " órfão, sem a ação sumir).
//  R5 chave desligada = byte a byte o N3-f (669516099) em todos os casos acima.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const N3F = '669516099'
const FQ = 'lib/cinematic/filmQuality.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const E = JSON.parse(fs.readFileSync('scripts/test-support/ensaio-n2-mary-celeste-0312.json', 'utf8'))
const B = JSON.parse(fs.readFileSync('scripts/test-support/bc-cinco-roteiros-0412.json', 'utf8')).cenas
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (troca ? troca(r, t) : t) })
const cps = (s) => Array.from(s).length

const c0 = E.cenas[0], c2 = E.cenas[2]
const CACHECOL = c0.replace(/Captain Elena Ward, dressed in [^,]+,/, "Elena, wearing her dead father's red scarf,").replace('steps onto', 'walks onto')
const DOIS_PONTOS = c2.replace('showing how it ends,', 'showing how it ends:')
const PONTO_E_VIRGULA = c2.replace('opening shot, showing', 'opening shot; showing')
// verbo + lugar de cada uma das 15 cenas dos 5 roteiros (S1…S5, cenas 1…3)
const VERBO_E_LUGAR = [
  'bursts through the burning brick warehouse doors', 'climbs the rusted iron stairwell', 'carries a coughing child out onto the snow-covered cobblestone street',
  'rushes across the shattered hospital ward', 'kneels beside an iron cot', 'guides frightened patients down concrete stairs',
  'walks across the tall Saturn V launch gantry', 'locks the visor of his helmet inside the cramped command capsule', 'gazes through the tiny round porthole',
  'steps onto the raised bench of the oak-paneled 1885 Boston courtroom', 'slams her wooden gavel onto the desk', 'signs the pardon decree beside a flickering oil lamp',
  'strides across the wet stone drawbridge of medieval Carcassonne', 'draws his broadsword in the torchlit castle courtyard', 'lowers his steel visor on the rain-slick ramparts',
]
const TRACOS = { S2: [/pinned auburn hair and freckles/, /auburn hair in a bun/, /dressed for the role: a nurse's uniform/], S4: [/silver-streaked braided hair and sharp grey eyes/, /silver-streaked braid/, /dressed for the role: a judge's black robe/] }

function textos(ld) {
  const K = ld('@/lib/cinematic/cenaKling4.ts'), S = ld('@/lib/cinematic/sceneStyle.ts'), Q = ld('@/lib/cinematic/filmQuality.ts')
  const foto = S.deriveStyleAnchor(E.roteiro + ' photoreal', undefined, 'photoreal')
  const fotoB = S.deriveStyleAnchor('photorealistic documentary', undefined, 'photoreal')
  const k = (p, i, st = foto) => K.promptDaCenaKling4(p, st, i, true)
  return {
    Q,
    cachecol: k(CACHECOL, 0), original: k(c0, 0), doisPontos: k(DOIS_PONTOS, 2), pontoEVirgula: k(PONTO_E_VIRGULA, 2), virgula: k(c2, 2),
    bc: B.map((c) => k(c.longo, c.cena - 1, fotoB)),
  }
}
function problemas(t) {
  const p = []
  const no = (ruim, msg) => { if (ruim) p.push(msg) }
  // R1
  no(!/wearing her dead father's red scarf/.test(t.cachecol), `R1 o cachecol do autor sumiu: ${t.cachecol}`)
  no(!/walks onto the weathered deck of the Mary Celeste/.test(t.cachecol), `R1 verbo e lugar sumiram com o cachecol: ${t.cachecol}`)
  no(/period-appropriate navy coat/.test(t.original) || !/steps onto the weathered deck of the Mary Celeste/.test(t.original), `R1 o enchimento de época não saiu do ensaio: ${t.original}`)
  no(/ceremonial wool robes/.test(t.bc[9]), `R1 "robes" repete "a judge's black robe" e devia sair: ${t.bc[9]}`)
  no(!/starched wartime apron/.test(t.bc[3]), `R1 o avental (não repete "a nurse's uniform") devia ficar: ${t.bc[3]}`)
  const Q = t.Q
  for (const [aposto, ficha, esperado] of [
    ['dressed in heavy ceremonial wool robes', "x; dressed for the role: a judge's black robe; y", true],
    ["wearing her dead father's red scarf", "x; dressed for the role: a ship captain's uniform, a dark double-breasted coat; y", false],
    ['wearing a starched wartime apron', "x; dressed for the role: a nurse's uniform; y", false],
    ['dressed in a period-appropriate navy coat', 'x; no role', true],
    ['clad in a dark wool coat', "x; dressed for the role: a ship captain's uniform, a dark double-breasted coat; y", true],
  ]) no(Q.apostoRepeteRoupa0412(aposto, ficha) !== esperado, `R1 apostoRepeteRoupa0412("${aposto}") ≠ ${esperado}`)
  // R2
  t.bc.forEach((s, i) => {
    no(!s.includes(VERBO_E_LUGAR[i]), `R2 ${B[i].roteiro} cena ${B[i].cena} sem "${VERBO_E_LUGAR[i]}": ${s}`)
    no(cps(s) > 512 || !s.endsWith(' Mouth closed, no speaking.'), `R2 ${B[i].roteiro} cena ${B[i].cena}: tamanho ${cps(s)} ou cauda`)
  })
  for (const [i, chave] of [[3, 'S2'], [9, 'S4']]) for (const re of TRACOS[chave]) no(!re.test(t.bc[i]), `R2 ${chave} cena 1 perdeu ${re}: ${t.bc[i]}`)
  // R3
  for (const [acao, nucleo] of [
    ['Clara Bennett rushes across the shattered hospital ward as dust falls from cracked ceilings.', 'Clara Bennett rushes across the shattered hospital ward'],
    ['Hannah Cole, dressed in heavy ceremonial wool robes, steps onto the raised bench of the oak-paneled 1885 Boston courtroom.', 'Hannah Cole steps onto the raised bench of the oak-paneled 1885 Boston courtroom'],
    ['Captain Elena Ward kneels on the deck, her hand grasping a cold brass lantern.', 'Captain Elena Ward kneels on the deck'],
    ['Wide shot. Alex Carter opens an old letter in a quiet kitchen.', 'Wide shot. Alex Carter opens an old letter in a quiet kitchen'],
  ]) no(Q.verboELugar0412(acao) !== nucleo, `R3 verboELugar0412 → ${JSON.stringify(Q.verboELugar0412(acao))} (esperado ${JSON.stringify(nucleo)})`)
  // R4
  for (const [nome, s] of [['vírgula', t.virgula], ['dois-pontos', t.doisPontos], ['ponto e vírgula', t.pontoEVirgula]]) {
    no(!/Captain Elena Ward kneels on the deck, her hand grasping a cold brass lantern/.test(s), `R4 ${nome}: a ação da cena 3 sumiu: ${s}`)
    no(/final moment of the story|showing how it ends|(?:^|[.\s]): /.test(s), `R4 ${nome}: sobrou a frase genérica ou ": " órfão: ${s}`)
  }
  return p
}

// [KINEO-FRASE-INTEIRA-NO-TEXTO-CURTO-0412, N4-b] as comparações com um SHA de antes do N4-b (chave desligada = o commit anterior; "nada muda") medem
// este item SOZINHO: com o N4-b desligado. O N4-b muda o corte (sem ". ,", sem palavra órfã) e tem guardião próprio (test-n4b-frase-inteira-0412).
const N4B_LIGADO = 'export const FRASE_INTEIRA_NO_TEXTO_CURTO_0412: boolean = true'
const semN4b = (s) => { if (!s.includes(N4B_LIGADO)) throw new Error('a chave FRASE_INTEIRA_NO_TEXTO_CURTO_0412 sumiu'); return s.replace(N4B_LIGADO, N4B_LIGADO.replace('true', 'false')) }
let falhas = 0
const atual = textos(carrega())
const p = problemas(atual)
if (p.length) { console.error('FAIL\n' + p.join('\n')); falhas++ } else console.log('ok · R1 roupa do autor fica / repetida sai · R2 15 cenas com verbo e lugar, S2 e S4 inteiras · R3 núcleo · R4 frase genérica com , . : ;')
for (const [nome, s] of [['cachecol', atual.cachecol], ['S2 cena 1', atual.bc[3]], ['S4 cena 1', atual.bc[9]], ['cena 3 com ;', atual.pontoEVirgula]]) console.log(`   ${nome} (${cps(s)}): ${s}`)

// R5 — chave desligada = N3-f byte a byte
const fqAtual = lf(fs.readFileSync(FQ, 'utf8'))
const desl = fqAtual.replace('export const REGUA_DO_VERBO_E_LUGAR_0412: boolean = true', 'export const REGUA_DO_VERBO_E_LUGAR_0412: boolean = false')
const antigo = execFileSync('git', ['show', `${N3F}:${FQ}`], { encoding: 'utf8' })
if (desl === fqAtual) { console.error('FAIL R5 chave não encontrada'); falhas++ } else {
  const a = textos(carrega((r, t) => (r === FQ ? semN4b(desl) : t))), b = textos(carrega((r, t) => (r === FQ ? antigo : t)))
  const dif = ['cachecol', 'original', 'doisPontos', 'pontoEVirgula', 'virgula'].filter((k) => a[k] !== b[k]).concat(a.bc.map((s, i) => (s !== b.bc[i] ? `bc ${i}` : '')).filter(Boolean))
  if (dif.length) { console.error(`FAIL R5 chave desligada difere do N3-f ${N3F}: ${dif.join(', ')}`); falhas++ } else console.log(`ok · R5 chave desligada = N3-f ${N3F} byte a byte (20 textos)`)
}

const MUTANTES = [
  ['toda roupa aposta sai (o defeito do N3-f)', '(tudo, sujeito: string, aposto: string) => (apostoRepeteRoupa0412(aposto, ficha) ? `${sujeito} ` : tudo)', '(tudo, sujeito: string) => `${sujeito} `'],
  ['nenhuma roupa aposta sai', '(tudo, sujeito: string, aposto: string) => (apostoRepeteRoupa0412(aposto, ficha) ? `${sujeito} ` : tudo)', '(tudo) => tudo'],
  ['a raiz não junta robes e robe', ".replace(/s$/, '').replace(/e$/, '') // robes ~ robe", ".replace(/(?:es|s)$/, '') // robes ~ robe"],
  ['a régua volta a ser a frase inteira', "return (/^[\\s\\S]{15,}?(?=,|\\s(?:as|while|when|where|because|until|before|then)\\s)/iu.exec(frase)?.[0] ?? frase).trim()", 'return frase.trim()'],
  ['sem a escada da ficha', 'if (REGUA_DO_VERBO_E_LUGAR_0412) {\n          const curta', 'if (false) {\n          const curta'],
  ['a frase genérica só com vírgula', ".replace(/, /g, '[,.:;]\\\\s*')}[,.:;]?\\\\s*`", "}[,.]?\\\\s*`"],
]
// a corrida sem o N4-b tem de estar limpa sem mutante: senão todo mutante "morreria" de graça
const baseSemN4b = problemas(textos(carrega((r, t) => (r === FQ ? semN4b(lf(t)) : t))))
if (baseSemN4b.length) { console.error('FAIL a base sem o N4-b não está limpa:\n' + baseSemN4b.join('\n')); falhas++ }
let mortos = 0
for (const [nome, de, para] of MUTANTES) {
  const m = fqAtual.replace(de, para)
  if (m === fqAtual) { console.error(`MUTANTE NÃO APLICOU: ${nome}`); falhas++; continue }
  let t
  try { t = textos(carrega((r, x) => (r === FQ ? m : x))) } catch { mortos++; console.log(`morto · ${nome} (não carrega)`); continue }
  // morto na produção OU no N3-g sozinho (sem o N4-b): o corte do N4-b deixa casos como o cachecol fora do resgate do N3-f, e a roupa aposta só é lida lá
  if (problemas(t).length || problemas(textos(carrega((r, x) => (r === FQ ? semN4b(m) : x)))).length) { mortos++; console.log(`morto · ${nome}`) } else { console.error(`MUTANTE VIVO: ${nome}`); falhas++ }
}
if (falhas) { console.error(`FAIL · ${falhas} falha(s)`); process.exit(1) }
console.log(`PASS · ${mortos} mutantes mortos`)
process.exit(0)
