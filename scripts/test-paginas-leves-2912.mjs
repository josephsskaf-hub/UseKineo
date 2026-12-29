// node scripts/test-paginas-leves-2912.mjs [diretório de HTMLs novos | http://127.0.0.1:3000]
// Prova de HTML descomprimido em bytes, inclusive scripts Flight, sem tirar nada antes da pesagem.
// As capturas originais ficam fora do Git. O contrato guarda também a assinatura do conteúdo
// para que o CI possa comparar uma renderização nova sem publicar as capturas no repositório.
import { checkMedia } from './test-support/midia-paginas-2912.mjs'
import { checkSchema } from './test-support/schema-paginas-2912.mjs'
import { checkLinks } from './test-support/links-paginas-2912.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setPriority } from 'node:os'
setPriority(0, 10)
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const local = join(dirname(fileURLToPath(import.meta.url)), '.obra-local')
const beforeDir = join(local, 'html')
const target = process.argv[2] || join(local, 'depois')
const url = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/?$/.test(target)
const errors = new Set(['ai-shorts-generator', 'ai-story-video-generator'])
const pages = [
  'home', 'text-to-video-shorts', 'faceless-video-generator', 'pricing',
  'ai-video-generator', 'chatgpt', 'create_cartoon', 'create_film',
  'how-to-make-ai-videos-in-claude', 'kineo-in-claude', 'made-with-kineo',
  'originals', ...errors,
]
const route = name => name === 'home' ? '/' : '/' + name.replace('_', '/')
// 29/12/2026, HTMLs entregues em scripts/.obra-local/html/. Não gerar a partir da saída testada.
const reference = {
  'ai-shorts-generator': [375989, '745b9f82a627d599371f86dfd5a4c33cdc98fd62fa9bf01cf6ad06ef3b1731da'],
  'ai-story-video-generator': [375989, '745b9f82a627d599371f86dfd5a4c33cdc98fd62fa9bf01cf6ad06ef3b1731da'],
  'ai-video-generator': [273970, '7a048c4afb0b23013d7e6f55cb0a658bc60b1492ce6e28c45595a9b02960a93a'],
  'chatgpt': [513883, 'b4df262d9be12c808d5e31381e2fc6081e8b2ec047aea4b0409170de06064ecc'],
  'create_cartoon': [221332, '3c02089d9d219b5969ddcaa78b19ed8bb6bbd8c929890a4a302c3f8101b28ece'],
  'create_film': [214074, '7389172ca97969764d6e1a6ccd8a3d0a6660322bcd0bfba832aa8d3937ead212'],
  'faceless-video-generator': [501955, '9284b48cde96c821aa151e7e3c41e86f7fee73bf7023b9706391b4ea43825a86'],
  'home': [668029, '3745f0e296621ac7f386afe5f2e567378883a9b7c8bf28aada9cdcc7aa50f954'],
  'how-to-make-ai-videos-in-claude': [279547, '796155e4424f85594c012aea65a2fd8c7353675edab6d566872f184107ebc78b'],
  'kineo-in-claude': [283402, 'b0eeda8be5ee074aecaf8d7f61476a9f811c1da1db23dc416e8c64d100c9aeb2'],
  'made-with-kineo': [246978, '37c3e23fa0e886ad5cabe7649deb982c114028fa376b07eb7091003eb539b5ae'],
  'originals': [185877, '1953e1addad8e4134be18240ca7ffdf6b9c07e189e297b68c98691a45da1f872'],
  'pricing': [237992, '961938fdf3913d707d5d5fe3d12ca529d951ce46ee80bc224f0844f912623c02'],
  'text-to-video-shorts': [595958, '452e71a6564a5f38390f3b0fa8cb3e769b141668b8093776d4b6934ec0462bfe'],
}
const norm = text => text.replace(/\s+/gu, ' ').trim()
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

function content(html) {
  const doc = parse(html)
  const body = doc.querySelector('body')
  assert.ok(body && doc.querySelector('title') && /<\/html>\s*$/i.test(html), 'HTML incompleto')
  // Não executar scripts. Incluímos também conteúdo expansível, leitores de tela e variantes
  // responsivas. A comparação de innerText com CSS nos dois tamanhos é uma segunda prova.
  for (const el of body.querySelectorAll('script,style,noscript,template')) el.remove()
  const text = norm(body.text)
  assert.ok(text && body.querySelector('h1'), 'Sem conteúdo')
  const fields = {
    text, title: doc.querySelector('title').text,
    lang: doc.querySelector('html').getAttribute('lang'),
    canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || null,
    headings: body.querySelectorAll('h1,h2,h3,th,td').map(el => norm(el.text)),
    fields: body.querySelectorAll('input,textarea').map(el => el.getAttribute('placeholder') || ''),
  }
  const links = body.querySelectorAll('a[href]').map(el => [el.getAttribute('href'), norm(el.text)])
  return { fields, links }
}

function compare(name, previous, bytes) {
  const limit = name === 'home' ? 300000 : 250000
  assert.ok(bytes.length <= limit, name + ' acima do teto de ' + limit + ' bytes (' + bytes.length + ')')
  const html = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  const current = content(html)
  if (previous) {
    for (const key of Object.keys(previous.fields)) {
      if (key === 'text' && current.fields.text !== previous.fields.text) {
        let i = 0
        while (current.fields.text[i] === previous.fields.text[i]) i++
        const around = s => s.slice(Math.max(0, i - 32), i + 85)
        assert.fail(name + ' texto mudou em ' + i + ' · ' + around(previous.fields.text) + ' → ' + around(current.fields.text))
      }
      assert.deepEqual(current.fields[key], previous.fields[key], name + ' alterou ' + key)
    }
    // Novas âncoras são permitidas. As antigas continuam com o mesmo texto e endereço.
    const remaining = current.links.map(digest)
    for (const link of previous.links) {
      const idx = remaining.indexOf(digest(link))
      assert.notEqual(idx, -1, name + ' perdeu link ' + link.join(' '))
      remaining.splice(idx, 1)
    }
  }
  return current
}

async function readPage(name) {
  if (!url) return readFileSync(join(target, name + '.html'))
  const res = await fetch(new URL(route(name), target), { redirect: 'error' })
  assert.equal(res.status, errors.has(name) ? 404 : 200, route(name))
  assert.match(res.headers.get('content-type'), /text\/html/i)
  return Buffer.from(await res.arrayBuffer())
}

// Contraprovas executadas mesmo quando todos os documentos têm folga.
const sample = '<html lang="en"><head><title>Kineo</title></head><body><h1>Demo</h1><table><tr><td>faceless</td></tr></table><a href="/pricing">Plans</a><script>hidden</script></body></html>'
const baseline = content(sample)
for (const [from, to, pattern] of [
  ['faceless', 'facelesS', /texto mudou/], ['Kineo', 'Demo', /title/], ['lang="en"', 'lang="fr"', /lang/],
  ['/pricing', '/other', /perdeu link/], ['</html>', '', /incompleto/],
]) assert.throws(() => compare('pricing', baseline, Buffer.from(sample.replace(from, to))), pattern)
for (const [name, max] of [['home', 300000], ['pricing', 250000]]) {
  const exact = Buffer.from(sample.replace('hidden', 'ç' + 'x'.repeat(max - sample.length + 4)))
  assert.equal(exact.length, max)
  compare(name, baseline, exact)
  assert.throws(() => compare(name, baseline, Buffer.concat([exact, Buffer.from(' ')])), /acima do teto/)
}

let failed = 0
for (const name of pages) {
  try {
    const [beforeBytes, signature] = reference[name]
    const file = join(beforeDir, name + '.html')
    const original = existsSync(beforeDir) ? readFileSync(file) : null
    const previous = original ? content(original.toString('utf8')) : null
    if (previous) {
      assert.equal(original.length, beforeBytes, name + ' peso da captura original alterado')
      assert.equal(digest(previous.fields), signature, name + ' original diverge da captura de 29/12')
    }
    const bytes = await readPage(name)
    const current = compare(name, previous, bytes)
    const html = bytes.toString('utf8')
    checkSchema(name, html)
    checkLinks(name, html)
    checkMedia(name, html)
    assert.equal(digest(current.fields), signature, name + ' diverge da captura de 29/12')
    console.log(route(name), beforeBytes, '→', bytes.length, 'OK')
  } catch (err) {
    failed++
    console.error(route(name), err.message)
  }
}
// A décima origem não faz parte das 14 capturas. Na bancada há um controle local adicional.
const control = join(local, 'controle', 'claude-connector.html')
if (url || existsSync(control) || existsSync(join(target, 'claude-connector.html'))) {
  const extra = await readPage('claude-connector')
  compare('claude-connector', existsSync(control) ? content(readFileSync(control, 'utf8')) : null, extra)
  const html = extra.toString('utf8')
  checkSchema('claude-connector', html)
  checkLinks('claude-connector', html)
  checkMedia('claude-connector', html)
  console.log('/claude-connector', extra.length, 'OK · origem adicional')
}
assert.equal(failed, 0, failed + ' página(s) com falha')
console.log('Páginas leves · texto, títulos, idiomas, tabelas, mídia, JSON-LD, links, orçamento e contraprovas OK')

