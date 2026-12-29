// node scripts/test-folhas-publicas-2912.mjs
// O App Router só espera um stylesheet se o React puder gerenciá-lo como recurso.
// Analise JSX real, sem confundir comentários e trechos de CSS com elementos.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'

const ts = createRequire(import.meta.url)('typescript')

function inspect(file, source, ranges = []) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)
  const sheets = []
  function visit(node) {
    if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && node.tagName.getText(tree) === 'link') {
      const props = node.attributes.properties
      const attrs = new Map(props.filter(ts.isJsxAttribute).map(a => [a.name.getText(tree), a.initializer]))
      const value = name => {
        const attr = attrs.get(name)
        return attr && ts.isJsxExpression(attr) ? attr.expression : attr
      }
      const rel = value('rel'), href = value('href'), order = value('precedence')
      const isPublic = href && ts.isCallExpression(href) && href.expression.getText(tree) === 'folhaPublica'
      if (isPublic || (rel && ts.isStringLiteralLike(rel) && rel.text.toLowerCase().split(/\s+/).includes('stylesheet'))) {
        const at = file + ':' + (tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1)
        assert.equal(rel?.text, 'stylesheet', at + ' rel')
        assert.ok(href, at + ' href')
        assert.ok(order && ts.isStringLiteralLike(order) && order.text.trim(), at + ' sem precedence')
        for (const key of ['onLoad', 'onError', 'disabled']) assert.ok(!attrs.has(key), at + ' conflito com ' + key)
        assert.ok(!props.some(ts.isJsxSpreadAttribute), at + ' propriedades não verificáveis')
        if (isPublic) {
          assert.equal(order.text, 'kineo', at + ' grupo das folhas públicas')
          sheets.push(href.arguments[0]?.text)
          const prop = props.find(p => p.name?.getText(tree) === 'precedence')
          ranges.push([prop.getStart(tree), prop.getEnd()])
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return sheets
}

const found = {}
let broken = 0
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = dir + '/' + entry.name
    if (entry.isDirectory()) scan(file)
    else if (/\.[jt]sx$/.test(file)) {
      const source = readFileSync(file, 'utf8')
      if (!/<link\b/.test(source)) continue
      const ranges = []
      const sheets = inspect(file, source, ranges)
      if (!sheets.length) continue
      found[file] = sheets
      // Retirar o opt-in de cada link isoladamente deve reprovar, inclusive no rodapé alternativo.
      for (const [start, end] of ranges) {
        const altered = source.slice(0, start) + source.slice(end)
        assert.throws(() => inspect(file, altered), /sem precedence/)
        broken++
      }
    }
  }
}
for (const dir of ['app', 'components', 'lib']) scan(dir)
assert.deepEqual(found, {
  'app/KineoLanding.tsx': ['home'],
  'components/seo/PaginaClara.tsx': ['entrada'],
  'components/Footer.tsx': ['rodape', 'rodape'],
})
const sample = props => inspect('exemplo.tsx', 'const x = <link href="/extra.css" rel={"stylesheet"} ' + props + ' />')
assert.throws(() => sample(''), /sem precedence/)
for (const key of ['disabled={false}', 'onLoad={fn}', 'onError={fn}']) {
  assert.throws(() => sample('precedence="kineo" ' + key), /conflito/)
}
// Ao voltar da home, a folha segue no documento. A faixa .klp.kpl-cards
// das páginas de busca não pode herdar a altura mínima da página inteira.
function checkHeight(css) {
  assert.doesNotMatch(css, /(?:^|})\s*\.klp\s*\{[^}]*min-height\s*:\s*100vh/m, 'altura da home nos cards')
  assert.match(css, /:where\(main\)\.klp\s*\{[^}]*min-height\s*:\s*100vh/)
}
const base = readFileSync('app/landingBase.ts', 'utf8')
checkHeight(base)
assert.throws(() => checkHeight(base.replace(':where(main).klp', '.klp')), /altura da home nos cards/)
console.log('Folhas públicas OK ·', broken, 'remoções isoladas, folha nova solta, três conflitos e altura indevida detectados')

// Com um diretório de respostas do Next, valide também a posição final, a ordem e a deduplicação.
// A execução normal no GitHub funciona sem capturas ou servidor local.
const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
// O App Router do Next em produção deve entregar os recursos no head já no SSR.
// A ordem abaixo é a observada na página, depois das folhas geradas pelo Next.
function checkStyles(name, doc) {
  const expected = []
  if (name === 'home') expected.push('home')
  const errors = new Set(['ai-shorts-generator', 'ai-story-video-generator'])
  if (errors.has(name) || ['chatgpt', 'faceless-video-generator', 'text-to-video-shorts'].includes(name)) expected.push('entrada')
  if (!errors.has(name) && !['pricing', 'made-with-kineo', 'originals', 'create_film', 'create_cartoon'].includes(name)) expected.push('rodape')
  const sheets = []
  for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) {
    const href = link.getAttribute('href')
    if (!href.startsWith('/estilos/')) {
      assert.equal(sheets.length, 0, name + ' folha posterior a /estilos/')
      continue
    }
    assert.equal(link.parentNode.tagName, 'HEAD', name + ' folha solta no corpo')
    assert.equal(link.getAttribute('data-precedence'), 'kineo', name + ' folha sem precedência')
    assert.match(href, /^\/estilos\/[a-z]+\.css\?v=[^&]+$/)
    sheets.push(href.split('/')[2].split('.')[0])
  }
  assert.deepEqual(sheets, expected, name + ' ordem ou repetição das folhas')
}

const example = '<link rel="stylesheet" href="/estilos/entrada.css?v=1" data-precedence="kineo">'
const verify = (head, body = '') => checkStyles('ai-shorts-generator', parse('<html><head>' + head + '</head><body>' + body + '</body></html>'))
verify(example)
assert.throws(() => verify('', example), /solta no corpo/)
assert.throws(() => verify(example + example), /repetição/)
assert.throws(() => verify(example.replace('data-precedence', 'id')), /sem precedência/)
if (process.argv[2]) {
  for (const name of [
    'home', 'ai-video-generator', 'text-to-video-shorts', 'faceless-video-generator', 'pricing',
    'chatgpt', 'create_cartoon', 'create_film', 'how-to-make-ai-videos-in-claude', 'kineo-in-claude',
    'made-with-kineo', 'originals', 'ai-shorts-generator', 'ai-story-video-generator', 'claude-connector',
  ]) checkStyles(name, parse(readFileSync(join(process.argv[2], name + '.html'), 'utf8')))
  console.log('Folhas de 15 respostas Next no head, em ordem e sem repetição')
}
