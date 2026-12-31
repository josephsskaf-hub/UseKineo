// JSON-LD no HTML entregue, sem executar o JS da página ou buscar mídias pela rede.
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const base = 'https://www.usekineo.com'
const asset = path => new URL('../../public' + path, import.meta.url)

// Aberturas de 29/12, independentes do gerador. Datas da versão da prévia em origin/main
// (SHAs em HouseVideoSchema). A publicação de Turkmenistan consta no sitemap de vídeos.
const lion = ['/home-zero/ideias/leao.mp4', '2026-12-23T00:00:00+00:00']
const train = ['/home-zero/estacao-d.mp4', '2026-12-23T00:00:00+00:00']
const films = {
  home: ['/home-zero/baleia-d.mp4', '2026-12-23T00:00:00+00:00'],
  'text-to-video-shorts': ['/previews/studio-kling4-werewolf-kid.mp4', '2026-10-30T00:00:00+00:00'],
  'faceless-video-generator': ['/videos/example-turkmenistan.mp4', '2026-07-16T00:00:00.000Z'],
  'ai-video-generator': ['/previews/galeria/filme-mary-celeste.mp4', '2026-11-10T00:00:00+00:00'],
  chatgpt: ['/previews/home-card-trailer-film.mp4', '2026-11-05T00:00:00+00:00'],
  pricing: lion, 'kineo-in-claude': lion, 'made-with-kineo': lion,
  'how-to-make-ai-videos-in-claude': train, 'claude-connector': train,
  originals: ['/home-zero/raposinha-d.mp4', '2026-12-23T00:00:00+00:00'],
}
const faqCount = { home: 13, 'text-to-video-shorts': 7, 'faceless-video-generator': 5, chatgpt: 1, 'how-to-make-ai-videos-in-claude': 7 }

// As duas equivalências de redação da home já constam em test-faq-schema-so-onde-visivel.mjs.
const normalized = text => text.replace(/\s+/gu, ' ').replace(/[“”]/g, '"').replace(/’/g, "'")
  .replace(/\bthat's\b/g, 'that is').replace(/on the Kineo homepage/g, 'on this page').trim()

function duration(src) {
  const bytes = readFileSync(asset(src))
  // Os arquivos da seleção têm um único cabeçalho mvhd versão 0. Reavaliar ao trocar o formato.
  const i = bytes.indexOf('mvhd')
  assert.ok(i >= 4 && bytes[i + 4] === 0, src + ' sem mvhd v0')
  const scale = bytes.readUInt32BE(i + 16)
  const ticks = bytes.readUInt32BE(i + 20)
  assert.ok(scale && ticks, src + ' sem duração')
  return 'PT' + ticks / scale + 'S'
}

export function checkSchema(name, html) {
  const doc = parse(html)
  const nodes = doc.querySelectorAll('script[type="application/ld+json"]').flatMap(tag => {
    const item = JSON.parse(tag.innerHTML)
    assert.equal(item['@context'], 'https://schema.org', name + ' contexto')
    return item['@graph'] ?? [item]
  })
  const ofType = type => nodes.filter(item => item['@type'] === type)
  const org = ofType('Organization')
  assert.equal(org.length, 1, name + ' Organization única')
  assert.equal(org[0]['@id'], base + '/#org', name + ' identidade')
  assert.equal(org[0].name, 'Kineo')
  assert.equal(org[0].url, base)
  assert.equal(org[0].logo, base + '/icon-512.png')
  assert.ok(statSync(asset('/icon-512.png')).size > 0)

  for (const node of doc.querySelectorAll('script,style,noscript,template')) node.remove()
  const body = doc.querySelector('body')
  const faq = ofType('FAQPage')
  assert.equal(faq.length, faqCount[name] ? 1 : 0, name + ' FAQPage')
  if (faq.length) {
    const questions = faq[0].mainEntity
    const visible = normalized(body.text)
    assert.equal(questions.length, faqCount[name], name + ' tamanho da FAQ')
    assert.equal(new Set(questions.map(q => q.name)).size, questions.length, name + ' questão duplicada')
    for (const q of questions) {
      assert.equal(q['@type'], 'Question')
      assert.equal(q.acceptedAnswer['@type'], 'Answer')
      for (const value of [q.name, q.acceptedAnswer.text]) {
        const text = normalized(value)
        assert.ok(text && visible.includes(text), name + ' FAQ não encontrada na página · ' + text.slice(0, 80))
      }
    }
  }

  const videos = ofType('VideoObject')
  assert.equal(videos.length, films[name] ? 1 : 0, name + ' contagem de VideoObject')
  if (!videos.length) return
  const [src, date] = films[name]
  const poster = src.replace(/^\/previews\//, '/posters/').replace(/\.mp4$/, src.startsWith('/videos/') ? '.jpg' : '.webp')
  const [video] = videos
  assert.ok(video.name.trim() && video.description.trim(), name + ' vídeo sem texto')
  assert.equal(video.contentUrl, base + src, name + ' MP4 da abertura')
  assert.equal(video.uploadDate, date, name + ' data da prévia')
  assert.equal(video.duration, duration(src), name + ' duração do MP4')
  assert.equal(video.publisher['@id'], org[0]['@id'], name + ' publisher')
  assert.deepEqual(video.thumbnailUrl, [base + poster], name + ' miniatura')
  assert.ok(statSync(asset(poster)).size > 0 && body.querySelector('img[src="' + poster + '"],video[poster="' + poster + '"]'), name + ' capa ausente da tela')
  if (name === 'text-to-video-shorts' || name === 'faceless-video-generator') {
    assert.equal(body.querySelector('video')?.getAttribute('src'), src, name + ' vídeo do player')
  }
}

// A mesma entrada positiva tem de passar antes de cada adulteração isolada.
const ld = data => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', ...data }) + '</script>'
const org = ld({ '@type': 'Organization', '@id': base + '/#org', name: 'Kineo', url: base, logo: base + '/icon-512.png' })
const faq = ld({ '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'Which scene?', acceptedAnswer: { '@type': 'Answer', text: 'The trailer.' } }] })
const video = ld({ '@type': 'VideoObject', name: 'Trailer', description: 'A scene.', contentUrl: base + films.chatgpt[0],
  uploadDate: films.chatgpt[1], duration: 'PT13.625S', publisher: { '@id': base + '/#org' }, thumbnailUrl: [base + '/posters/home-card-trailer-film.webp'] })
const example = '<body>' + org + faq + video + '<p>Which scene?</p><p>The trailer.</p><img src="/posters/home-card-trailer-film.webp"></body>'
checkSchema('chatgpt', example)
for (const [from, to, error] of [
  [org, org + org, /Organization única/], [faq, '', /FAQPage/], ['<p>The trailer.</p>', '', /FAQ não encontrada/],
  [video, '', /contagem de VideoObject/], ['PT13.625S', 'PT60S', /duração do MP4/],
  ['2026-11-05', '2026-11-04', /data da prévia/], ['trailer-film.mp4', 'outro.mp4', /MP4 da abertura/],
  ['trailer-film.webp', 'outro.webp', /miniatura/], ['<img src=', '<img data-src=', /capa ausente/],
]) assert.throws(() => checkSchema('chatgpt', example.replace(from, to)), error)
