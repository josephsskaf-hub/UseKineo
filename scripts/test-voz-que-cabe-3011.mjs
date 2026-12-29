// KINEO-VOZ-QUE-CABE-3011 [CEO 30/11, opção A] — guardião. A voz curta (11,3 a 14,0 s para 15 s) reprovava o ensaio e deixava o fim mudo.
//  V1 · voz abaixo de 95% do alvo desacelera, nunca abaixo de 0,85; a fala estimada na velocidade nova cresce.
//  V2 · voz que já cobre 95% (ou mais) não muda: o MESMO objeto, byte a byte.
//  V3 · o fator assinado (speed_factor) acompanha a velocidade, e o /api/compose (vozAssinadaDoClaim) recebe a velocidade mais lenta.
//  V4 · a rota só desacelera com o interruptor + conta exata + pedido explícito, e a régua do ensaio (narrationRate) usa a voz nova.
// Mutantes: sem o piso; sem a cobertura (desacelera voz longa); o fator sem acompanhar; a rota sem o pedido explícito.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

// KINEO-VIRAR-PACOTE2-3011 [dono 30/11 "Videos ficaram perfeitos"] — a porta da rota avaliada nos casos: 'all' = cliente entra, casa só com o pedido;
// 'internal' = só a casa com o pedido; 'off' = ninguém. A expressão sai da própria linha da rota e roda com contas e pedidos de mentira.
function portaDaRota(rota, re) {
  const m = re.exec(rota)
  if (!m) return null
  const expr = m[1].replace(/ as \{[^}]*\}/g, '')
  return (casa, pedido) => new Function('isDryRunAccount', 'user', 'direcaoPedida3011', 'body', `return (${expr})`)(() => casa, { email: 'x' }, pedido, { direcao_3011: pedido, dry_run: false })
}
const CASOS_DA_PORTA = [['all', false, false, true], ['all', false, true, true], ['all', true, false, false], ['all', true, true, true], ['internal', false, false, false], ['internal', false, true, false], ['internal', true, false, false], ['internal', true, true, true], ['off', false, true, false], ['off', true, true, false]]

const MOD = 'lib/vozQueCabe3011.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (troca) => { const ld = createOfflineLoader({ evaluationTimeoutMs: 120000, source: (rel, text) => (troca && rel === MOD ? troca(lf(text)) : text) }); return { V: ld('@/' + MOD), C: ld('@/lib/vozDoFilmeCurto.ts') } }
const VOZ = { id: 'documentary', voice: 'echo', defaultSpeed: 0.96, speedFactor: 1, vertical: 'history' }
const fala = (segundosA096) => (v) => segundosA096 * 0.96 / v // a fala cresce quando a velocidade cai
function checagens({ V, C }, rota) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  // V1
  const lenta = V.vozQueCabe(VOZ, fala(12.4), 15)
  ok(lenta !== VOZ && lenta.defaultSpeed < 0.96 && lenta.defaultSpeed >= 0.85, `V1 a voz de 12,4 s não desacelerou dentro do piso: ${lenta.defaultSpeed}`)
  ok(fala(12.4)(lenta.defaultSpeed) > 12.4, 'V1 a fala não cresceu')
  const quase = V.vozQueCabe(VOZ, fala(13.8), 15)
  ok(quase.defaultSpeed > 0.85 && fala(13.8)(quase.defaultSpeed) >= 14.25 - 0.2, `V1 voz quase no alvo deveria desacelerar pouco: ${quase.defaultSpeed}`)
  ok(V.vozQueCabe(VOZ, fala(8), 15).defaultSpeed === 0.85, 'V1 o piso de 0,85 não segurou a voz muito curta')
  // V2
  for (const d of [14.25, 15, 16.9]) ok(V.vozQueCabe(VOZ, fala(d), 15) === VOZ, `V2 a voz de ${d} s mudou`)
  ok(V.vozQueCabe(VOZ, () => NaN, 15) === VOZ && V.vozQueCabe(VOZ, fala(12), 0) === VOZ, 'V2 estimativa ou alvo inválido mudou a voz')
  // V3
  ok(Math.abs(lenta.speedFactor - lenta.defaultSpeed / VOZ.defaultSpeed) < 0.001, `V3 o fator não acompanhou: ${lenta.speedFactor}`)
  const compose = C.vozAssinadaDoClaim({ narration_voice: C.campoDaVozAssinada(lenta) })
  ok(compose && typeof compose.speed === 'number' && compose.speed < 1 && compose.speed >= 0.7, `V3 o compose não recebe a velocidade mais lenta: ${JSON.stringify(compose)}`)
  ok(C.vozAssinadaDoClaim({ narration_voice: C.campoDaVozAssinada({ ...VOZ, vertical: 'history' }) }).speed === undefined, 'V3 a voz sem mudança deveria seguir sem velocidade no compose (hoje)')
  // V4
  { const porta = portaDaRota(rota, /const vozCurta = vozBase && vozQueCabeLigada\(VOZ_QUE_CABE_3011, isDryRunAccount\(user\.email\)\) && (\(!isDryRunAccount\(user\.email\) \|\| body\.dry_run === true \|\| \(body as \{ direcao_3011\?: unknown \}\)\.direcao_3011 === true\)) \/\//u)
    ok(!!porta && rota.includes('const vozBase = vozCurtaBase3011(generoPedido0112)'), 'V4 a porta da rota mudou de forma')
    if (porta) for (const [modo, casa, pedido, esperado] of CASOS_DA_PORTA) ok((V.vozQueCabeLigada(modo, casa) && porta(casa, pedido)) === esperado, `V4 porta: modo ${modo}, casa ${casa}, pedido ${pedido} → esperado ${esperado}`) }
  ok(rota.indexOf('const vozCurta = vozBase') < rota.indexOf('const narrationRate = speechRateFor('), 'V4 a régua do ensaio precisa vir depois da voz nova')
  ok(V.VOZ_QUE_CABE_3011 === 'all' && !V.vozQueCabeLigada('internal', false) && !V.vozQueCabeLigada('off', true), 'V4 interruptor')
  return f
}
const rota = fs.readFileSync(ROTA, 'utf8')
const base = checagens(carrega(null), rota)
if (base.length) { console.error('FAIL\n' + base.join('\n')); process.exit(1) }
console.log('ok · V1-V4 passam na ponta')
const MUT = [
  ['sem o piso', (s) => s.replace('Math.max(PISO_DA_VOZ_3011, Math.floor(', 'Math.max(0, Math.floor(')],
  ['sem a cobertura (as duas travas: a conta e o não acelerar)', (s) => s.replace('|| d0 >= minimo)', ')').replace('if (novo >= voz.defaultSpeed) return voz', '')],
  ['o fator sem acompanhar', (s) => s.replace('speedFactor: Math.round((voz.speedFactor * novo / voz.defaultSpeed) * 10_000) / 10_000', 'speedFactor: voz.speedFactor')],
]
let vivos = 0
for (const [nome, troca] of MUT) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!checagens(carrega(troca), rota).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}
{ const m = rota.replace('(!isDryRunAccount(user.email) || body.dry_run === true || (body as { direcao_3011?: unknown }).direcao_3011 === true) // KINEO-VIRAR-PACOTE2-3011', '(true) // KINEO-VIRAR-PACOTE2-3011')
  if (m === rota || !checagens(carrega(null), m).length) { console.error('MUTANTE VIVO: rota sem o pedido explícito'); vivos++ } else console.log('morto · rota sem o pedido explícito') }
{ const m = rota.replace('const vozBase = vozCurtaBase3011(generoPedido0112)', "const vozBase = vozCurtaBase3011('male')")
  if (m === rota || !checagens(carrega(null), m).some(x => x.includes('V4'))) { console.error('MUTANTE VIVO: voz masculina fixa'); vivos++ } else console.log('morto · voz masculina fixa') }
if (vivos) { console.error(`FAIL · ${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS · ${MUT.length + 2} mutantes mortos`)
process.exit(0)
