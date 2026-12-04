// KINEO-PELO-FORA-DO-INGLES-0312 [CEO 03/12, N3-b; revisão Gemini do Pedido BA d28f26db6, ressalva 2b] — guardião.
// O N2-b só lia inglês e a tabela fixa de nomes: "Soraia Mendes, journalist" (nome fora da tabela, genero null, trench coat) e "Kailani Rocha,
// uma mulher jovem na chuva" (descrição só em português) ainda iam ao motor com "clean-shaven".
//  B1 · Soraia Mendes (os casos do Gemini) → sem "clean-shaven"; as outras âncoras iguais.
//  B2 · Kailani Rocha em português → sem pelo facial (até bigode lido, como a mulher dita em inglês).
//  B3 · criança dita em português e espanhol ("um menino de 9 anos", "una niña de diez años") → sem pelo facial.
//  R1 · nome de homem em -a fora da tabela (Luca, Joshua, Nikita, Akira) e nome sem -a (Marcus, Alex) seguem "clean-shaven".
//  R2 · barba VISTA na folha de nome em -a fora da tabela fica (só o "clean-shaven" sai). R3 · genero 'man' vence. R4 · homem com barba pedida igual.
//  R5 · chave desligada = byte a byte o N2-b (git show d28f26db6).
// Mutantes: chave desligada; sem o português da mulher; sem o português da criança; sem o nome em -a; lista de homens em -a vazia; o nome tira a barba vista.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/elencoTrava.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const LINHA = 'a real person filmed in photorealistic live action, natural skin texture and real fabric clothing'
const ficha = (nome, desc, genero = null) => ({ nome, nucleo: nome.split(' ').pop(), tipo: 'humano', canonica: `${nome}, ${desc}; ${LINHA}`, origem: 'autor', protagonista: true, genero })
const leitura = (o) => JSON.stringify({ age_range: '', hair: '', facial_hair: '', skin_tone: '', clothing: '', coat: '', size: '', ...o })
const CASOS = [
  ['Soraia Mendes', 'journalist', { age_range: '30-40', hair: 'dark bob', facial_hair: 'none', skin_tone: 'olive', clothing: 'trench coat' }],
  ['Kailani Rocha', 'uma mulher jovem na chuva', { age_range: '20-30', hair: 'long black', facial_hair: 'none', skin_tone: 'tan' }],
  ['Kailani Rocha', 'uma mulher jovem', { age_range: '20-30', hair: 'long black', facial_hair: 'thin moustache' }],
  ['Tomás Rocha', 'um menino de 9 anos', { age_range: '25-35', hair: 'short brown', facial_hair: 'none' }],
  ['Kemal', 'una niña de diez años', { age_range: '20-30', facial_hair: 'none' }],
  ['Luca Bianchi', 'journalist', { age_range: '30-40', hair: 'short dark', facial_hair: 'none' }],
  ['Joshua Kim', 'teacher', { age_range: '30-40', facial_hair: 'none' }],
  ['Nikita Orlov', 'engineer', { age_range: '30-40', facial_hair: 'none' }],
  ['Akira Sato', 'photographer', { age_range: '30-40', facial_hair: 'none' }],
  ['Marcus Reed', 'journalist', { age_range: '40-50', facial_hair: 'none' }],
  ['Soraia Mendes', 'journalist', { age_range: '30-40', facial_hair: 'short stubble' }],
  ['Paola Ricci', 'the captain', { age_range: '40-50', facial_hair: 'none' }, 'man'],
  ['Marcus Reed', 'a fisherman with a thick red beard', { age_range: '40-50', hair: 'red', facial_hair: 'thick red beard' }],
]
const ancoras = (T, [nome, desc, l, g]) => T.fichaComAncoras(ficha(nome, desc, g ?? null), T.lerAncoras(leitura(l))).canonica.split('; ')[1]

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const T = ld('@/' + MOD)
  const [soraia, kailani, kailaniBigode, tomas, nina, luca, joshua, nikita, akira, marcus, soraiaBarba, paolaHomem, marcusBarba] = CASOS.map((c) => ancoras(T, c))
  ok(soraia === 'appearance anchors: 30-40, dark bob, olive skin, wearing trench coat', `B1 Soraia: ${soraia}`)
  ok(kailani === 'appearance anchors: 20-30, long black, tan skin' && kailaniBigode === 'appearance anchors: 20-30, long black', `B2 Kailani em português: ${kailani} | ${kailaniBigode}`)
  ok(!/clean-shaven|facial hair/.test(tomas) && !/clean-shaven/.test(nina), `B3 criança em português/espanhol: ${tomas} | ${nina}`)
  for (const [r, s] of [['Luca', luca], ['Joshua', joshua], ['Nikita', nikita], ['Akira', akira], ['Marcus', marcus]]) ok(/clean-shaven/.test(s), `R1 ${r} perdeu o clean-shaven: ${s}`)
  ok(soraiaBarba.includes('facial hair: short stubble'), `R2 a barba vista sumiu: ${soraiaBarba}`)
  ok(/clean-shaven/.test(paolaHomem), `R3 genero man perdeu o clean-shaven: ${paolaHomem}`)
  ok(marcusBarba.includes('facial hair: thick red beard'), `R4 a barba pedida sumiu: ${marcusBarba}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · B1-B3 e R1-R4 passam na ponta')
{ // R5
  const off = carrega((s) => s.replace('export const PELO_FORA_DO_INGLES_0312: boolean = true', 'export const PELO_FORA_DO_INGLES_0312: boolean = false'))('@/' + MOD)
  const ANTES = lf(execFileSync('git', ['show', `d28f26db6:${MOD}`], { encoding: 'utf8' }))
  const velho = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === MOD ? ANTES : t) })('@/' + MOD)
  for (const c of CASOS) if (ancoras(off, c) !== ancoras(velho, c)) { console.error(`FAIL R5 chave desligada não é a d28f26db6 em ${c[0]}: ${ancoras(off, c)}`); process.exit(1) }
  if (!/clean-shaven/.test(ancoras(off, CASOS[0]))) { console.error('FAIL R5 desligada, a Soraia deveria voltar com clean-shaven'); process.exit(1) }
  console.log('ok · R5 chave desligada = d28f26db6 byte a byte (a Soraia volta com clean-shaven)')
}
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', (s) => s.replace('export const PELO_FORA_DO_INGLES_0312: boolean = true', 'export const PELO_FORA_DO_INGLES_0312: boolean = false')],
  ['sem o português da mulher', (s) => s.replace(' || (PELO_FORA_DO_INGLES_0312 && MULHER_PT_ES_0312_RE.test(desc))', '')],
  ['sem o português da criança', (s) => s.replace(' || (PELO_FORA_DO_INGLES_0312 && CRIANCA_PT_ES_0312_RE.test(desc))', '')],
  ['sem o nome em -a', (s) => s.replace('return crianca || mulher || vestidoDeMulher || nomeFeminino ?', 'return crianca || mulher || vestidoDeMulher ?')],
  ['lista de homens em -a vazia', (s) => s.replace("const HOMENS_EM_A_0312 = new Set(['luca',", "const HOMENS_EM_A_0312 = new Set(['xxluca',").replace("'nikita', ", '').replace("'joshua', ", '').replace("'akira', ", '')],
  ['o nome tira a barba vista', (s) => s.replace("nome === null && a.barba === 'clean-shaven' && nomeEmAFeminino0312(f.nome)", 'nome === null && nomeEmAFeminino0312(f.nome)')],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 6 mutantes mortos')
process.exit(0)
