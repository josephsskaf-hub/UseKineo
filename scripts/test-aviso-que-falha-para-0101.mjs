// O aviso "filme pronto" para um endereço que não recebe: três tentativas seguidas, depois uma a cada dez minutos, e na sexta o robô para.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const rota = readFileSync('app/api/cron/finish-stranded-renders/route.ts', 'utf8').replace(/\r\n/g, '\n')
const ini = rota.indexOf('          // Endereço que não recebe:'), fim = rota.indexOf('          const footer = readyFooterFor(', ini)
assert.ok(ini > 0 && fim > ini, 'trecho presente')
assert.ok(rota.indexOf("if (statusMail === 'sent')") < ini && fim < rota.indexOf("'Your video is ready 🎬', readyText(", ini), 'depois da conferência de quem já recebeu e antes do envio')
const trecho = rota.slice(ini, fim)
const AsyncFunction = (async () => {}).constructor
async function rodar(codigo, minutos, erro = false) {
  const gravados = [], results = [], filtros = {}
  const consulta = { select: () => consulta, eq: (k, v) => { filtros[k] = v; return consulta }, contains: (k, v) => { filtros[k] = v; return consulta }, order: () => consulta,
    limit: n => Promise.resolve({ data: erro ? null : minutos.slice(0, n).map(m => ({ created_at: new Date(Date.now() - m * 60_000).toISOString() })) }) }
  const admin = { from: () => ({ ...consulta, insert: linha => { gravados.push(linha); return Promise.resolve({}) } }) }
  const enviou = await new AsyncFunction('admin', 'userId', 'genId', 'gen8', 'renderId', 'READY_EVENT', 'results',
    'for (const _ of [0]) {' + codigo + '\nreturn true }\nreturn false')(admin, 'u1', 'g1', 'g1', 'r1', 'stranded_ready_sent', results)
  return { enviou, gravados, results: results.map(r => r.outcome), filtros }
}
const casos = async codigo => {
  for (const m of [[], [1], [1, 2]]) assert.equal((await rodar(codigo, m)).enviou, true, 'até duas falhas tenta no minuto seguinte')
  const espera = await rodar(codigo, [1, 2, 3])
  assert.deepEqual([espera.enviou, espera.results, espera.gravados], [false, ['ready_email_wait'], []], 'três falhas: espera dez minutos, sem gravar')
  assert.equal((await rodar(codigo, [11, 12, 13])).enviou, true, 'passados dez minutos tenta de novo')
  assert.equal((await rodar(codigo, [9, 20, 31, 42, 43])).enviou, false, 'cinco falhas e a última recente: espera')
  assert.equal((await rodar(codigo, [11, 22, 33, 44, 45])).enviou, true, 'cinco falhas e dez minutos: última tentativa')
  const para = await rodar(codigo, [11, 22, 33, 44, 45, 46])
  assert.deepEqual([para.enviou, para.results, para.gravados.length], [false, ['ready_email_gave_up'], 1], 'seis falhas: para e carimba')
  assert.deepEqual(para.gravados[0], { user_id: 'u1', name: 'stranded_ready_sent', session_id: 'g1', metadata: { render_id: 'r1', email: 'gave_up' } })
  assert.deepEqual(para.filtros, { user_id: 'u1', name: 'stranded_outcome', session_id: 'g1', metadata: { outcome: 'ready_email_failed' } }, 'conta só as falhas deste filme')
  assert.equal((await rodar(codigo, [1, 2, 3, 4, 5, 6], true)).enviou, true, 'consulta que falha não segura o aviso')
}
await casos(trecho)
let mortos = 0
for (const [de, para] of [['>= 6', '>= 7'], ['>= 3', '>= 2'], ['>= 3', '>= 4'], ['10 * 60_000', '60_000'], [".eq('session_id', genId)", ''], ["'gave_up'", "'skipped'"], ['falhou[0]', 'falhou.at(-1)']]) {
  assert.ok(trecho.includes(de), de)
  let vivo = true
  try { await casos(trecho.replace(de, para)) } catch { vivo = false }
  assert.equal(vivo, false, 'mutante vivo: ' + de + ' → ' + para); mortos++
}
assert.match(rota, /const SILENT_TERMINAL = \/\^\([^/]*ready_email_failed/, 'a falha continua gravada: é ela que conta')
console.log('PASS aviso que falha para de repetir · ' + mortos + ' mutantes mortos')
