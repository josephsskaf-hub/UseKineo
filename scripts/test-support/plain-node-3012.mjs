// The battery starts every test through tsx, which loads .ts files its own way.
// A test that replaces modules with registerHooks needs plain node: import this first.
import { spawnSync } from 'node:child_process'
if (process.execArgv.some(a => /[\\/]tsx[\\/]/.test(a))) {
  const run = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit' })
  process.exit(run.status ?? 1)
}
