import assert from 'node:assert/strict'
import { fonteGit } from './dupla-abre-3012.mjs'

let base
export function noAr(f, t) {
  base ??= fonteGit('47c81e492')
  assert.ok(base, 'revisão de comparação indisponível')
  return base.fonte(f, t)
}

// Os recibos de texto normalizam img1, img2 etc. Aqui a identidade e a ordem importam.
export function fotosGemini(r) {
  return r.pedidos.filter(p => p.url.includes('google/gemini-omni')).map(({ corpo }) => {
    const { image_url, image_urls } = typeof corpo === 'string' ? JSON.parse(corpo) : corpo
    return JSON.parse(JSON.stringify({ image_url, image_urls }))
  })
}

export function conferirFotos(antes, agora) {
  assert.equal(antes.length, 1)
  const urls = antes[0].image_urls ?? [antes[0].image_url]
  assert.ok(urls.length && urls.every(u => typeof u === 'string' && u))
  const comparar = fotos => assert.deepEqual(fotos, antes)
  comparar(agora)
  const troca = structuredClone(agora)
  if (troca[0].image_urls) troca[0].image_urls[0] = 'https://fal.media/trocada.png'
  else troca[0].image_url = 'https://fal.media/trocada.png'
  assert.throws(() => comparar(troca), assert.AssertionError)
  console.log('Gemini igual a 47c81e492', JSON.stringify(agora))
}
