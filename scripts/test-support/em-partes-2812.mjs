// Cada filme de prova carrega a rota inteira, e muitos deles num processo só enchem a memória da máquina da bateria. Aqui cada leva roda no próprio processo, uma por vez; a primeira que reprova encerra o teste.
import { spawnSync } from 'node:child_process'
export function emPartes(arquivo, levas) {
  for (const leva of levas) {
    const p = spawnSync(process.execPath, [...process.execArgv, arquivo], { env: { ...process.env, EM_PARTES: '1', ...leva }, encoding: 'utf8', maxBuffer: 64 << 20 }); process.stdout.write(p.stdout ?? '')
    if (p.status !== 0) { process.stderr.write((p.stderr ?? '').slice(-6_000)); console.error('leva que reprovou:', JSON.stringify(leva), p.error?.message ?? ''); process.exit(1) }
  }
}
