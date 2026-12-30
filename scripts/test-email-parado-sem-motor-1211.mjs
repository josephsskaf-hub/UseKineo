// KINEO-EMAIL-PARADO-SEM-MOTOR-1211 — guardião: o e-mail "assinante parado" (vivo: cron diário /api/admin/send-subscriber-idle) não cita
// motor na conta de filmes. Regra do fundador (11/11: "Tira, com certeza" / "Tira também"). Prova: (1) "That's N full AI films, or M
// short 15-second ones." e "That's M short 15-second films." sem "Seedance"; (2) a conta (filmsFor, a tabela real de custo) intocada;
// (3) ASSINANTE-VOLTA-3012 (CEO, 30/12): a lista de novidades SAIU inteira (citava voz, motor e estúdio já trocados) e não volta, nem com outro
// motor no lugar. Rodar: node scripts/test-email-parado-sem-motor-1211.mjs
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const F = 'lib/lifecycle/subscriberIdle.ts'
const SRC = readFileSync(resolve(root, F), 'utf8').replace(/\r\n/g, '\n')

function battery(src) {
  const p = []
  const i = src.indexOf('const filmsLine = films.seedance >= 1')
  if (i < 0) return ['a linha da conta de filmes sumiu']
  const bloco = src.slice(i, src.indexOf('const idleLine', i))
  if (!bloco.includes("? `That's ${films.seedance} full AI film${films.seedance === 1 ? '' : 's'}, or ${films.short} short 15-second ones.`")) p.push('o ramo "full AI films" mudou ou voltou a citar motor')
  if (!bloco.includes(": `That's ${films.short} short 15-second film${films.short === 1 ? '' : 's'}.`")) p.push('o ramo "short 15-second films" mudou ou voltou a citar motor')
  if (/Seedance|MiniMax|Kling|Veo/u.test(bloco.replace(/\/\/[^\n]*/gu, '').replace(/films\.seedance/gu, ''))) p.push('a conta de filmes ainda cita motor')
  if (!src.includes('const films = filmsFor(t.credits, t.regra)')) p.push('a conta de filmes deixou de vir de filmsFor')
  const carta = src.slice(src.indexOf('export function buildEmail')).replace(/\/\/[^\n]*/gu, '')
  if (/What changed|Seedance|MiniMax|Kling|Veo|Omni|Lyria|Nano Banana/u.test(carta.replace(/films\.seedance/gu, ''))) p.push('a carta voltou a listar novidade ou motor')
  return p
}

let failed = 0
const base = battery(SRC)
console.log(base.length === 0 ? 'PASS e-mail "assinante parado": conta de filmes sem motor, conta intocada, sem lista de novidades' : 'FAIL\n  ' + base.join('\n  '))
if (base.length) failed++

const muta = (from, to) => { if (!SRC.includes(from)) throw new Error('mutante sem âncora: ' + from.slice(0, 60)); return SRC.replace(from, to) }
const MUTANTES = [
  ['Seedance volta no ramo longo', muta("full AI film${films.seedance === 1 ? '' : 's'}, or", "full AI film${films.seedance === 1 ? '' : 's'} on Seedance, or")],
  ['Seedance volta no ramo curto', muta("short 15-second film${films.short === 1 ? '' : 's'}.`", "short 15-second Seedance film${films.short === 1 ? '' : 's'}.`")],
  ['conta chumbada', muta('const films = filmsFor(t.credits, t.regra)', 'const films = { seedance: 1, short: 3 }')],
  ['a lista de novidades volta', muta("If something got in your way last time (a render that failed, a result you didn't like, anything), hit reply and tell me. It lands with me, not a bot.\n\nJoseph", "What changed since you were last here:\n- A new voice.\n\nJoseph")],
  ['um motor volta no HTML', muta('It lands with me, not a bot.</p>', 'It lands with me, not a bot.</p>\n  <p>Kling is in.</p>')],
]
let killed = 0
for (const [nome, src] of MUTANTES) {
  let p
  try { p = battery(src) } catch (e) { p = [`lançou: ${e.message}`] }
  if (p.length > 0) killed++
  else { failed++; console.log(`SOBREVIVEU mutante: ${nome}`) }
}
console.log(`mutantes: ${killed}/${MUTANTES.length} mortos`)
if (failed) { console.log('FAIL'); process.exit(1) }
console.log('OK')
