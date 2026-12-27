// Complemento dos guardiões do desenho de 21/10. Sem dados, rede ou reescrita.
// Os filtros posteriores devem sobreviver ao desfaz do afiliado exatamente
// no import e nos dois leitores. Duplicação e perda parcial continuam erros.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { semAfiliado50_2610 } from './test-support/desfaz-afiliado50-2610.mjs'
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
for (const [file, start, end, reader, anchor] of [
  ['scripts/test-mcp-studio-2010.mjs', '// CONNECTOR-FACTS-2512 — 25/12/2026:', 'const raw = (rel) => { const source=semFatos2512', [
    "const read = (rel) => lf(semFatos2512(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8')))",
    "const raw = (rel) => semFatos2512(rel, fs.readFileSync(path.join(ROOT, rel), 'utf8'))",
  ], 'projected=semAfiliado50_2610(rel,source)'],
  ['scripts/test-verbatim-intocavel-2010.mjs', 'import { semMuroPrimeiroFilme0311 }', '// KINEO-AFILIADO-50-2610: remove only', [
    "const rd = (p) => semMuroPrimeiroFilme0311(readFileSync(join(RAIZ, p), 'utf8'), p).replace(/\\r\\n/g, '\\n')",
  ], 'const projected = semAfiliado50_2610(rel, source)'],
]) {
  const text = read(file)
  for (const term of [start, end, anchor]) assert.equal(text.split(term).length, 2)
  const a = text.indexOf(start), b = text.indexOf(end)
  assert.ok(b > a)
  const kept = text.slice(a, b)
  const restored = semAfiliado50_2610(file, text)
  assert.notEqual(restored, text)
  assert.equal(restored.split(kept).length, 2)
  assert.equal(restored.split(reader.join('\n')).length, 2)
  assert.equal(restored.includes('semAfiliado50_2610'), false)
  assert.equal(semAfiliado50_2610(file, restored), restored)
  assert.equal(semAfiliado50_2610(file, text.replaceAll('\n', '\r\n')), restored)
  const outside = '\n// prova alheia à edição\n'
  assert.equal(semAfiliado50_2610(file, text + outside), restored + outside)
  for (const target of [kept, anchor]) for (const change of ['', target + target, target + 'X']) {
    const broken = text.replace(target, () => change)
    assert.notEqual(text, broken)
    assert.throws(() => semAfiliado50_2610(file, broken), /semAfiliado50_2610/)
  }
}
console.log('OK · leitores de 03/11 e 25/12 preservados e mutantes recusados')
