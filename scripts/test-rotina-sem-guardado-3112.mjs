// Toda rotina agendada lê o banco de agora. Sem fetchCache, o Next guarda a primeira resposta de cada leitura de endereço igual:
// em 31/12 a sonda do motor gravou a primeira tentativa e, nas rodadas seguintes, leu "não existe sonda" da resposta guardada.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
const pasta = 'app/api/cron'
const rotas = readdirSync(pasta, { recursive: true }).map(String).filter(f => /(?:^|[\\/])route\.ts$/.test(f)).map(f => pasta + '/' + f.replaceAll('\\', '/'))
assert.ok(rotas.length >= 47, 'as rotinas do site')
const semProtecao = ler => rotas.filter(f => !/^export const fetchCache = 'force-no-store'/m.test(ler(f)))
const ler = f => readFileSync(f, 'utf8')
assert.deepEqual(semProtecao(ler), [])
// contraprova: tirar a linha de uma delas reprova
for (const alvo of ['app/api/cron/sonda-do-motor/route.ts', 'app/api/cron/cliente-fantasma/route.ts']) {
  assert.ok(existsSync(alvo))
  assert.deepEqual(semProtecao(f => f === alvo ? ler(f).replace(/^export const fetchCache.*$/m, '') : ler(f)), [alvo])
}
console.log('PASS', rotas.length, 'rotinas leem o banco de agora')
