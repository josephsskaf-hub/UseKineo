// Sem mídia, rede ou geração. O leitor MPEG real tem sua própria bateria.
// Aqui conferimos o limite entre a medição compartilhada e as montagens.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const alvo = 'lib/ads/musicaNoPonto2712.ts'
const real = createOfflineLoader()('lib/musicaNoPonto2712.ts')
const url = 'https://storage.test/renders/owner/adsv2-order-music.mp3'
let interna = true, conta = 'owner', falha = false, medidas = 0, leituras = 0
let ponto = { entra: 22, segundos: 38 }
const admin = {
  storage: { from: b => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://storage.test/' + b + '/' + path } }) }) },
  auth: { admin: { async getUserById(id) {
    leituras++
    if (falha) throw Error('indisponível')
    return { data: { user: { id: conta, email: interna ? 'home' : 'ext' } } }
  } } },
}
const { ajustarTrilhaDoAnuncio2712: ajustar, MUSICA_ADS_2712 } = createOfflineLoader({ mocks: {
  './access': { isAdsInternalEmail: email => email === 'home' },
  '../musicaNoPonto2712': { ...real, medirPonto2712: async (u, s) => {
    if (u !== url || s !== 15) throw Error('origem ou duração')
    medidas++
    return ponto
  } },
} })(alvo)
assert.equal(MUSICA_ADS_2712, 'public')
const pedido = { id: 'order', user_id: 'owner', narration: false, voice_url: null }
const imagem = { type: 'video', track: 1, volume: '0%' }
const musica = { type: 'audio', source: url, track: 6, time: 0, duration: 15, volume: '70%', audio_fade_in: 0.5, audio_fade_out: 1, loop: true }
const base = { duration: 15, elements: [imagem, musica] }
for (const track of [6, 8]) {
  const m = { ...musica, track }, entrada = { ...base, elements: [imagem, m] }
  const r = await ajustar(admin, pedido, url, entrada)
  const { loop, ...original } = m
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { ...base, elements: [imagem, { ...original, trim_start: 22 }] })
  assert.equal(m.loop, true)
  assert.strictEqual(r.elements[0], imagem)
}
assert.equal(medidas, 2)
assert.strictEqual(await ajustar(admin, pedido, url, base, 'off'), base)
for (const patch of [{ narration: true }, { voice_url: 'voz' }, { id: 'outro' }, { user_id: 'outra' }]) {
  assert.strictEqual(await ajustar(admin, { ...pedido, ...patch }, url, base), base)
}
for (const patch of [{ source: url + '?a' }, { source: url.replace('storage.test','storage.test.example.org') }, { source: 'https://storage.test/music/track.mp3' }, { track: 60 }, { trim_start: 2 }, { duration: 14 }, { time: 1 }]) {
  const m = { ...musica, ...patch }, entrada = { ...base, elements: [imagem, m] }
  assert.strictEqual(await ajustar(admin, pedido, m.source, entrada), entrada)
}
const voz = { ...base, elements: [...base.elements, { type: 'audio', track: 7 }] }
assert.strictEqual(await ajustar(admin, pedido, url, voz), voz)
assert.equal(leituras, 0)
interna = false
falha = true
const externo = await ajustar(admin, pedido, url, base)
assert.equal(externo.elements[1].trim_start, 22)
assert.equal(leituras, 0)
falha = false
assert.strictEqual(await ajustar(admin, pedido, url, base, 'internal'), base)
interna = true
const interno = await ajustar(admin, pedido, url, base, 'internal')
assert.equal(interno.elements[1].trim_start, 22)
conta = 'outra'
assert.strictEqual(await ajustar(admin, pedido, url, base, 'internal'), base)
conta = 'owner'
falha = true
assert.strictEqual(await ajustar(admin, pedido, url, base, 'internal'), base)
falha = false
assert.equal(leituras, 4)
assert.equal(medidas, 4)
for (ponto of [{ entra: 22, segundos: 37 }, { entra: null, segundos: 0 }, { entra: 0, segundos: 90 }]) {
  assert.strictEqual(await ajustar(admin, pedido, url, base), base)
}
assert.equal(medidas, 7)
const v2 = readFileSync('lib/ads/v2Advance.ts', 'utf8')
const pos = v2.indexOf('source = await ajustarTrilhaDoAnuncio2712(admin, order, musicUrl, source)')
assert.ok(pos > v2.indexOf('source = closeRealSource ?? presenterSource ?? buildAdV2Source('))
assert.ok(pos < v2.indexOf('const stamp = await admin', pos))
assert.ok(v2.slice(pos - 340, pos).includes('!presenterRow && !presenterSource && !plan.presenter && !plan.cena'))
assert.ok(!readFileSync('lib/ads/cena/runtime95.ts', 'utf8').includes('ajustarTrilhaDoAnuncio2712'))
assert.ok(readFileSync(alvo,'utf8').includes("redirect: 'error'"))
console.log('OK · entrada na música dos anúncios · 6 e 8, fala, titular, bibliotecas, falhas e folga')

import { semMusicaAds2712 } from './test-support/desfaz-ads-cena-95-pacing-2110.mjs'
import { createHash } from 'node:crypto'
const advance = 'lib/ads/v2Advance.ts'
assert.equal(createHash('sha256').update(semMusicaAds2712(v2, advance).replace(/\r\n/g, '\n')).digest('hex'), '21c7188caa0888dd61daf20903c63a8866bd49f6eb3eb81423aaca2fbc3e62c1')
for (const edit of [v2 + '// mudança', v2.replace('!plan.presenter && !plan.cena','!plan.presenter && true'), v2.replace('advanceCenaOrder(admin, order, deadlineMs)', 'advanceCenaOrder(admin, order)')]) {
  assert.notEqual(edit, v2)
  assert.equal(semMusicaAds2712(edit, advance), edit)
}
assert.equal(semMusicaAds2712(v2, 'outro'), v2)
