// KINEO-ANATOMIA-PELA-ESPECIE-0312 [CEO 03/12, N2-d; MOTORES-NOTA-8-0312, acréscimo de 03/12 19:38] — guardião.
// Ensaio de 03/12: a tartaruga "Milo" foi ao motor com pelo, orelhas e patas. Causa: o bicho do conto infantil (seresFieis.descricaoFielDoSer)
// levava "(the real ears, snout, paws and tail of a <espécie>)" para TODA espécie; no filme fotorreal, a tartaruga recebia só "natural skin
// texture" (sem casco) e réptil/ave fora da lista antiga caíam em "natural fur".
//  D1 · Milo, tartaruga do conto infantil → casco e escama; nada de orelha, focinho, pata ou pelo.
//  D2 · ave (puffin), peixe, cobra, abelha, polvo no conto infantil → as partes do grupo; nenhuma orelha/pata de mamífero.
//  D3 · mamífero (raposa, cão) e espécie desconhecida → byte a byte o texto de antes.
//  D4 · fotorreal (linhaDeEstilo): tartaruga com "natural hard shell" (e a "natural skin texture" de antes); crocodilo e iguana com escama, não pelo;
//       puffin e flamingo com pena, não pelo; cão com pelo, coruja com pena, camarão com casca (não regressão do N1).
//  D5 · a ficha real do ensaio ("Milo, a young turtle with realistic turtle anatomy and natural colours") travada no filme fotorreal leva o casco.
//  D6 · chave desligada = byte a byte o de antes nas duas pontas.
// Mutantes: chave desligada; o conto infantil volta ao texto de mamífero; o casco sai das duas listas; a cobertura nova sai; a ave sai.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const SF = 'lib/cinematic/seresFieis.ts', ET = 'lib/cinematic/elencoTrava.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (trocas = {}) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (trocas[r] ? trocas[r](lf(text)) : text) })
const MAMIFERO_RE = /\b(?:ears?|snout|paws?|fur|furry)\b/

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const S = ld('@/' + SF), T = ld('@/' + ET), A = ld('@/lib/cinematic/sceneStyle.ts')
  const ser = (nome, especie) => S.descricaoFielDoSer({ nome, tipo: 'animal', especie, corDita: null, corSorteada: 'sky blue', pequeno: true, infantil: true })
  // D1
  const milo = ser('Milo', 'turtle')
  ok(/domed hard shell/.test(milo) && /scaly/.test(milo) && !MAMIFERO_RE.test(milo), `D1 a tartaruga do conto infantil: ${milo}`)
  // D2
  for (const [esp, re] of [['puffin', /beak, feathers, wings/], ['goldfish', /scales, fins, gills/], ['snake', /legless scaly body/], ['bee', /six thin legs, wings/], ['octopus', /tentacles/], ['frog', /webbed feet/], ['crab', /jointed legs and claws/]]) {
    const d = ser('Pip', esp)
    ok(re.test(d) && !MAMIFERO_RE.test(d), `D2 ${esp}: ${d}`)
  }
  // D3
  ok(ser('Rusty', 'fox') === `Rusty, a small sky blue fox with true fox anatomy (the real ears, snout, paws and tail of a fox), ${S.ESTILO_INFANTIL}`, `D3 a raposa mudou: ${ser('Rusty', 'fox')}`)
  ok(ser('Zib', 'wombat').includes('(the real ears, snout, paws and tail of a wombat)'), 'D3 a espécie fora das listas mudou')
  // D4
  const foto = A.deriveStyleAnchor('photorealistic documentary')
  const linha = (b) => T.linhaDeEstilo({ tipo: 'animal', nucleo: b, canonica: `a ${b}` }, foto)
  ok(/natural hard shell, natural skin texture and/.test(linha('turtle')) && !/fur/.test(linha('turtle')), `D4 tartaruga: ${linha('turtle')}`)
  for (const b of ['crocodile', 'iguana', 'chameleon', 'python']) ok(/natural scaly skin/.test(linha(b)) && !/fur/.test(linha(b)), `D4 ${b}: ${linha(b)}`)
  for (const b of ['puffin', 'flamingo', 'sparrow']) ok(/natural feathers/.test(linha(b)) && !/fur/.test(linha(b)), `D4 ${b}: ${linha(b)}`)
  ok(/, natural fur and/.test(linha('dog')) && /, natural feathers and/.test(linha('owl')) && /natural hard shell and/.test(linha('shrimp')) && /, natural skin texture and/.test(linha('octopus')), 'D4 não regressão: cão, coruja, camarão, polvo')
  // D5 — a ficha real do ensaio
  const real = T.travarEstiloDaFicha({ nome: 'Milo', nucleo: 'Milo', tipo: 'animal', canonica: 'Milo, a young turtle with realistic turtle anatomy and natural colours', origem: 'deterministica', protagonista: true, genero: null }, foto, 'Milo the little turtle sees snow for the first time.').canonica
  ok(/natural hard shell/.test(real) && !MAMIFERO_RE.test(real), `D5 a ficha real do ensaio: ${real}`)
  return f
}
const base = checagens(carrega())
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · D1-D5 passam na ponta')
{ // D6
  const ld = carrega({ [SF]: (s) => s.replace('export const ANATOMIA_PELA_ESPECIE_0312: boolean = true', 'export const ANATOMIA_PELA_ESPECIE_0312: boolean = false') })
  const S = ld('@/' + SF), T = ld('@/' + ET), A = ld('@/lib/cinematic/sceneStyle.ts')
  const milo = S.descricaoFielDoSer({ nome: 'Milo', tipo: 'animal', especie: 'turtle', corDita: null, corSorteada: 'sky blue', pequeno: true, infantil: true })
  const l = T.linhaDeEstilo({ tipo: 'animal', nucleo: 'turtle', canonica: 'a turtle' }, A.deriveStyleAnchor('photorealistic documentary'))
  const lc = T.linhaDeEstilo({ tipo: 'animal', nucleo: 'crocodile', canonica: 'a crocodile' }, A.deriveStyleAnchor('photorealistic documentary'))
  if (milo !== `Milo, a small sky blue turtle with true turtle anatomy (the real ears, snout, paws and tail of a turtle), ${S.ESTILO_INFANTIL}` || !l.includes(', natural skin texture and') || l.includes('shell') || !lc.includes('natural fur')) { console.error(`FAIL D6 a chave desligada não é o de antes: ${milo} | ${l} | ${lc}`); process.exit(1) }
  console.log('ok · D6 chave desligada = o de antes (a tartaruga com orelhas, o crocodilo com pelo)')
}
let vivos = 0
for (const [nome, trocas] of [
  ['a chave desligada', { [SF]: (s) => s.replace('export const ANATOMIA_PELA_ESPECIE_0312: boolean = true', 'export const ANATOMIA_PELA_ESPECIE_0312: boolean = false') }],
  ['o conto infantil volta ao mamífero', { [SF]: (s) => s.replace('(the real ${partesDaEspecie0312(esp)} of a ${esp})', '(the real ears, snout, paws and tail of a ${esp})') }],
  ['o casco sai das listas', { [SF]: (s) => s.replace('export const CASCO_0312_RE = /\\b(?:turtles?|tortoises?|terrapins?)\\b/', 'export const CASCO_0312_RE = /\\b(?:xxturtle)\\b/') }],
  ['a cobertura nova sai', { [ET]: (s) => s.replace('const cobertura = coberturaPelaEspecie0312(esp) ?? coberturaDe0212', 'const cobertura = coberturaDe0212') }],
  ['a ave sai da cobertura', { [ET]: (s) => s.replace("  if (AVE_0312_RE.test(esp)) return 'natural feathers'\n", '') }],
]) {
  const [k, troca] = Object.entries(trocas)[0]
  const src = lf(fs.readFileSync(k, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(trocas)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 5 mutantes mortos')
process.exit(0)
