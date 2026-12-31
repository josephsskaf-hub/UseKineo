import { resolveDynamic } from './dynamic-offline.mjs'
// Read/transpile real modules. All network, SDK and storage calls fail closed.
import { AsyncLocalStorage } from 'node:async_hooks'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'
import crypto from 'node:crypto'
// KINEO-AMOSTRA-ANUNCIO-2410 — immutable compilation cache only. Every world still reads source and creates fresh exports/context;
// a different source (including a mutant) has a distinct key and cannot reuse the original compiled program.
const compiledSources = new Map()

// `source(relPath, text)` (opcional) transforma a fonte antes de transpilar — ex.: um guardião histórico que precisa da
// régua da época (scripts/test-support/desfaz-cobertura-15s.mjs). Sem ele, a fonte real, como sempre.
// This wall-clock limit also covers recursively transpiling dependency trees.
// Leave the CI budget unchanged while supporting low-priority Windows runs.
const moduleTimeout = process.platform === 'win32' ? 20_000 : 5_000
export function createOfflineLoader({ mocks = {}, env = {}, globals = {}, source: transformSource = /** @type {null | ((file: string, text: string) => string)} */ (null), evaluationTimeoutMs = moduleTimeout } = {}) {
  const root = process.cwd(), cache = new Map()
  // Uma base Git pode importar um módulo que ainda não existe nesta árvore.
  const fromBase = file => transformSource?.gitFiles?.has(path.relative(root, file).split(path.sep).join('/'))
  const unavailable = name => { throw new Error(`Offline test forbids ${name}`) }
  const external = {
    'node:crypto': crypto, crypto,
    openai: { __esModule: true, default: class { constructor() { unavailable('OpenAI') } }, toFile: () => unavailable('toFile') },
    '@supabase/supabase-js': { createClient: () => unavailable('Supabase') },
    ...mocks,
  }
  const context = {
    Buffer, URL, URLSearchParams, TextEncoder, TextDecoder,
    process: { env: { ...env } },
    console: { log() {}, warn() {}, error() {} },
    fetch: () => unavailable('network'),
    setTimeout: () => unavailable('timer'), clearTimeout() {},
    ...globals,
  }
  function load(specifier, parent = root) {
    if (Object.hasOwn(external, specifier)) return external[specifier]
    if (specifier === 'node:async_hooks') return { AsyncLocalStorage } // VOZ-INGLES-TEMPO-2612 — peça do próprio Node, sem rede nem relógio
    let filename = specifier.startsWith('@/') ? path.join(root, specifier.slice(2))
      : specifier.startsWith('.') ? path.resolve(parent, specifier) : path.resolve(root, specifier)
    if (!filename.startsWith(root + path.sep)) throw new Error(`Module outside test workspace: ${specifier}`)
    if (/\.json$/.test(filename) && fs.existsSync(filename)) return JSON.parse(fs.readFileSync(filename, 'utf8')) // KINEO-APRESENTADORES-2410
    if (!fs.existsSync(filename) && !fromBase(filename)) filename += fs.existsSync(filename + '.ts') || fromBase(filename + '.ts') ? '.ts' : '.tsx'
    if ((!fs.existsSync(filename) && !fromBase(filename)) || !/\.tsx?$/.test(filename)) throw new Error(`Unexpected import: ${specifier}`)
    if (cache.has(filename)) return cache.get(filename)
    const exports = {}
    cache.set(filename, exports)
    const raw = fromBase(filename) && !fs.existsSync(filename) ? '' : fs.readFileSync(filename, 'utf8')
    const source = transformSource ? transformSource(path.relative(root, filename).split(path.sep).join('/'), raw.replace(/\r\n/g, '\n')) : raw
    const compileKey = filename + '\0' + source
    let code = compiledSources.get(compileKey)
    if (code === undefined) {
      code = ts.transpileModule(filename.endsWith('.tsx') ? resolveDynamic(source) : source, {
        fileName: filename,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
      }).outputText
      compiledSources.set(compileKey, code)
    }
    vm.runInNewContext(code, {
      ...context, exports, require: name => load(name, path.dirname(filename)),
    }, { timeout: evaluationTimeoutMs, filename })
    return exports
  }
  return load
}
