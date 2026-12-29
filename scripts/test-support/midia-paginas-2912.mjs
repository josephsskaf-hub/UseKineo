// A mesma resposta completa que é pesada, sem navegador, banco, rede ou execução dos scripts.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const attr = (node, key) => node?.getAttribute(key)
const high = node => attr(node, 'fetchpriority') === 'high'
const lazy = node => attr(node, 'loading') === 'lazy'
const paired = new Set(['home', 'create_cartoon', 'ai-shorts-generator', 'ai-story-video-generator', 'how-to-make-ai-videos-in-claude', 'claude-connector'])
const posterFirst = new Set(['text-to-video-shorts', 'faceless-video-generator', 'ai-video-generator', 'kineo-in-claude'])

export function checkMedia(name, html) {
  const doc = parse(html)
  for (const hidden of doc.querySelectorAll('script,style,noscript,template')) hidden.remove()
  const images = doc.querySelectorAll('img')
  const videos = doc.querySelectorAll('video')
  const hints = doc.querySelectorAll('link[rel="preload"][as="image"]')
  const videoFirst = posterFirst.has(name)
  // No Studio o primeiro img é o fundo desfocado. A prioridade é da carta da frente.
  // A parede abre a primeira carta da fileira central. É ela que dá o título da cena.
  const first = videoFirst ? videos[0] : name === 'made-with-kineo'
    ? doc.querySelectorAll('.hz-fila')[1]?.querySelector('img')
    : images[name === 'create_film' ? 1 : 0]
  const src = attr(first, videoFirst ? 'poster' : 'src')
  assert.ok(src, name + ' sem capa principal')
  assert.ok(+attr(first, 'width') > 0 && +attr(first, 'height') > 0, name + ' sem dimensões na primeira mídia')
  assert.ok(high(first) || hints.some(link => high(link) && attr(link, 'href') === src), name + ' sem prioridade na capa principal')
  // O conector recorta a mesma imagem em quatro quadros. Só há uma URL a buscar.
  const immediate = new Set(images.filter(img => !lazy(img)).map(img => attr(img, 'src')))
  assert.ok(images.filter(high).length <= 1 && immediate.size <= 1, name + ' imagens secundárias competem com a abertura')
  assert.ok(hints.length <= (paired.has(name) ? 2 : 1), name + ' excesso de preloads')
  if (paired.has(name)) {
    const phone = doc.querySelector('picture source[media="(max-width: 860px)"]')
    const mobileSrc = attr(phone, 'srcset')
    assert.ok(mobileSrc && mobileSrc !== src && +attr(phone, 'width') && +attr(phone, 'height'), name + ' sem capa dimensionada de celular')
    for (const [file, media] of [[mobileSrc, '(max-width: 860px)'], [src, '(min-width: 860.02px)']]) {
      assert.ok(hints.some(link => high(link) && attr(link, 'href') === file && attr(link, 'media') === media), name + ' preload não corresponde à tela ' + media)
    }
  }
  if (name === 'made-with-kineo' || name === 'pricing') {
    assert.match(attr(first, 'srcset') ?? '', /480w, .*720w/, name + ' sem capa menor para a primeira carta')
    assert.ok(attr(first, 'sizes') && !lazy(first), name + ' primeira carta adiada ou sem largura responsiva')
  }
  if (name === 'faceless-video-generator' || name === 'text-to-video-shorts') {
    assert.ok(first.hasAttribute('controls') && attr(first, 'src'), name + ' perdeu o player antes da hidratação')
  }
  for (const v of videos) {
    if (v === first && name === 'faceless-video-generator') {
      assert.equal(attr(v, 'preload'), 'metadata', name + ' prévia com controles')
      continue
    }
    assert.equal(attr(v, 'preload'), 'none', name + ' carregamento antecipado do vídeo')
    if (v !== first && attr(v, 'poster')) assert.ok(lazy(v), name + ' pôster secundário antecipado')
    // Uma miniatura estática sem autoplay, com preload=none, pode manter o endereço do filme.
    if (v.hasAttribute('autoplay') || (v !== first && v.hasAttribute('loop')) || !attr(v, 'poster')) {
      assert.ok(!attr(v, 'src'), name + ' vídeo secundário baixado antes da rolagem')
    }
  }
}

// Uma página mínima válida para que um erro de leitura também derrube as contraprovas.
const example = '<link rel="preload" as="image" href="/a.webp" fetchPriority="high"><video width="540" height="960" poster="/a.webp" preload="none"></video><video loading="lazy" poster="/b.webp" preload="none"></video>'
checkMedia('ai-video-generator', example)
for (const [from, to, expected] of [
  ['href="/a.webp"', 'href="/b.webp"', /prioridade/],
  ['height="960"', '', /dimensões/],
  ['loading="lazy"', 'loading="eager"', /pôster secundário/],
  ['loading="lazy"', 'loading="lazy" autoplay src="/b.mp4"', /vídeo secundário/],
  ['preload="none"', 'preload="auto"', /carregamento antecipado/],
]) assert.throws(() => checkMedia('ai-video-generator', example.replace(from, to)), expected)
