// As inserções de 10/11 ganharam vizinhos em dezembro. Uma alteração ou
// repetição da própria linha protegida segue barrando a reconstrução.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { semRepeticaoFree151011 as desfaz } from './test-support/desfaz-repeticao-free15-1011.mjs'
const file = 'app/api/generate-video-cinematic/route.ts'
const entrada = readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const retiradas = entrada.split('\n').filter(x => x.includes('KINEO-REPETICAO-FREE15-1011'))
assert.equal(retiradas.length, 5)
const sem = desfaz(entrada, file)
assert.equal(sem, entrada.split('\n').filter(l => !retiradas.includes(l)).join('\n'))
assert.equal(desfaz(sem, file), sem)
assert.equal(desfaz(entrada.replaceAll('\n', '\r\n'), file), sem.replaceAll('\n', '\r\n'))
for (const l of retiradas) {
  assert.throws(() => desfaz(entrada.replace(l, () => l + '\n' + l), file))
  assert.throws(() => desfaz(entrada.replace(l, ''), file))
  assert.throws(() => desfaz(entrada.replace(l, () => l + ' /* mutante */'), file))
}
const vizinho = 'import { planoDoGeminiLigado2612, TETO_DO_PLANO_2612 }'
assert.ok(sem.includes(vizinho))
assert.equal(desfaz(entrada.replace(vizinho, '/* vizinho */'), file), sem.replace(vizinho, '/* vizinho */'))
console.log('Recibo exato de 10/11 confirmado, incluindo os vizinhos de dezembro.')
