// KINEO-PAPEL-FORA-DO-INGLES-0312 [CEO 03/12, N3-c; revisão Gemini do Pedido BA d28f26db6, ressalva 2c] — guardião.
// PAPEIS_0312 (N2-c) só lia 12 papéis em inglês: "medieval knight", "enfermeira", "bombeiro", "juíza", "cavaleiro medieval" iam à folha sem a roupa.
//  C1 · knight e "medieval knight" → armadura. C2 · enfermeira, bombeiro, juíza, astronauta, capitã (navio em português) → a roupa da tabela.
//  C3 · "Captain" em inglês com o pedido em português (navio fantasma) → uniforme de navio (antes: o genérico).
//  C4 · cavaleiro: com sinal medieval na ficha ou no pedido → armadura; montando na fazenda → nada. "caballero" (senhor) → nada; "caballero andante" → armadura.
//  C5 · armadilhas: juiz de futebol, piloto de Fórmula 1 → nada; piloto de avião → uniforme. C6 · roupa escrita em português vence (enfermeira de vestido azul).
//  C7 · o caminho inteiro (travarEstiloDaFicha) da enfermeira leva "dressed for the role: a nurse's uniform" antes da linha fotorreal.
//  C8 · chave desligada = byte a byte o N2-c (git show d28f26db6). R1 · papel sem uniforme (engineer) e capitão em inglês com pedido em inglês iguais.
// Mutantes: chave desligada; sem o cavaleiro; o cavaleiro sem sinal medieval; sem as pistas do capitão; a roupa em português não vence; sem a exceção do futebol; sem a da corrida.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/elencoTrava.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const ARMADURA = "a knight's steel plate armour with a cloth surcoat"
const NAVIO = "a ship captain's uniform, a dark double-breasted coat with brass buttons and a peaked captain's cap"
const CASOS = [
  ['Aldric', 'knight', 'Sir Aldric kneels before the king.', ARMADURA],
  ['Aldric', 'medieval knight', 'Aldric rides toward the castle.', ARMADURA],
  ['Clara', 'enfermeira', 'Clara cuida dos pacientes no hospital à noite.', "a nurse's uniform"],
  ['João', 'bombeiro', 'João entra no prédio em chamas.', "firefighter turnout gear with reflective stripes and a firefighter's helmet"],
  ['Helena', 'juíza', 'Helena lê a sentença no tribunal.', "a judge's black robe"],
  ['Neil', 'astronauta', 'Neil desce na Lua em 1969.', 'a white astronaut spacesuit with mission patches'],
  ['Elena', 'capitã', 'A capitã Elena pisa no convés do navio fantasma Mary Celeste.', NAVIO],
  ['Elena Ward', 'Captain, exactly as the author wrote', 'A capitã Elena pisa no convés do navio fantasma.', NAVIO],
  ['Pedro', 'cavaleiro medieval', 'Pedro cavalga até a aldeia.', ARMADURA],
  ['Pedro', 'cavaleiro', 'Pedro defende o castelo com sua espada.', ARMADURA],
  ['Pedro', 'cavaleiro', 'Pedro cavalga pela fazenda ao amanhecer.', null],
  ['Diego', 'caballero', 'Diego saluda en la fiesta.', null],
  ['Diego', 'caballero andante', 'Diego cabalga por La Mancha.', ARMADURA],
  ['Rui', 'juiz de futebol', 'Rui apita o jogo no estádio.', null],
  ['Ayrton', 'piloto', 'Ayrton vence a corrida de Fórmula 1 em Interlagos.', null],
  ['Marta', 'piloto', 'Marta pousa o avião na tempestade.', "a pilot's flight uniform"],
  ['Clara', 'enfermeira de vestido azul', 'Clara no hospital.', null],
  ['Sam', 'engineer', 'Sam fixes the engine.', null],
  ['Elena Ward', 'Captain, exactly as the author wrote', 'In 1872, Captain Elena Ward steps onto the deck of the ghost ship Mary Celeste.', NAVIO],
]
const papel = (T, [nome, desc, pedido]) => T.roupaDoPapel0312({ nome, tipo: 'humano', canonica: `${nome}, ${desc}`, origem: 'autor' }, pedido)

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const T = ld('@/' + MOD), S = ld('@/lib/cinematic/sceneStyle.ts')
  for (const c of CASOS) { const r = papel(T, c); ok(r === c[3], `${c[0]} | ${c[1]} | ${c[2]} → ${r} (esperado ${c[3]})`) }
  const foto = S.deriveStyleAnchor('A nurse in a hospital, photoreal documentary', undefined, 'photoreal')
  const clara = T.travarEstiloDaFicha({ nome: 'Clara', nucleo: 'Clara', tipo: 'humano', canonica: 'Clara, enfermeira', origem: 'autor', protagonista: true, genero: null }, foto, 'Clara cuida dos pacientes no hospital à noite.').canonica
  ok(clara.startsWith("Clara, enfermeira; dressed for the role: a nurse's uniform; a real person filmed in photorealistic live action"), `C7 o caminho inteiro: ${clara}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · C1-C7 e R1 passam na ponta')
{ // C8
  const off = carrega((s) => s.replace('export const PAPEL_FORA_DO_INGLES_0312: boolean = true', 'export const PAPEL_FORA_DO_INGLES_0312: boolean = false'))('@/' + MOD)
  const ANTES = lf(execFileSync('git', ['show', `d28f26db6:${MOD}`], { encoding: 'utf8' }))
  const velho = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, t) => (r === MOD ? ANTES : t) })('@/' + MOD)
  for (const c of CASOS) if (papel(off, c) !== papel(velho, c)) { console.error(`FAIL C8 chave desligada não é a d28f26db6: ${c[0]} | ${c[1]} → ${papel(off, c)}`); process.exit(1) }
  if (papel(off, CASOS[2]) !== null) { console.error('FAIL C8 desligada, a enfermeira deveria voltar sem roupa'); process.exit(1) }
  console.log('ok · C8 chave desligada = d28f26db6 byte a byte')
}
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', (s) => s.replace('export const PAPEL_FORA_DO_INGLES_0312: boolean = true', 'export const PAPEL_FORA_DO_INGLES_0312: boolean = false')],
  ['sem o cavaleiro', (s) => s.replace("  { re: /\\bknights?\\b/i, roupa: () => 'a knight\\'s steel plate armour with a cloth surcoat' },\n", '')],
  ['o cavaleiro sem sinal medieval', (s) => s.replace('roupa: (p, d) => MEDIEVAL_0312_RE.test(d) ||', 'roupa: (p, d) => true ||')],
  ['sem as pistas do capitão', (s) => s.replace("const pistas = PAPEL_FORA_DO_INGLES_0312 ? pistasDoCapitao0312(pedido) : ''", "const pistas = ''")],
  ['a roupa em português não vence', (s) => s.replace('  if (PAPEL_FORA_DO_INGLES_0312 && ROUPA_ESCRITA_PT_ES_0312_RE.test(desc)) return null // KINEO-PAPEL-FORA-DO-INGLES-0312\n', '')],
  ['sem a exceção do futebol', (s) => s.replace("roupa: (p, d) => /(?<!\\p{L})(?:futebol|", "roupa: (p, d) => /(?<!\\p{L})(?:xxfutebol|").replace('|torcida|estádio|estadio|gol|golo)(?!', '|xxtorcida)(?!').replace('|soccer|partida|jogo|campo|árbitro|arbitro', '')],
  ['sem a exceção da corrida', (s) => s.replace("roupa: (p, d) => /(?<!\\p{L})(?:de (?:corrida|carro|fórmula|formula|moto|rali|carreras|kart)|race|racing|corrida|carreras|f1|fórmula 1|nascar|rally)(?!\\p{L})/iu.test(`${d} ${p}`) ? null :", 'roupa: () =>')],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 7 mutantes mortos')
process.exit(0)
