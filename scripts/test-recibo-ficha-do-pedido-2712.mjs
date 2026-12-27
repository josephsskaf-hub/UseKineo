// Controles do recibo na rota lida por semConsertos2710 → semK4Sempre0511.
// Arquivos reais de código, nenhuma chamada de rede, credencial ou geração.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { semFichaDoPedido0911, deltaFichaDoPedido0911Exato, FICHA_DO_PEDIDO_0911 } from './test-support/desfaz-ficha-do-pedido-0911.mjs'
import { semH3Letreiro0611 } from './test-support/desfaz-h3-letreiro-0611.mjs'
import { semReservaH30611, deltaReservaH30611Exato } from './test-support/desfaz-reserva-h3-0611.mjs'
import { semRepeticaoFree151011 } from './test-support/desfaz-repeticao-free15-1011.mjs'
import { semElencoFim0511, deltaElencoFim0511Exato } from './test-support/desfaz-elenco-fim-0511.mjs'
import { semMotoresSaem0511 } from './test-support/desfaz-motores-saem-0511.mjs'
import { semK4Sempre0511 } from './test-support/desfaz-k4-sempre-0511.mjs'
import { semConsertos2710 } from './test-support/desfaz-consertos-2710.mjs'

const path = 'app/api/generate-video-cinematic/route.ts'
const src = readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const receipt = name => JSON.parse(readFileSync(new URL('./test-support/desfaz-' + name + '-fontes.json', import.meta.url), 'utf8'))[path]
const ficha = FICHA_DO_PEDIDO_0911.scope[path].hunks
const letreiro = receipt('h3-letreiro-0611'), reserva = receipt('reserva-h3-0611'), elenco = receipt('elenco-fim-0511')
function once(s, a, b) {
  assert.equal(s.split(a).length, 2, 'trecho único ' + a.slice(0, 75))
  return s.replace(a, () => b)
}
function linha(s, fragmento) {
  const found = s.split('\n').filter(l => l.includes(fragmento))
  assert.equal(found.length, 1, fragmento)
  return found[0]
}
const imp = ficha[0].after.split('\n')[1]
const note = ficha[1].after.split('\n')[1]
const cast = ficha[1].after.split('\n')[2].replace('personagemElenco.elenco);', 'personagemElenco.elenco, { aparencia1311 });')
const scene = ficha[2].after.split('\n')[1].replace('elencoDoAjuste);', 'elencoDoAjuste, { aparencia1311 });')
const semFicha = [imp, note, cast, scene].reduce((s, l) => once(s, l + '\n', ''), src)
assert.equal(semFichaDoPedido0911(src, path), semFicha)
assert.equal(semFichaDoPedido0911(semFicha, path), semFicha)
assert.equal(semFichaDoPedido0911(src, 'outra.ts'), src)
assert.equal(deltaFichaDoPedido0911Exato(src, semFicha, path), false)
const semLetreiro = once(semFicha, letreiro[0].depois, letreiro[0].antes)
assert.equal(semH3Letreiro0611(src, path), semLetreiro)
const fallback = linha(src, 'fallback_scenes = promptsDaReserva.map')
const engine = reserva[0].depois.split('\n')[1]
const semReserva = once(once(semLetreiro, engine, reserva[0].antes.split('\n')[1]), fallback + '\n', '')
assert.equal(semReservaH30611(src, path), semReserva)
assert.equal(deltaReservaH30611Exato(src, semReserva, path), false)
const [eraNote, objeto] = elenco[0].depois.split('\n').slice(1, 3)
const guard = linha(src, '(!ERA_WORD_RE.test(ctx) || OBJETO_DE_HOJE_RE.test(ctx))')
const budget = elenco[2].depois.split('\n')[1]
let esperado = semRepeticaoFree151011(semReserva, path)
for (const l of [eraNote, objeto]) esperado = once(esperado, l + '\n', '')
esperado = once(esperado, guard, "  if (!yearMatch && !antigo && !ERA_WORD_RE.test(ctx)) return '' // KINEO-EPOCA-POSITIVA-1111: + !antigo")
esperado = once(esperado, budget, elenco[2].antes.split('\n')[1])
assert.equal(deltaElencoFim0511Exato(src, esperado, path), false)
for (const fn of [semElencoFim0511, semMotoresSaem0511, semK4Sempre0511]) {
  assert.equal(fn(src, path), esperado, fn.name)
  assert.equal(fn(esperado, path), esperado, fn.name + ' idempotência')
  assert.equal(fn('// edição alheia\n' + src, path), '// edição alheia\n' + esperado)
}
assert.equal(semK4Sempre0511(src.replace(/\n/g, '\r\n'), path.replaceAll('/', '\\')), esperado.replace(/\n/g, '\r\n'))
assert.ok(esperado.includes('elencoComListaDoPedido2512(body.original_idea, personagemElenco.elenco,'))
assert.ok(esperado.includes('elencoComListaDoPedido2512(body.original_idea, elencoDoAjuste,'))
assert.ok(esperado.includes('const i2vDoFilmePadrao = SEEDANCE_I2V_MODEL // KINEO-SEEDANCE-SAI-1111'))
assert.ok(esperado.includes('const antigo = ctx.match(ERA_ANTIGA_RE)'))
assert.ok(esperado.includes('fichaDoPlano15(c.indice, f)'))
// Compatibilidade exata com os três recibos originais, inclusive ausência ou duplicação parcial.
for (const [fn, hunks, after, before] of [[semFichaDoPedido0911, ficha, 'after', 'before'], [semReservaH30611, reserva, 'depois', 'antes'], [semElencoFim0511, elenco, 'depois', 'antes']]) {
  const join = k => hunks.map(h => h[k]).join('\n// intervalo\n')
  assert.equal(fn(join(after), path), join(before))
  assert.throws(() => fn(join(after) + '\n' + hunks[0][after], path), /desfaz-/)
  assert.throws(() => fn(hunks.slice(1).map(h => h[after]).join('\n'), path), /desfaz-/)
}
// Entra pelo mesmo chamador dos guardiões antigos. A exceção deve ser precisamente da camada alterada.
for (const [lines, err] of [
  [[imp, note, cast, scene], /desfaz-ficha-do-pedido-0911/],
  [[engine, fallback], /desfaz-reserva-h3-0611/],
  [[eraNote, objeto, guard, budget], /desfaz-elenco-fim-0511/]
]) {
  for (const l of lines) {
    for (const change of ['', l + '\n' + l + '\n', l + ' // mutação\n']) {
      const bad = once(src, l + '\n', change)
      assert.throws(() => semConsertos2710(bad, path), err, l.slice(0, 85))
    }
  }
}
for (const [from, to, err] of [
  [cast, cast.replace('body.original_idea', 'prompt'), /desfaz-ficha-do-pedido-0911/],
  [scene, scene.replace('aparencia1311', 'aparenciaErrada'), /desfaz-ficha-do-pedido-0911/],
  ['const daLista2512 = elencoComListaDoPedido2512(', 'const daLista2512 = errado(', /desfaz-ficha-do-pedido-0911/],
  ['const i2vDoFilmePadrao = SEEDANCE_I2V_MODEL', 'const i2vDoFilmePadrao = OUTRO', /desfaz-reserva-h3-0611/],
  ['const antigo = ctx.match(ERA_ANTIGA_RE)', 'const antigo = null', /desfaz-elenco-fim-0511/]
]) {
  assert.throws(() => semConsertos2710(once(src, from, to), path), err)
}
console.log('PASS — recibos da ficha, reserva e elenco com mutantes via semConsertos2710')
