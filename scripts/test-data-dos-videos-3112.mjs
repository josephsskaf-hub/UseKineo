import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import ts from 'typescript'
import { offlineModules, root, source } from './gpt24h-offline-support.mjs'

const helper = 'lib/seo/dataDoVideo3112.ts'
const { dataDoVideo } = offlineModules()(helper)
function checkDate(format) {
  assert.equal(format('2024-02-29'), '2024-02-29T00:00:00+00:00')
  assert.equal(format('2026-12-31T23:59:01.123'), '2026-12-31T23:59:01.123+00:00')
  for (const iso of ['2026-07-16T00:00:00.000Z', '2026-12-31T23:55:00-03:00', '2026-10-01T12:30+05:30'])
    assert.equal(format(iso), iso)
  for (const bad of [null, undefined, '', ' ', 0, '2025-02-29', '2026-04-31', '2026-13-01', '2026-12-31T24:00', '2026-12-31T10:00+15:00']) {
    assert.equal(format(bad), undefined)
    assert.equal(JSON.stringify({ uploadDate: format(bad) }), '{}')
  }
}
checkDate(dataDoVideo)

function inspect(file, code) {
  const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true)
  let count = 0
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const field = key => node.properties.find(p => p.name?.text === key)?.initializer
      if (field('@type')?.text === 'VideoObject') {
        const value = field('uploadDate')
        assert.ok(value && ts.isCallExpression(value) && value.expression.getText() === 'dataDoVideo'
          && value.arguments.length === 1, file + ' uploadDate')
        assert.match(code, /import \{ dataDoVideo \} from ['"]@\/lib\/seo\/dataDoVideo3112['"]/)
        count++
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return count
}
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', 'app', 'components', 'lib'],
  { cwd: root, encoding: 'utf8', maxBuffer: 8 << 20 }).split('\0')
let total = 0
for (const file of files.filter(f => /\.[cm]?[jt]sx?$/.test(f))) {
  const code = source(file)
  if (code.includes('VideoObject')) total += inspect(file, code)
}
assert.equal(total, 14)
for (const replacement of ["day + 'T00:00:00'", "'2024-02-28T00:00:00+00:00'"]) {
  const mutant = source(helper).replace("day + 'T00:00:00+00:00'", replacement)
  assert.throws(() => checkDate(offlineModules({ replacements: { [helper]: mutant } })(helper).dataDoVideo), assert.AssertionError)
}
const page = 'app/ai-video-generator/for/[slug]/page.tsx'
assert.throws(() => inspect(page, source(page).replace("dataDoVideo('2026-09-07')", "'2026-09-07'")), /uploadDate/)
console.log(total + ' VideoObject verificados, 3 mutantes rejeitados')
