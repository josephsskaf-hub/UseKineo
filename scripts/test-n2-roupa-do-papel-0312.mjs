// KINEO-ROUPA-DO-PAPEL-0312 [CEO 03/12, N2-c; MOTORES-NOTA-8-0312, acréscimo de 03/12 19:38] — guardião.
// Filme de teste de 03/12 (Gemini Omni, Mary Celeste): "Elena Ward, Captain, exactly as the author wrote" sem roupa; a folha saiu de vestido longo
// de renda e a leitura da folha travou "wearing long olive dress with lace" em toda cena. Texto real do evento cinematic_dispatch_result (22:09 UTC).
//  C1 · capitã do navio (ficha real + pedido da Mary Celeste) → "dressed for the role: a ship captain's uniform…" logo depois da descrição,
//       antes da linha fotorreal e da época; com a leitura real da folha, o vestido sai da âncora (e o "clean-shaven" também, N2-b).
//  C2 · astronauta (1969) → traje espacial. C3 · comandante de voo e oficial do exército pelo pedido.
//  C4 · roupa escrita pelo autor vence (nada entra). C5 · papel sem uniforme (engineer) e bicho = nada muda. C6 · idempotente.
//  C7 · o texto curto do motor (promptCurtoDoFilmeKling4, "Identity:") leva o uniforme.
//  C8 · chave desligada = byte a byte o de antes.
// Mutantes: chave desligada; travarEstiloDaFicha sem a roupa; a roupa do autor não vence; a âncora lida não sai; o navio não muda o uniforme.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/elencoTrava.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 120000, source: (r, text) => (troca && r === MOD ? troca(lf(text)) : text) })
const MARY = 'In 1872, Captain Elena Ward steps onto the deck of the ghostly ship Mary Celeste, shrouded in thick fog. The crew is gone. She whispers into the fog: "Where did they go?"'
const LUA = 'July 1969: astronaut Neil Carter climbs down the ladder of the lunar module onto the grey surface of the Moon.'
const VOO = 'Captain Rosa Diaz walks into the cockpit of the airliner before the night flight from Lisbon.'
const GUERRA = 'In 1916, Captain Hale leads his soldiers through the trench before the battle.'
const ficha = (nome, desc, extra = {}) => ({ nome, nucleo: nome.split(' ').pop(), tipo: 'humano', canonica: `${nome}, ${desc}`, origem: 'autor', protagonista: true, genero: null, ...extra })
const leitura = (o) => JSON.stringify({ age_range: '', hair: '', facial_hair: '', skin_tone: '', clothing: '', coat: '', size: '', ...o })

function checagens(ld) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const T = ld('@/' + MOD), S = ld('@/lib/cinematic/sceneStyle.ts'), Q = ld('@/lib/cinematic/filmQuality.ts')
  const foto = S.deriveStyleAnchor('A sailor on the ghost ship Mary Celeste in 1872, photoreal documentary', undefined, 'photoreal')
  const trava = (fi, pedido) => T.travarEstiloDaFicha(fi, foto, pedido)
  // C1
  const elena = trava(ficha('Elena Ward', 'Captain, exactly as the author wrote'), MARY)
  ok(/^Elena Ward, Captain, exactly as the author wrote; dressed for the role: a ship captain's uniform, a dark double-breasted coat with brass buttons and a peaked captain's cap; a real person filmed in photorealistic live action/.test(elena.canonica), `C1 a capitã sem o uniforme logo depois da descrição: ${elena.canonica}`)
  ok(elena.canonica.includes('period look: a person of 1872'), `C1 a época da ficha sumiu: ${elena.canonica}`)
  const lida = T.fichaComAncoras(elena, T.lerAncoras(leitura({ age_range: '20-30', hair: 'wavy blonde', facial_hair: 'none', skin_tone: 'fair', clothing: 'long olive dress with lace' }))).canonica
  ok(!/dress with lace|wearing long olive/.test(lida) && lida.includes('appearance anchors: 20-30, wavy blonde, fair skin') && lida.includes('dressed for the role: a ship captain\'s uniform'), `C1 com a leitura real da folha: ${lida}`)
  // C2
  const neil = trava(ficha('Neil Carter', 'astronaut, exactly as the author wrote'), LUA)
  ok(neil.canonica.includes('dressed for the role: a white astronaut spacesuit with mission patches'), `C2 o astronauta: ${neil.canonica}`)
  // C3
  ok(trava(ficha('Rosa Diaz', 'Captain, exactly as the author wrote'), VOO).canonica.includes('an airline captain\'s uniform'), 'C3 a comandante de voo')
  ok(trava(ficha('Hale', 'Captain, exactly as the author wrote'), GUERRA).canonica.includes('an army officer\'s uniform'), 'C3 o capitão do exército')
  // C4
  const autor = trava(ficha('Elena Ward', 'a captain in a red velvet gown, exactly as the author wrote'), MARY)
  ok(!autor.canonica.includes('dressed for the role'), `C4 a roupa do autor não venceu: ${autor.canonica}`)
  // C5
  const eng = trava(ficha('Margaret Hale', 'engineer, exactly as the author wrote'), LUA)
  ok(!eng.canonica.includes('dressed for the role'), `C5 engineer ganhou roupa: ${eng.canonica}`)
  const cao = T.fichaComRoupaDoPapel0312({ nome: 'Captain', nucleo: 'dog', tipo: 'animal', canonica: 'Captain, a sea captain dog', origem: 'autor', protagonista: true, genero: null }, MARY)
  ok(!cao.canonica.includes('dressed for the role'), 'C5 o bicho ganhou uniforme')
  // C6
  ok(trava(elena, MARY).canonica === elena.canonica, 'C6 não é idempotente')
  // C7 — o texto curto do motor
  const cena = `Film visual medium: photorealistic, ultra-detailed. Wide shot. ${foto.suffix ? '' : ''}A weathered captain steps onto the deck of the ghostly ship Mary Celeste, shrouded in thick fog. The same main character appears in this scene, consistent design: ${lida}.`
  const curto = Q.promptCurtoDoFilmeKling4(cena, foto)
  ok(/Identity: [^.]*ship captain's uniform/.test(curto), `C7 o texto curto não leva o uniforme: ${curto}`)
  ok(!/clean-shaven|dress with lace/.test(curto), `C7 o texto curto ainda leva vestido ou clean-shaven: ${curto}`)
  return f
}
const base = checagens(carrega(null))
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · C1-C7 passam na ponta')
{ // C8
  const ld = carrega((s) => s.replace('export const ROUPA_DO_PAPEL_0312: boolean = true', 'export const ROUPA_DO_PAPEL_0312: boolean = false'))
  const T = ld('@/' + MOD), S = ld('@/lib/cinematic/sceneStyle.ts')
  const foto = S.deriveStyleAnchor('A sailor on the ghost ship Mary Celeste in 1872, photoreal documentary', undefined, 'photoreal')
  const c = T.travarEstiloDaFicha(ficha('Elena Ward', 'Captain, exactly as the author wrote'), foto, MARY).canonica
  if (c.includes('dressed for the role') || !c.startsWith('Elena Ward, Captain, exactly as the author wrote; a real person filmed')) { console.error('FAIL C8 a chave desligada não é o de antes: ' + c); process.exit(1) }
  console.log('ok · C8 chave desligada = o de antes')
}
let vivos = 0
for (const [nome, troca] of [
  ['a chave desligada', (s) => s.replace('export const ROUPA_DO_PAPEL_0312: boolean = true', 'export const ROUPA_DO_PAPEL_0312: boolean = false')],
  ['travarEstiloDaFicha sem a roupa', (s) => s.replace('return fichaComRoupaDoPapel0312(travarComEpoca0312(f, style, textoDoPedido), textoDoPedido)', 'return travarComEpoca0312(f, style, textoDoPedido)')],
  ['a roupa do autor não vence', (s) => s.replace('  if (ROUPA_ESCRITA_0312_RE.test(desc)) return null\n', '')],
  ['a âncora lida não sai', (s) => s.replace("f.canonica.includes(MARCA_ROUPA_DO_PAPEL) && a.roupa) {", "false && a.roupa) {")],
  ['o navio não muda o uniforme', (s) => s.replace("ghost ship)\\b/i.test(p) ? 'a ship captain", "ghost ship)\\b/i.test('') ? 'a ship captain")],
]) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca)).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log('PASS · 5 mutantes mortos')
process.exit(0)
