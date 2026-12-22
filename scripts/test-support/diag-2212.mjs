// Diagnóstico temporário: roda UM teste e devolve o que ele disse, resumido, para separar teste velho de defeito.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
const alvo = process.argv[2]
const p = spawnSync(process.execPath, [path.join(process.env.RUNNER_TEMP, 'extra/node_modules/tsx/dist/cli.mjs'), 'scripts/' + alvo], { encoding: 'utf8', timeout: 400_000, maxBuffer: 64 << 20 })
const limpa = (s) => (s || '').replace(/file:\/\/\/home\/runner\/work\/UseKineo\/UseKineo\//g, '').replace(/\/home\/runner\/work\/UseKineo\/UseKineo\//g, '')
const saida = limpa(p.stdout).split('\n'), erro = limpa(p.stderr).split('\n')
const falha = /✗|✖|❌|\bX \b|FALH|falhou|\bFAIL|not ok|\w*Error\b/, passa = /^\s*(✓|✔|ok\b|PASS|\[ok\]|OK\b)/
const junta = (n) => {
  const s = []
  saida.forEach((l, i) => { if (falha.test(l) && !passa.test(l)) { s.push(l.slice(0, n)); for (const k of [1, 2]) if (saida[i + k] && !passa.test(saida[i + k]) && !falha.test(saida[i + k])) s.push('  | ' + saida[i + k].slice(0, n)) } })
  return [`exit ${p.status} ${p.error?.code ?? ''} linhas ${saida.length}`, ...s, '--- fim da saida', ...saida.slice(-4).map((l) => l.slice(0, n)), '--- erro', ...erro.filter((l) => l.trim() && !/^\s+at (async )?(node:|Module|Object\.<anon)/.test(l)).slice(0, 45).map((l) => l.slice(0, n))].join('\n')
}
let b = ''
for (let n = 700; n > 20; n = Math.floor(n * 0.8)) { b = gzipSync(junta(n), { level: 9 }).toString('base64'); if (b.length <= 2850) break }
console.log('DIAG:' + b.slice(0, 2900) + ':')
process.exit(1)
