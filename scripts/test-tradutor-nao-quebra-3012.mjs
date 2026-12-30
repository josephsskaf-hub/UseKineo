// TRADUTOR-NAO-QUEBRA-3012. Sem serviços externos. --edge e --visual usam Edge, esbuild e playwright-core instalados.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const script = createOfflineLoader()('lib/tradutor2912.ts').TRADUTOR_2912
const privado = 'texto-privado'
const enviados = []
const memoria = new Map()
const sessionStorage = {
  getItem: key => memoria.get(key) ?? null,
  setItem: (key, value) => memoria.set(key, value),
}
const location = { pathname: '/library/' + privado, search: '?prompt=' + privado }
let consultas = 0
const document = {
  documentElement: { className: '', lang: 'ru' },
  querySelector() { consultas++; return null },
}
function visita(fonte, antes = false) {
  class Node {
    constructor() { this.parentNode = null; this.nodeType = 3 }
    removeChild(no) {
      if (no.parentNode !== this) throw new DOMException('The object can not be found here.', 'NotFoundError')
      no.parentNode = null
      return no
    }
    insertBefore(no, ref) {
      if (ref && ref.parentNode !== this) throw new DOMException('The object can not be found here.', 'NotFoundError')
      no.parentNode = this
      this.ref = ref
      return no
    }
  }
  const window = { document, location, Node, WeakMap, sessionStorage }
  Function('window', fonte)(window)
  const pai = new Node(), outro = new Node(), texto = new Node(), novo = new Node()
  const ligar = createOfflineLoader({
    globals: { window, location, document, sessionStorage, fetch: async (_, init) => {
      enviados.push({ ...JSON.parse(init.body), politica: init.referrerPolicy })
      return { ok: true, json: async () => ({ stored: true }) }
    } },
  })('lib/quebra2912.ts').contarContencao3012
  if (!antes) ligar()
  return { pai, outro, texto, novo, ligar }
}
const { pai, outro, texto, novo, ligar } = visita(script, true)
for (let i = 0; i < 10_000; i++) {
  assert.equal(pai.insertBefore(texto, null), texto)
  assert.equal(pai.removeChild(texto), texto)
}
assert.deepEqual([consultas, memoria.size, enviados.length], [0, 0, 0])
outro.insertBefore(texto, null)
assert.equal(pai.removeChild(texto), texto)
assert.equal(texto.parentNode, outro)
assert.equal(pai.insertBefore(novo, texto), novo)
assert.equal(pai.ref, null)
assert.equal(novo.parentNode, pai)
assert.equal(enviados.length, 0)
location.pathname = '/pricing'
ligar()
ligar()
const volta = visita(script)
volta.pai.removeChild(volta.texto)
assert.equal(enviados.length, 1)
const [evento] = enviados
assert.equal(evento.name, 'dom_trocado_contido')
assert.equal(evento.politica, 'no-referrer')
assert.equal(evento.path, '/library/…')
assert.deepEqual(evento.metadata, { tipo: 'removeChild', traduzida: false })
assert.ok(!JSON.stringify(enviados).includes(privado))
memoria.clear()
document.documentElement.className = 'translated-rtl'
const insercao = visita(script)
insercao.pai.insertBefore(insercao.novo, insercao.texto)
assert.deepEqual(enviados[1].metadata, { tipo: 'insertBefore', traduzida: true })
assert.ok(readFileSync('components/VisitPageSignal.tsx','utf8').includes('useEffect(contarContencao3012, [])'))
for (const tipo of ['removeChild', 'insertBefore']) {
  const m = visita('')
  assert.throws(() => tipo === 'removeChild' ? m.pai.removeChild(m.texto) : m.pai.insertBefore(m.novo, m.texto),
    { name: 'NotFoundError' }, 'tirar a proteção deve reprovar ' + tipo)
}

// Coletor real, armazenamento em memória, inclusive com entrada adulterada.
const salvos = []
const { POST } = createOfflineLoader({
  env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline' },
  globals: { Headers },
  mocks: {
    'next/server': { NextResponse: { json: v => v } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } }) },
    '@supabase/supabase-js': { createClient: () => ({ from: () => ({ insert(row) { salvos.push(row); return {} } }) }) },
    stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} },
  },
})('app/api/events/route.ts')
const enviar = metadata => POST({
  nextUrl: { hostname: 'example.invalid' }, headers: new Headers({ 'user-agent': 'Mozilla/5.0 Chrome/130.0' }),
  json: async () => ({ name: evento.name, path: '/go/' + privado + '?id=' + privado, metadata }),
})
assert.equal((await enviar({ tipo: privado, traduzida: false })).stored, false)
assert.equal((await enviar({ tipo: 'removeChild', traduzida: privado })).stored, false)
assert.equal((await enviar({ ...evento.metadata, texto: privado })).stored, true)
assert.equal(salvos.length, 1)
assert.equal(salvos[0].path, '/go/…')
assert.equal(salvos[0].metadata.tipo, 'removeChild')
assert.equal(salvos[0].metadata.traduzida, false)
assert.ok(!JSON.stringify(salvos).includes(privado))
console.log('OK DOM, dois mutantes sem proteção, fila anterior ao React, visita, coletor e privacidade')
if (process.argv.some(a => ['--edge', '--visual', '--local', '--custo'].includes(a))) {
  await import('./test-support/tradutor-nao-quebra-3012.mjs')
}
