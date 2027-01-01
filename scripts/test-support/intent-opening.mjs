import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')

// Move the same heading back into the original grid for byte comparisons.
export function originalLayout(html, original) {
  const doc = parse(html)
  const stage = doc.querySelector('[data-story-opening]')
  assert.equal(doc.querySelectorAll('h1').length, 1)
  const heading = original.match(/<h1\b[^>]*>(.*?)<\/h1>/)
  assert.equal(stage.querySelector('h1').innerHTML, heading[1])
  assert.equal(stage.querySelector('.hz-vai').text, 'Generate video')
  const rule = '<style>.kpc .kpc-caixa{display:none}</style>'
  assert.ok(html.includes(rule))
  const [start, end] = stage.range
  return (html.slice(0, start) + html.slice(end))
    .replace(rule, '')
    .replace(/(class="kpl-arrival"[^>]*><style[^>]*>[^]*?<\/style>)/, '$1' + heading[0])
    .replaceAll('arrival-example-idea', 'arrival-film-idea')
}
