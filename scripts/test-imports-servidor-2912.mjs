// node scripts/test-imports-servidor-2912.mjs [--json=arquivo]
// O grafo conserva todas as arestas, inclusive import() com caminho literal.
// Não executa a aplicação, não avalia o conteúdo das páginas, não faz build.
import { createRequire } from 'node:module'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { posix } from 'node:path'
import assert from 'node:assert/strict'
const ts = createRequire(import.meta.url)('typescript')
const files = new Set()
function index(dir) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const file = dir + '/' + ent.name
    if (ent.isDirectory() && !ent.name.startsWith('.') && ent.name !== 'node_modules') index(file)
    else if (ent.isFile() && /\.[cm]?[jt]sx?$/.test(file) && !file.endsWith('.d.ts')) files.add(file)
  }
}
for (const dir of ['app', 'components', 'lib']) index(dir)
const roots = [...files].filter(f => /^app\/(?:.*\/)?(?:page|layout|route|template|not-found|default|loading|robots|sitemap|manifest|icon|apple-icon|opengraph-image|twitter-image)\.[jt]sx?$/.test(f))
const extensions = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']
const missing = []
function resolve(from, name) {
  if (!name.startsWith('@/') && !name.startsWith('.')) return
  const base = name.startsWith('@/') ? name.slice(2) : posix.join(posix.dirname(from), name)
  for (const key of [base, base.replace(/\.[cm]?jsx?$/, ''), base + '/index']) {
    for (const ext of extensions) if (files.has(key + ext)) return key + ext
  }
  if (!/\.(?:json|css|scss|png|jpg|webp|svg|woff2?)$/i.test(base)) missing.push([from, name])
}
const clientApis = new Set('useState useEffect useLayoutEffect useInsertionEffect useImperativeHandle useReducer useRef useContext useSyncExternalStore useDeferredValue useTransition useOptimistic useActionState useFormState useFormStatus createContext usePathname useSearchParams useParams useRouter useSelectedLayoutSegment useSelectedLayoutSegments'.split(' '))
function inspect(file, src) {
  const tree = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, false)
  const deps = new Set(), hooks = new Set(), calls = new Set(), variable = []
  let client = false
  for (const st of tree.statements) {
    if (!ts.isExpressionStatement(st) || !ts.isStringLiteral(st.expression)) break
    if (st.expression.text === 'use client') client = true
  }
  function visit(n) {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      const part = n.importClause ?? n.exportClause
      const bindings = part?.namedBindings ?? part
      if (n.isTypeOnly || part?.isTypeOnly || (!part?.name && bindings?.elements?.length && bindings.elements.every(x => x.isTypeOnly))) return
      const name = n.moduleSpecifier?.text
      if (name) deps.add(name)
      if (['react', 'react-dom', 'next/navigation'].includes(name)) {
        for (const e of bindings?.elements ?? []) {
          const symbol = (e.propertyName ?? e.name).text
          if (!e.isTypeOnly && clientApis.has(symbol)) hooks.add(symbol)
        }
      }
    }
    if (ts.isImportEqualsDeclaration(n) && !n.isTypeOnly && ts.isExternalModuleReference(n.moduleReference)) deps.add(n.moduleReference.expression.text)
    if (ts.isCallExpression(n)) {
      const expr = n.expression
      if (expr.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(expr) && expr.text === 'require')) {
        if (n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) deps.add(n.arguments[0].text)
        else variable.push(tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1)
      }
      const name = ts.isIdentifier(expr) ? expr.text : expr.name?.text
      if (/^use[A-Z]/.test(name)) calls.add(name)
      if (clientApis.has(name)) hooks.add(name)
    }
    ts.forEachChild(n, visit)
  }
  visit(tree)
  return { client, deps: [...deps], hooks: [...hooks], calls: [...calls], variable }
}
const sample = inspect('sample.ts', "import type { X } from './skip'; export {t} from './pure'; import('./lazy'); const c = require('./sub'); import { useState as state } from 'react'")
assert.deepEqual(sample.deps, ['./pure', './lazy', './sub', 'react'])
assert.deepEqual(sample.hooks, ['useState'])
assert.equal(inspect('sample.ts', "/* ok */ 'use client'; useState()").client, true)
assert.equal(inspect('sample.ts', "const x='use client'; React.useEffect(fn)").client, false)

const nodes = new Map(), parents = new Map(), queue = [...roots]
for (const file of queue) {
  if (nodes.has(file)) continue
  const node = inspect(file, readFileSync(file, 'utf8'))
  nodes.set(file, node)
  if (node.client) continue
  node.deps = node.deps.map(d => resolve(file, d)).filter(Boolean)
  for (const dep of node.deps) {
    if (!parents.has(dep)) parents.set(dep, new Set())
    parents.get(dep).add(file)
    if (!nodes.has(dep)) queue.push(dep)
  }
}
// Um caminho mínimo por entrada, sem perder as outras cadeias do grafo em caso de reexportações.
function paths(file) {
  const seen = new Set([file]), paths = [[file]]
  for (const path of paths) for (const parent of parents.get(path[0]) ?? []) {
    if (!seen.has(parent)) { seen.add(parent); paths.push([parent, ...path]) }
  }
  return paths.filter(path => roots.includes(path[0]))
}
const issues = [], dynamic = [], boundaries = []
for (const [file, node] of nodes) {
  if (node.client) { boundaries.push(file); continue }
  if (node.variable.length) dynamic.push([file, node.variable])
  const calls = node.calls.filter(x => x !== 'use' && !node.hooks.includes(x))
  if (node.hooks.length || calls.length) issues.push({ file, hooks: node.hooks, calls, paths: paths(file) })
}
const servers = roots.filter(f => !nodes.get(f).client)
assert.ok(servers.length && nodes.has('app/es/made-with-kineo/page.tsx'))
console.log(roots.length, 'entradas,', servers.length, 'de servidor,', nodes.size, 'módulos lidos,', boundaries.length, 'fronteiras de cliente')
for (const issue of issues) console.log(issue.file, ...issue.hooks, ...issue.calls, issue.paths.length, 'entrada(s)', issue.paths[0]?.join(' → '))
console.log('Importações sem literal', JSON.stringify(dynamic))
console.log('Importações locais não resolvidas', JSON.stringify(missing))
const report = process.argv.find(arg => arg.startsWith('--json='))?.slice(7)
if (report) writeFileSync(report, JSON.stringify({ servers, issues, dynamic, missing, boundaries, graph: Object.fromEntries([...nodes].map(([f, n]) => [f, n.client ? [] : n.deps])) }, null, 2))
assert.deepEqual(issues.map(i => i.file), [], 'Ganchos do cliente acessíveis pelo servidor')
assert.deepEqual(missing, [], 'Revisar os caminhos locais não resolvidos')
assert.deepEqual(dynamic, [], 'Revisar as dependências sem caminho literal')
assert.equal(nodes.get('lib/home/vitrineTexto.ts')?.client, false, 'A página espanhola precisa dos dados no servidor')
assert.ok(paths('lib/home/vitrineTexto.ts').some(p => p[0] === 'app/es/made-with-kineo/page.tsx'))
for (const file of ['lib/home/homeZeroTexto.ts', 'lib/home/useTextoDaVitrine.ts']) {
  assert.ok(inspect(file, readFileSync(file, 'utf8')).client, file + ' precisa de use client')
  assert.equal(parents.has(file), false, file + ' não é uma dependência do servidor')
}
