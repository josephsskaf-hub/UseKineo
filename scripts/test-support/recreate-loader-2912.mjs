// Offline helpers for the Recreate suites. Source files are immutable in one run.
// Distinct overrides compile separately. Mocks and module state are never shared.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const read = file => readFileSync(path.join(ROOT, file), 'utf8')
const lf = s => s.replace(/\r\n/g, '\n')
const originais = new Map()
export const recreateSource = (o, p) => {
  if (Object.hasOwn(o, p)) return lf(o[p])
  if (!originais.has(p)) originais.set(p, lf(read(p)))
  return originais.get(p)
}
// Same CommonJS loading rules as docs/recreate-0911/test-recreate.cjs.
// The page, hooks and spies have different stubs. Only share file names and
// compiled functions. Each loader owns its exports, including circular imports.
const arquivosTS = new Map()
const executaveis = new Map()
export function loader(dubles = {}, overrides = {}) {
  const instancias = new Map()
  function load(file) {
    if (Object.hasOwn(dubles, file)) return dubles[file]
    if (file.endsWith('.css') || file === 'server-only') return {}
    if (!/\.(tsx?|json)$/.test(file)) {
      if (!arquivosTS.has(file)) arquivosTS.set(file, file + (existsSync(path.join(ROOT, file + '.ts')) ? '.ts' : '.tsx'))
      file = arquivosTS.get(file)
    }
    if (instancias.has(file)) return instancias.get(file).exports
    const fonte = recreateSource(overrides, file)
    if (file.endsWith('.json')) return JSON.parse(fonte)
    let variantes = executaveis.get(file)
    if (!variantes) {
      variantes = new Map()
      executaveis.set(file, variantes)
    }
    if (!variantes.has(fonte)) {
      const js = ts.transpileModule(fonte, { fileName: file, compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
      } }).outputText
      variantes.set(fonte, new Function('require', 'module', 'exports', 'process', js))
    }
    const mod = { exports: {} }
    instancias.set(file, mod)
    function req(name) {
      if (Object.hasOwn(dubles, name)) return dubles[name]
      if (name === 'server-only') return {}
      if (name.startsWith('@/')) return load(name.slice(2))
      if (name.startsWith('.')) return load(path.posix.join(path.posix.dirname(file), name))
      return require(require.resolve(name, { paths: [ROOT] }))
    }
    variantes.get(fonte)(req, mod, mod.exports, process)
    return mod.exports
  }
  return load
}
