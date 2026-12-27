// roda um teste com o relógio deslocado: node scripts/test-support/com-relogio-2701.mjs <teste> [argumentos]
import { spawnSync } from 'node:child_process'
const [, , teste, ...args] = process.argv, relogio = new URL('./relogio-2701.mjs', import.meta.url).href
const r = spawnSync(process.execPath, [process.env.RUNNER_TEMP + '/extra/node_modules/tsx/dist/cli.mjs', 'scripts/' + teste, ...args], { stdio: 'inherit', timeout: 400_000, killSignal: 'SIGKILL', env: { ...process.env, NODE_OPTIONS: '--import ' + relogio } })
process.exit(r.status ?? 1)
