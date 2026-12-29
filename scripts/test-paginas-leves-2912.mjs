// node scripts/test-paginas-leves-2912.mjs [diretório de HTMLs novos | http://127.0.0.1:3000]
// Prova de HTML descomprimido em bytes, inclusive scripts Flight, sem tirar nada antes da pesagem.
// As capturas originais ficam fora do Git. O contrato guarda também a assinatura do conteúdo
// para que o CI possa comparar uma renderização nova sem publicar as capturas no repositório.
import { checkMedia } from './test-support/midia-paginas-2912.mjs'
import { checkSchema } from './test-support/schema-paginas-2912.mjs'
import { checkLinks } from './test-support/links-paginas-2912.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const scripts = dirname(fileURLToPath(import.meta.url))
const local = join(scripts, '.obra-local')
const beforeDir = join(local, 'html')
const github = process.env.GITHUB_ACTIONS === 'true'
const target = process.argv[2] || (!github && join(local, 'depois'))
const withOriginals = !github && existsSync(beforeDir)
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
// Âncoras originais em ordem, inclusive repetições. Os 20 novos pares têm contrato próprio.
const originalLinks = {
  "ai-shorts-generator": "e73cd1ab7722e0402cdb3fe0037251c1f7caa3290098b79c6d7c5aec97602d9a",
  "ai-story-video-generator": "e73cd1ab7722e0402cdb3fe0037251c1f7caa3290098b79c6d7c5aec97602d9a",
  "ai-video-generator": "7cc2b718cb4fc603047b573e8485cc571b4ea62ca3a20cd069ce4d3521856d54",
  "chatgpt": "0fc51132d90259cfd9de3c80832aa5dda8a7bc4911e409afb8128afe9a91b7e8",
  "create_cartoon": "321a08cac0feebd5e31a73f8d8b218e0eafa3f94b95d7c6604af9c1b003b83bc",
  "create_film": "123d44b0ddb0f7d81b0138b6efba43ab3af5364842bb751d7a5b4d6d2d58675f",
  "faceless-video-generator": "cbd6927e1ae82f137100a153f1e2a6cda1b472dd31e3a5280fe1bc50384d63c4",
  "home": "561c912f23e7f74d19591a0a71fbf6589b37b2099a43008e13e6558dc681a6c9",
  "how-to-make-ai-videos-in-claude": "f31ae2351b919699fd750e465a5ee1f4493935f0511d0fb4c31001dd656cdfa6",
  "kineo-in-claude": "43e991e51cbdc3f40bcab0e6e4343ad88763d60de458edcaec7b66801963002e",
  "made-with-kineo": "e0369c1d7de44029ec1bb1decb32f554caa96fccdac974e1356ad80cffa42fd9",
  "originals": "4f91aa6c4bbb8a2c92157ba97f8a6be5a2ba918264d4661d14c78a1d8c2fb170",
  "pricing": "d7278010fa92ac59daf0ad8164a052102188a930468651346b9bd89500699c80",
  "text-to-video-shorts": "21d6da552fa68d3eebbc492035d548315be45751868ee9327e218b93b5b6267d",
  "claude-connector": "67011f44ae9700b22b186f54335bdb2fed7dfe512e64dadaea35362af38e8db1"
}
const connectorSignature = 'd96835cdaa77f91d4d28e2a5b23ec026fb3ac067b2404b547f9b847cb4c126a1'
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
  const anchors = body.querySelectorAll('a[href]')
  const links = anchors.map(el => [el.getAttribute('href'), norm(el.text)])
  const oldLinks = links.filter((_, i) => !anchors[i].classNames.split(/\s+/).includes('kn-context-link'))
  return { fields, links, oldLinks }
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

// No GitHub, sem argumentos, nunca aceite capturas anteriores como prova do código atual.
// O processo separado não herda flags comerciais, credenciais ou carregadores de tsx.
function renderOnRunner() {
  assert.ok(github, 'Montagem exclusiva do GitHub Actions')
  const support = join(scripts, 'test-support')
  const dir = mkdtempSync(join(support, '.paginas-2912-'))
  const names = [...pages, 'claude-connector']
  const env = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'SystemRoot', 'TEMP', 'TMP', 'GITHUB_ACTIONS'].flatMap(
    key => process.env[key] ? [[key, process.env[key]]] : []
  ))
  try {
    execFileSync(process.execPath, [join(support, 'render-paginas-2912.cjs'), dir, ...names], {
      cwd: dirname(scripts), windowsHide: true, stdio: 'inherit', env,
    })
    return new Map(names.map(name => [name, readFileSync(join(dir, name + '.html'))]))
  } finally {
    assert.equal(dirname(dir), support)
    rmSync(dir, { recursive: true, force: true })
  }
}

async function readPage(name) {
  if (rendered) return rendered.get(name)
  if (!url) return readFileSync(join(target, name + '.html'))
  const res = await fetch(new URL(route(name), target), { redirect: 'error', headers: { 'x-vercel-ip-country': 'BR' } })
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

const rendered = target ? null : renderOnRunner()
if (rendered) console.log('GitHub · respostas Next geradas neste ensaio')
else if (!url) console.log('HTML salvo em', target)
let failed = 0
for (const name of pages) {
  try {
    const [beforeBytes, signature] = reference[name]
    const file = join(beforeDir, name + '.html')
    const original = withOriginals ? readFileSync(file) : null
    const previous = original ? content(original.toString('utf8')) : null
    if (previous) {
      assert.equal(original.length, beforeBytes, name + ' peso da captura original alterado')
      assert.equal(digest(previous.fields), signature, name + ' original diverge da captura de 29/12')
    }
    const bytes = await readPage(name)
    const current = compare(name, previous, bytes)
    assert.equal(digest(current.oldLinks), originalLinks[name], name + ' alterou as âncoras originais')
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
if (rendered || url || (withOriginals && existsSync(control)) || existsSync(join(target, 'claude-connector.html'))) {
  const extra = await readPage('claude-connector')
  const current = compare('claude-connector', withOriginals && existsSync(control) ? content(readFileSync(control, 'utf8')) : null, extra)
  assert.equal(digest(current.fields), connectorSignature, 'conteúdo da origem adicional')
  assert.equal(digest(current.oldLinks), originalLinks['claude-connector'], 'âncoras da origem adicional')
  const html = extra.toString('utf8')
  checkSchema('claude-connector', html)
  checkLinks('claude-connector', html)
  checkMedia('claude-connector', html)
  console.log('/claude-connector', extra.length, 'OK · origem adicional')
}
assert.equal(failed, 0, failed + ' página(s) com falha')
console.log('Páginas leves · texto, títulos, idiomas, tabelas, mídia, JSON-LD, links, orçamento e contraprovas OK')

