import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'

const root = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(import.meta.url)
const rule = 'react-hooks/rules-of-hooks'
const eslint = new ESLint({
  cwd: root,
  useEslintrc: false,
  allowInlineConfig: false,
  ignore: false,
  overrideConfig: {
    parser: require.resolve('@typescript-eslint/parser'),
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
    plugins: ['react-hooks'],
    rules: { [rule]: 'error' },
  },
})

const start = performance.now()
const results = await eslint.lintFiles(['{app,components}/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'])
for (const result of results) {
  for (const message of result.messages) {
    if (message.severity !== 2) continue
    console.error(`${path.relative(root, result.filePath)}:${message.line}:${message.column} ${message.message} [${message.ruleId ?? 'parser'}]`)
    process.exitCode = 1
  }
}

// The controls go through the same parser and rule as the application, without writing into the tree.
for (const [name, body, expectedLine] of [
  ['unconditional hook', '  React.useRef(null)\n  if (!ready) return null', null],
  ['hook inside if', '  if (ready) {\n    useEffect(() => {}, [])\n  }', 3],
  ['hook after a different return', '  if (empty) return <Empty />\n  useDeliveryOfferImpression()', 3],
  ['qualified hook', '  if (!ready) return null\n  React.useRef(null)', 3],
]) {
  const [result] = await eslint.lintText(`function Film({ ready, empty }: Props) {\n${body}\n  return <Render />\n}`, {
    filePath: path.join(root, 'components', 'FilmHookControl.tsx'),
  })
  assert.deepEqual(result.messages.map(({ ruleId, line }) => [ruleId, line]),
    expectedLine === null ? [] : [[rule, expectedLine]], name)
}
console.log(`${rule}: ${results.length} files, 3 mutants detected, ${((performance.now() - start) / 1000).toFixed(2)} s`)
