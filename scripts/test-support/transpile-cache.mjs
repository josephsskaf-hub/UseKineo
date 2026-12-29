// Cache only immutable output for the simple compiler settings used in offline tests.
// A mutated source, a changed filename or different compiler options must compile anew.
// Do not cache diagnostics, transformer functions or extra compiler state.
import ts from 'typescript'

const sources = new Map()
let bytes = 0
const limit = 24 * 1024 * 1024

export function transpileModule(source, options = {}) {
  const compile = () => ts.transpileModule(source, options)
  if (typeof source !== 'string' ||
      Object.keys(options).some(k => k !== 'compilerOptions' && k !== 'fileName') ||
      Object.values(options.compilerOptions ?? {}).some(v =>
        !['string', 'boolean', 'number'].includes(typeof v) || (typeof v === 'number' && !Number.isFinite(v)))) {
    return compile()
  }
  const key = JSON.stringify(options) + '\0' + source
  const cached = sources.get(key)
  if (cached) return { ...cached, diagnostics: [] }

  const result = compile()
  if (result.diagnostics?.length || result.sourceMapText || !Array.isArray(result.diagnostics)) return result
  const size = 2 * (key.length + result.outputText.length)
  if (size <= limit) {
    while (bytes + size > limit) {
      const [oldKey, old] = sources.entries().next().value
      bytes -= 2 * (oldKey.length + old.outputText.length)
      sources.delete(oldKey)
    }
    sources.set(key, { ...result, diagnostics: undefined })
    bytes += size
  }
  return result
}