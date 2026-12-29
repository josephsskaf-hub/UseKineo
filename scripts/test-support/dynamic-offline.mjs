// Nos módulos que só exportam entradas next/dynamic, resolva o componente no
// primeiro acesso. O require é o da própria bancada (inclusive stubs e mutantes).
// Não simula tempo de rede. Formas desconhecidas não viram componentes vazios.
import { readFileSync } from 'node:fs'

export function resolveDynamic(src, includeLocal = false) {
  const declaration = /^import dynamic from '(?:next\/dynamic|@\/components\/CargaLocal)'/m
  if (!declaration.test(src)) return src
  const calls = /^export (?:const (\w+) = |default )dynamic\(\(\) => import\('([^']+)'\)(?:\.then\(m => m\.(\w+)\))?(?:, '\w+')?(?:, typeof window === 'undefined' \? \(\) => require\('([^']+)'\)\.(\w+) : undefined)?\)$/gm
  const local = /^const (\w+) = dynamic\(\(\) => import\('([^']+)'\)\)$/gm
  const source = includeLocal ? src.replace(local, "import $1 from '$2'") : src
  const result = source.replace(calls, (_, name, path, member, serverPath, serverMember) => {
    if (serverPath && (serverPath !== path || serverMember !== (member || 'default'))) throw Error('SSR divergente: ' + path)
    const value = member ? 'm.' + member : 'm.__esModule ? m.default : m'
    return "Object.defineProperty(exports, '" + (name ?? 'default') + "', { enumerable: true, get() { const m = require('" + path + "'); return " + value + " } })"
  })
  if (result === src || /\bdynamic\(/.test(result)) return src
  return result.replace(declaration, 'export {}')
}

// Adaptador dos carregadores que aceitam uma tabela de fontes substitutas.
export function dynamicSources(overrides, files) {
  const result = { ...overrides }
  for (const file of files) {
    result[file] = resolveDynamic(overrides[file] ?? readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r', ''), true)
  }
  return result
}

// Verifique as duas pontas da importação. O nome no JSX, sozinho, não prova a origem.
export function importsPricingExtra(client, name, path, member) {
  const imports = /import\s*\{([^{}]+)\}\s*from\s*'@\/components\/pricing\/ExtrasDosPlanos'/.exec(client)
  if (!imports?.[1].split(',').some(s => s.trim() === name)) return false
  const bridge = readFileSync(new URL('../../components/pricing/ExtrasDosPlanos.tsx', import.meta.url), 'utf8')
  const select = member ? '.then(m => m.' + member + ')' : ''
  const server = ", typeof window === 'undefined' ? () => require('" + path + "')." + (member || 'default') + " : undefined"
  return bridge.split(/\r?\n/).includes("export const " + name + " = dynamic(() => import('" + path + "')" + select + ", '" + name + "'" + server + ")")
}
