// COLAR-POR-CIMA-2512 — a caixa guarda uma ideia nossa, sem mudança, e a pessoa cola o próprio pedido: ele entra no lugar. Texto dela na caixa, ou um pedaço curto: a cola de sempre.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), MOD = 'lib/create/colarPorCima2512.ts', FILME = 'components/fluxoA/FilmeNoFluxo.tsx', DESENHO = 'components/fluxoA/CartoonNoFluxo.tsx'
const PEDIDO = 'Create a short film about a red vintage car crossing the desert at dawn.'
function suite(f = {}) {
  const { colarPorCima2512: cola } = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n') })(MOD), ler = (x) => f[x] ?? lf(x)
  assert.equal(cola(true, PEDIDO), PEDIDO); assert.equal(cola(true, `  \r\n${PEDIDO}\r\nEnd.\n `), `${PEDIDO}\nEnd.`)
  assert.equal(cola(false, PEDIDO), null, 'o texto é da pessoa: a cola de sempre')
  for (const curto of ['', '   ', 'Montana', 'in a small town', 'x'.repeat(24), null, undefined]) assert.equal(cola(true, curto), null, String(curto))
  assert.equal(cola(true, 'x'.repeat(25)), 'x'.repeat(25)); assert.equal(cola(true, '🚗'.repeat(24)), null, 'emoji conta como uma letra')
  // as duas caixas usam a regra: a do filme com a frase exata de uma cena ou ideia nossa, a do desenho com a sugestão da vez, e nunca na revisão nem na continuação
  const filme = ler(FILME), desenho = ler(DESENHO)
  assert.match(filme, /<textarea id="cx-ideia"[\s\S]{0,700}onPaste=\{colar\}/); assert.match(filme, /colarPorCima2512\(Boolean\(c\.proximo\?\.intacto \|\| \(cenaDoTexto\(c\.texto\) \?\? prontaDoTexto\(c\.texto\)\)\), e\.clipboardData\?\.getData\('text\/plain'\)\)/)
  assert.match(desenho, /<textarea id="cx-ideia"[\s\S]{0,900}onPaste=\{colar\}/); assert.match(desenho, /const nossa = !revisando && !k\.sequel && \(/)
  for (const t of [filme, desenho]) { const corpo = t.slice(t.indexOf('function colar('), t.indexOf('function colar(') + 700); assert.match(corpo, /if \(v === null\) return\n\s+e\.preventDefault\(\)\n/); assert.match(corpo, /\n\s+escrever\(v\)\n/) }
}
suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [muda(MOD, 'nossa && ', ''), muda(MOD, 'COLA_MIN_LETRAS_2512 = 25', 'COLA_MIN_LETRAS_2512 = 10'), muda(MOD, 'COLA_MIN_LETRAS_2512 = 25', 'COLA_MIN_LETRAS_2512 = 40'), muda(MOD, '.trim()', ''), muda(MOD, '[...texto].length', 'texto.length'),
  muda(MOD, ".replace(/\\r\\n?/g, '\\n')", ''), muda(FILME, ' onPaste={colar}', ''), muda(DESENHO, 'onPaste={colar} ', ''), muda(DESENHO, '!revisando && !k.sequel && (', '('), muda(FILME, '    if (v === null) return\n', ''), muda(DESENHO, '    if (v === null) return\n', '')]
const vivos = MUTANTES.flatMap((m, i) => { try { suite(m); return [i] } catch { return [] } })
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: colar por cima (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
