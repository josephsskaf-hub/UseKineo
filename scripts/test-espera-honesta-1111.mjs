// KINEO-ESPERA-HONESTA-1111: preservar permanência, aviso por e-mail e o texto das durações sem medida.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const file = 'app/(dashboard)/generate/GenerateClient.tsx'
const source = readFileSync(file, 'utf8')
const helper = 'lib/renderWaitCopy.ts'
const fallback = "Usually ready in 5–10 minutes. Stay on this page and your film plays right here the moment it's done — if you need to leave, we'll email you the link."
const fast = 'Typically ready in ~3 min. Keeping this tab open is fastest — if you close it, we finish the film and email you the link.'
const measured = source.includes(': renderWaitStageFootnoteForDuration(')
const load = createOfflineLoader()
const waitCopy = measured ? load(helper) : null

function check(screen, copy = waitCopy) {
  const expression = screen.match(/footnote=\{(recuperandoLongo \? [^}]+ : \(mode === 'fast' \|\| mode === 'creator'\)[^}]+)\}/)?.[1]
  assert(expression, 'O rodapé da estreia está ligado ao componente')
  const footnote = (mode, duration) => runInNewContext(expression, {
    mode, duration, recuperandoLongo: false, pendingFilm: null, filmagemLenta: false, renderWaitStageFootnoteForDuration: copy?.renderWaitStageFootnoteForDuration,
  })
  for (const seconds of [15, 35, 60, 90, undefined]) {
    const text = footnote('cinematic_ai', seconds)
    assert.doesNotMatch(text, /~3 min|You can close this tab/, 'Espera de filme não volta à promessa antiga')
    assert.match(text, /Stay on this page.*plays right here/, 'Filme toca na página enquanto a pessoa espera')
    assert.match(text, /we'll email you the link/, 'E-mail permanece como plano B')
    if (measured && seconds === 15) {
      const { p50FloorMin, p90CeilingMin } = waitCopy.deriveRenderWaitBounds()
      assert(text.startsWith(`Usually ready in ${p50FloorMin}–${p90CeilingMin} minutes.`), 'Só o recorte medido usa a faixa medida')
    } else {
      assert.equal(text, fallback, 'Duração sem medida mantém a frase de 5–10 minutos')
    }
  }
  for (const mode of ['fast', 'creator']) assert.equal(footnote(mode, 15), fast, 'Fast e Creator ficam byte a byte')
}

check(source)
const antigo = 'Typically ready in ~3 min. You can close this tab — we will email you the link.'
const velhaPromessa = source.replace(fallback, antigo)
assert.notEqual(velhaPromessa, source)
assert.throws(() => check(velhaPromessa), /não volta à promessa antiga/)
const semEmail = source.replace(" — if you need to leave, we'll email you the link.", '.')
assert.notEqual(semEmail, source)
assert.throws(() => check(semEmail), /E-mail permanece como plano B/)
if (measured) {
  const semEmailNoHelper = createOfflineLoader({
    source: (relative, text) => relative === helper
      ? text.replace(" — if you need to leave, we'll email you the link.", '.')
      : text,
  })(helper)
  assert.throws(() => check(source, semEmailNoHelper), /E-mail permanece como plano B/)
}
console.log(`PASS espera honesta · ${measured ? '3/3' : '2/2'} mutantes`)
