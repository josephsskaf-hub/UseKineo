// KINEO-PELO-SO-EM-HOMEM-0312 [CEO 03/12, N2-b; MOTORES-NOTA-8-0312, acréscimo de 03/12 19:38] — guardião.
// Os 2 filmes de teste do Gemini Omni de 03/12 levaram ao motor fichas de mulher com "clean-shaven" (textos reais dos eventos
// cinematic_dispatch_result de 03/12 22:09 e 22:11 UTC): a leitura da folha devolve facial_hair "none" e a ficha escrevia "clean-shaven" para todos.
//  B1 · Elena Ward, Captain (ficha real, genero null; vestido e cabelo lidos da folha) → sem "clean-shaven"; o resto das âncoras fica.
//  B2 · Margaret Hale, engineer (ficha real; sem roupa lida) → sem "clean-shaven" pelo nome feminino.
//  B3 · mulher dita na descrição, nome fora da tabela → sai todo pelo facial (até bigode lido).
//  B4 · criança (9yo; idade lida 8-10) → sai o pelo facial.
//  B5 · nome fora da tabela, sem palavra de gênero, de vestido → sai o "clean-shaven".
//  R1-R5 · não regressão: Tom Reyes (nome de homem) e homem sem nome na tabela seguem "clean-shaven"; bigode lido de quem não se sabe o gênero fica;
//          genero 'man' vence nome feminino; bicho igual; a chave desligada = byte a byte o de antes.
// Mutantes: a chave desligada; fichaComAncoras sem a chamada; sem o nome; sem a roupa; sem a criança.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/elencoTrava.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const LINHA = 'a real person filmed in photorealistic live action, natural skin texture and real fabric clothing'
const ficha = (nome, desc, genero = null) => ({ nome, nucleo: nome.split(' ').pop(), tipo: 'humano', canonica: `${nome}, ${desc}; ${LINHA}`, origem: 'autor', protagonista: true, genero })
const leitura = (o) => JSON.stringify({ age_range: '', hair: '', facial_hair: '', skin_tone: '', clothing: '', coat: '', size: '', ...o })

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const T = ld('@/' + MOD)
  const com = (fi, o) => T.fichaComAncoras(fi, T.lerAncoras(leitura(o))).canonica
  // B1 — o texto real da Elena
  const elena = com(ficha('Elena Ward', 'Captain, exactly as the author wrote'), { age_range: '20-30', hair: 'wavy blonde', facial_hair: 'none', skin_tone: 'fair', clothing: 'long olive dress with lace' })
  ok(!/clean-shaven|facial hair/.test(elena), `B1 a Elena saiu com pelo facial: ${elena}`)
  ok(elena.includes('appearance anchors: 20-30, wavy blonde, fair skin, wearing long olive dress with lace'), `B1 as outras âncoras mudaram: ${elena}`)
  // B2 — a Margaret, só pelo nome
  const margaret = com(ficha('Margaret Hale', 'engineer, exactly as the author wrote'), { age_range: '20-30', hair: 'medium brown, wavy', facial_hair: 'none', skin_tone: 'fair' })
  ok(!/clean-shaven/.test(margaret) && margaret.includes('appearance anchors: 20-30, medium brown, wavy, fair skin'), `B2 a Margaret: ${margaret}`)
  // B3 — mulher dita na descrição
  const zuri = com(ficha('Zuri Okafor', 'a young woman with a red scarf'), { age_range: '25-35', hair: 'short black curls', facial_hair: 'thin moustache', skin_tone: 'dark' })
  ok(!/clean-shaven|facial hair|moustache/.test(zuri), `B3 a mulher dita ficou com pelo facial: ${zuri}`)
  // B4 — criança
  const aaron = com(ficha('Aaron', '9yo, exactly as the author wrote'), { age_range: '8-10', hair: 'short dark brown', facial_hair: 'none', skin_tone: 'light', clothing: 'yellow t-shirt' })
  ok(!/clean-shaven/.test(aaron) && aaron.includes('wearing yellow t-shirt'), `B4 a criança: ${aaron}`)
  const crianca2 = com(ficha('Kemal Arslan', 'a curious kid, exactly as the author wrote'), { age_range: '20-30', hair: 'brown', facial_hair: 'none' })
  ok(!/clean-shaven/.test(crianca2), `B4 "kid" na descrição: ${crianca2}`)
  // B5 — gênero desconhecido, de vestido
  const kai = com(ficha('Kai Moreno', 'the pilot, exactly as the author wrote'), { age_range: '30-40', hair: 'long dark braids', facial_hair: 'none', clothing: 'blue flight dress' })
  ok(!/clean-shaven/.test(kai), `B5 de vestido e tranças: ${kai}`)
  // R1 — homem pelo nome
  const tom = com(ficha('Tom Reyes', 'young, exactly as the author wrote'), { age_range: 'young adult', hair: 'short dark brown', facial_hair: 'none', skin_tone: 'light', clothing: 'slim suit with skinny tie' })
  ok(tom.includes('appearance anchors: young adult, short dark brown, clean-shaven, light skin, wearing slim suit with skinny tie'), `R1 o Tom Reyes perdeu o clean-shaven: ${tom}`)
  // R2 — homem fora da tabela, de terno
  const vin = com(ficha('Vincenzo Peruggia', 'an Italian handyman'), { age_range: '30-40', hair: 'short dark hair', facial_hair: 'none', skin_tone: 'light', clothing: 'suit' })
  ok(vin.includes('30-40, short dark hair, clean-shaven, light skin, wearing suit'), `R2 o homem fora da tabela perdeu o clean-shaven: ${vin}`)
  // R3 — bigode lido de quem não se sabe o gênero
  const big = com(ficha('Vincenzo Peruggia', 'the thief'), { age_range: '30-40', hair: 'short dark hair', facial_hair: 'thick dark moustache' })
  ok(big.includes('facial hair: thick dark moustache'), `R3 o bigode lido sumiu: ${big}`)
  // R4 — genero 'man' vence o nome
  const ana = com(ficha('Ana Lima', 'the captain', 'man'), { age_range: '40-50', hair: 'grey', facial_hair: 'none' })
  ok(/clean-shaven/.test(ana), `R4 genero man com nome feminino perdeu o clean-shaven: ${ana}`)
  // R7 — homem pelo nome com coque lido da folha segue "clean-shaven"
  const cook = com(ficha('James Cook', 'the navigator, exactly as the author wrote'), { age_range: '40-50', hair: 'long grey hair tied in a bun', facial_hair: 'none', clothing: 'naval coat' })
  ok(/clean-shaven/.test(cook), `R7 homem pelo nome, de coque, perdeu o clean-shaven: ${cook}`)
  // R5 — bicho
  const cao = T.fichaComAncoras({ nome: 'Rex', nucleo: 'dog', tipo: 'animal', canonica: 'Rex, a dog; a real living dog', origem: 'autor', protagonista: true, genero: null }, T.lerAncoras(leitura({ coat: 'golden', size: 'medium dog', facial_hair: 'none' })))
  ok(cao.canonica === 'Rex, a dog; appearance anchors: medium dog, golden coat; a real living dog', `R5 o bicho mudou: ${cao.canonica}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · B1-B5 e R1-R5 passam na ponta')
// R6 — chave desligada = o de antes (Elena volta com clean-shaven)
{
  const T = carrega((s) => s.replace('export const PELO_SO_EM_HOMEM_0312: boolean = true', 'export const PELO_SO_EM_HOMEM_0312: boolean = false'))('@/' + MOD)
  const c = T.fichaComAncoras({ nome: 'Elena Ward', nucleo: 'Ward', tipo: 'humano', canonica: `Elena Ward, Captain, exactly as the author wrote; ${LINHA}`, origem: 'autor', protagonista: true, genero: null }, T.lerAncoras(leitura({ age_range: '20-30', hair: 'wavy blonde', facial_hair: 'none', skin_tone: 'fair', clothing: 'long olive dress with lace' }))).canonica
  if (c !== `Elena Ward, Captain, exactly as the author wrote; appearance anchors: 20-30, wavy blonde, clean-shaven, fair skin, wearing long olive dress with lace; ${LINHA}`) { console.error('FAIL R6 a chave desligada não é o de antes: ' + c); process.exit(1) }
  console.log('ok · R6 chave desligada = o texto real dos filmes de 03/12')
}
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', (s) => s.replace('export const PELO_SO_EM_HOMEM_0312: boolean = true', 'export const PELO_SO_EM_HOMEM_0312: boolean = false')],
  ['fichaComAncoras sem a chamada', (s) => s.replace('  a = semPeloForaDeHomem0312(f, a) // KINEO-PELO-SO-EM-HOMEM-0312\n', '')],
  ['sem o nome', (s) => s.replace("f.genero === 'woman' || nome === 'woman' || MULHER_0312_RE", "f.genero === 'woman' || MULHER_0312_RE")],
  ['sem a roupa', (s) => s.replace("const vestidoDeMulher = !homem && a.barba === 'clean-shaven' && (", "const vestidoDeMulher = false && (")],
  ['sem a criança', (s) => s.replace('const crianca = idadeDeCrianca0312(a.idade) || CRIANCA_0312_RE.test(desc)', 'const crianca = false')],
  ['homem pelo nome ignorado', (s) => s.replace("const homem = f.genero === 'man' || (f.genero !== 'woman' && nome === 'man')", "const homem = f.genero === 'man'")],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 6 mutantes mortos')
process.exit(0)
