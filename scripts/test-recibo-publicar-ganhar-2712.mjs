// Exercita somente o recibo de publicação. O leitor histórico de cada teste
// continua responsável por conferir o arquivo inteiro e a própria base.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MARCA, semPublicarGanhar3110 } from './test-support/desfaz-publicar-ganhar-3110.mjs'

const file = 'app/(dashboard)/generate/GenerateClient.tsx'
const src = readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const parte = '{publicVideoId && (maisAberto || !umQuadro) ? <PublishEarnCta'
const espera = "import FirstFilmWaitOffer, { firstFilmWaitOfferVisible } from '@/components/premiere/FirstFilmWaitOffer'"
const fotos = "from '@/lib/growth/fotosDaEspera2712' // FOTO-NA-ESPERA-2712"
const fora = '\n// mudança fora da publicação\n'
for (const eol of ['\n', '\r\n']) {
  const lf = s => s.replaceAll('\r\n', '\n')
  const entrada = (src + fora).replaceAll('\n', eol)
  const projetado = semPublicarGanhar3110(entrada, file)
  const texto = lf(projetado)
  assert.equal(projetado, texto.replaceAll('\n', eol))
  assert.ok(texto.endsWith(fora))
  assert.ok(!texto.includes(MARCA) && !texto.includes('PublishEarnCta'))
  for (const t of [espera, fotos, '<ShowcaseConsent key={publicVideoId}']) assert.equal(texto.split(t).length, 2)
  assert.equal(semPublicarGanhar3110(projetado, file), projetado)
}
for (const t of [espera, fotos, parte, "import PublishEarnCta from '@/components/PublishEarnCta'", 'o botão "Create a public watch page" daqui virou o cartão']) {
  assert.equal(src.split(t).length, 2)
  for (const sub of ['', t + t]) {
    const corrompido = src.replace(t, () => sub)
    assert.notEqual(corrompido, src)
    assert.throws(() => semPublicarGanhar3110(corrompido, file), /semPublicarGanhar3110/, t)
  }
}
assert.throws(() => semPublicarGanhar3110(src.replace(parte, '{publicVideoId ? <PublishEarnCta'), file), /semPublicarGanhar3110/)
console.log('Publicar e ganhar. Contextos intactos, mistura recusada e controle de mutações.')
