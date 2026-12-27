// medida, não é guardião: o test-ficha-fiel-2612 com 6 GB de memória, e o pico dele. Termina sempre em 1 para o relatório mostrar o que saiu.
import { spawnSync } from 'node:child_process'
const t0 = Date.now(), r = spawnSync('node', ['--max-old-space-size=6000', '--expose-gc', '--import', 'data:text/javascript,process.on("exit",()=>console.log("PICO_MB",Math.round(process.resourceUsage().maxRSS/1024)))', 'scripts/test-ficha-fiel-2612.mjs'], { encoding: 'utf8', maxBuffer: 64 << 20, env: { ...process.env, NODE_OPTIONS: '' } })
console.log('MEDIDA saiu', r.status, r.signal, 'segundos', Math.round((Date.now() - t0) / 1000)); console.log((r.stdout + '\n' + r.stderr).split('\n').filter((l) => !/^\s+at /.test(l)).slice(-30).join('\n').slice(-3500)); process.exit(1)
