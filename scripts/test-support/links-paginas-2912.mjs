// Contrato dos links no corpo da página. Uma cópia no rodapé ou no Flight
// não substitui a âncora contextual em HTML.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')

const links = {
  'home': [
    ['/chatgpt', 'Kineo inside ChatGPT'],
    ['/ai-shorts-series', 'A series with Lumi'],
  ],
  'text-to-video-shorts': [
    ['/faceless-youtube-shorts-generator', 'faceless channels'],
    ['/ai-history-shorts-generator', 'history clips'],
  ],
  'faceless-video-generator': [
    ['/ai-shorts-without-filming', 'without a camera or a recording'],
    ['/ai-video-generator/free-script-to-faceless-video', 'paste a script'],
  ],
  'pricing': [
    ['/ai-shorts-generator-no-watermark', 'No watermark on your videos'],
    ['/ai-video-generator', 'Voice, captions and music included on every film'],
  ],
  'chatgpt': [
    ['/free-script-generator', 'Draft a video narration'],
    ['/ai-video-generator/chatgpt-script-to-finished-short', 'Review the narration and its word count'],
  ],
  'ai-video-generator': [
    ['/youtube-shorts-from-topic', 'Start with an idea'],
    ['/models-pricing', 'Review your film settings and credits'],
  ],
  'made-with-kineo': [
    ['/ai-image-generator', 'images'],
    ['/ai-short-film-generator', 'narrated films'],
  ],
  'kineo-in-claude': [
    ['/how-to-make-ai-videos-in-claude', 'Ask Claude for a narrated film'],
    ['/ai-voice-generator', 'films are narrated by a voiceover'],
  ],
  'how-to-make-ai-videos-in-claude': [
    ['/kineo-in-claude', 'Claude with Kineo'],
    ['/claude-connector', 'one custom connector'],
  ],
  'claude-connector': [
    ['/text-to-video-shorts', 'your own script read word for word'],
    ['/ai-kids-cartoon-videos', 'cartoon episodes'],
  ],
}
const destinations = Object.values(links).flat().map(([href]) => href)
assert.equal(Object.keys(links).length, 10)
assert.equal(new Set(destinations).size, 20)
for (const href of destinations) {
  assert.ok(existsSync(new URL('../../app' + href + '/page.tsx', import.meta.url)), 'destino sem rota local ' + href)
}

export function checkLinks(name, html) {
  const expected = links[name]
  if (!expected) return
  const doc = parse(html)
  for (const tag of doc.querySelectorAll('script,style,noscript,template')) tag.remove()
  const anchors = doc.querySelectorAll('a.kn-context-link')
  assert.equal(anchors.length, 2, name + ' precisa de duas âncoras contextuais')
  for (const [href, label] of expected) {
    const anchor = anchors.find(a => a.getAttribute('href') === href)
    assert.ok(anchor, name + ' destino ausente ' + href)
    assert.equal(anchor.text.replace(/\s+/gu, ' ').trim(), label, name + ' texto alterado em ' + href)
    assert.ok(!anchor.hasAttribute('hidden') && anchor.getAttribute('aria-hidden') !== 'true', name + ' link oculto')
    assert.doesNotMatch(anchor.getAttribute('rel') ?? '', /\bnofollow\b/i, name + ' link com nofollow')
    assert.ok(!anchor.querySelector('a,button,input,select,textarea,summary'), name + ' controle dentro do link')
    for (let parent = anchor.parentNode; parent; parent = parent.parentNode) {
      assert.doesNotMatch(parent.tagName ?? '', /^(a|button|summary|nav|footer)$/i, name + ' link dentro de outro controle ou menu')
    }
  }
}

const example = '<p><a class="kn-context-link" href="/chatgpt">Kineo inside ChatGPT</a></p>' +
  '<h2><a class="kn-context-link" href="/ai-shorts-series">A series with Lumi</a></h2>'
checkLinks('home', example)
for (const [from, to, failure] of [
  ['href="/chatgpt"', 'href="/pricing"', /destino ausente/],
  ['A series with Lumi', 'Read more', /texto alterado/],
  ['<h2>', '<h2><a class="kn-context-link" href="/chatgpt">Kineo inside ChatGPT</a>', /duas âncoras/],
  ['href="/chatgpt"', 'hidden href="/chatgpt"', /link oculto/],
  ['href="/chatgpt"', 'rel="nofollow" href="/chatgpt"', /nofollow/],
  ['Kineo inside ChatGPT', '<button>Kineo inside ChatGPT</button>', /controle dentro/],
  [/<p>(.*?)<\/p>/, '<p><button>$1</button></p>', /link dentro/],
]) assert.throws(() => checkLinks('home', example.replace(from, to)), failure)
