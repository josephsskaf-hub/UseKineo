// KINEO-COBERTURA-DE-TODO-GRUPO-0312 [CEO 03/12, N3-d; revisão Gemini do Pedido BA d28f26db6, ressalva 2d] — guardião.
// No filme fotorreal, linhaDeEstilo (N2-d) só ligou casco, réptil, cobra e ave: 13 espécies ainda iam ao motor com "natural fur".
//  D1 · as 13 do Gemini (squid, salmon, tuna, trout, eel, koi, toad, salamander, bee, butterfly, ant, spider, orca) → nada de "fur", a cobertura do grupo.
//  D2 · o que a regra de 02/12 já cobria fica byte a byte: goldfish, shark, octopus, whale, frog, crab, shrimp, turtle, owl, crocodile.
//  D3 · mamífero segue "natural fur" (dog, cat, horse, fox, mouse, bat) e a ficha inteira do cachorro e do gato é a de d28f26db6.
//  D4 · chave desligada = byte a byte d28f26db6 nas 29 espécies (as 13 voltam a "natural fur").
//  N3-h (04/12): o louva-a-deus entra com os insetos ("natural hard exoskeleton"); o "mantis shrimp" segue "natural hard shell".
// Mutantes: chave desligada; o portão "só onde era pelo" sai; o peixe sai; o inseto sai; o louva-a-deus volta ao pelo; a enguia vira escama.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/elencoTrava.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const TREZE = { squid: 'natural skin texture', salmon: 'natural wet scales and fins', tuna: 'natural wet scales and fins', trout: 'natural wet scales and fins', eel: 'natural smooth wet skin and fins', koi: 'natural wet scales and fins', toad: 'natural skin texture', salamander: 'natural skin texture', bee: 'natural hard exoskeleton and delicate wings', butterfly: 'natural hard exoskeleton and delicate wings', ant: 'natural hard exoskeleton', spider: 'natural hard exoskeleton', orca: 'natural skin texture', 'praying mantis': 'natural hard exoskeleton' } // + louva-a-deus (N3-h 04/12)
const ANTIGAS = ['goldfish', 'shark', 'octopus', 'whale', 'frog', 'crab', 'shrimp', 'mantis shrimp', 'turtle', 'owl', 'crocodile']
const MAMIFEROS = ['dog', 'cat', 'horse', 'fox', 'mouse', 'bat']
const TODAS = [...Object.keys(TREZE), ...ANTIGAS, ...MAMIFEROS]
const ANTES = lf(execFileSync('git', ['show', `d28f26db6:${MOD}`], { encoding: 'utf8' }))
const velhoLd = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === MOD ? ANTES : t) })

const linhas = (ld) => {
  const T = ld('@/' + MOD), A = ld('@/lib/cinematic/sceneStyle.ts')
  const foto = A.deriveStyleAnchor('photorealistic documentary')
  return Object.fromEntries(TODAS.map((b) => [b, T.linhaDeEstilo({ tipo: 'animal', nucleo: b, canonica: `a ${b}` }, foto)]))
}
const fichas = (ld) => {
  const T = ld('@/' + MOD), A = ld('@/lib/cinematic/sceneStyle.ts')
  const foto = A.deriveStyleAnchor('photorealistic documentary', undefined, 'photoreal')
  return ['dog', 'cat'].map((e) => T.travarEstiloDaFicha({ nome: 'Barnaby', nucleo: e, tipo: 'animal', canonica: `Barnaby, a friendly ${e} with true ${e} anatomy`, origem: 'deterministica', protagonista: true, genero: null }, foto, `Barnaby the ${e} chases a ball.`).canonica)
}
const velhas = linhas(velhoLd), fichasVelhas = fichas(velhoLd)

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const l = linhas(ld)
  for (const [b, cob] of Object.entries(TREZE)) ok(l[b] === `a real living ${b} filmed in photorealistic live action, ${cob} and true-to-life ${b} size and proportions`, `D1 ${b}: ${l[b]}`)
  for (const b of [...ANTIGAS, ...MAMIFEROS]) ok(l[b] === velhas[b], `D2/D3 ${b} mudou: ${l[b]}`)
  for (const b of MAMIFEROS) ok(/, natural fur and/.test(l[b]), `D3 ${b} sem pelo: ${l[b]}`)
  const fs2 = fichas(ld)
  ok(fs2[0] === fichasVelhas[0] && fs2[1] === fichasVelhas[1], `D3 a ficha do cachorro ou do gato mudou: ${fs2.join(' | ')}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · D1-D3 passam na ponta')
{ // D4
  const l = linhas(carrega((s) => s.replace('export const COBERTURA_DE_TODO_GRUPO_0312: boolean = true', 'export const COBERTURA_DE_TODO_GRUPO_0312: boolean = false')))
  for (const b of TODAS) if (l[b] !== velhas[b]) { console.error(`FAIL D4 chave desligada não é a d28f26db6 em ${b}: ${l[b]}`); process.exit(1) }
  if (!/natural fur/.test(l.salmon)) { console.error('FAIL D4 desligada, o salmão deveria voltar a natural fur'); process.exit(1) }
  console.log('ok · D4 chave desligada = d28f26db6 byte a byte (as 13 voltam a natural fur)')
}
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', (s) => s.replace('export const COBERTURA_DE_TODO_GRUPO_0312: boolean = true', 'export const COBERTURA_DE_TODO_GRUPO_0312: boolean = false')],
  ['o portão "só onde era pelo" sai', (s) => s.replace("(coberturaAntiga0212 === 'natural fur' ? coberturaDosOutrosGrupos0312(esp) : null)", 'coberturaDosOutrosGrupos0312(esp)')],
  ['o peixe sai', (s) => s.replace("  if (PEIXE_0312_RE.test(esp)) return 'natural wet scales and fins'\n", '')],
  ['o inseto sai', (s) => s.replace("  if (ARANHA_0312_RE.test(esp) || INSETO_0312_RE.test(esp)) return 'natural hard exoskeleton'\n", '')],
  ['o louva-a-deus volta ao pelo (N3-h)', (s) => s.replace('export const LOUVA_A_DEUS_EXOESQUELETO_0412: boolean = true', 'export const LOUVA_A_DEUS_EXOESQUELETO_0412: boolean = false')],
  ['a enguia vira escama', (s) => s.replace("  if (/\\beels?\\b/.test(esp)) return 'natural smooth wet skin and fins' // a enguia não tem escama à vista\n", '')],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 6 mutantes mortos')
process.exit(0)
