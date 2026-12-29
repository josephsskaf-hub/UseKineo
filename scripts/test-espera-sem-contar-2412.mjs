#!/usr/bin/env node
// KINEO-SEM-CONTAR-CLIPES-2412 — a espera do filme não conta os clipes do motor ("Filming scene 1 of 1" num filme de quatro planos).
// Offline, sem custo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const ts = createRequire(import.meta.url)('typescript')
const le = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const carrega = (src, deps = {}) => { const m = { exports: {} }; new Function('module', 'exports', 'require', ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText)(m, m.exports, (d) => { if (!(d in deps)) throw Error('dependência nova: ' + d); return deps[d] }); return m.exports }
const jsx = (type, props) => ({ type, props: props ?? {} })
const React = { jsx, jsxs: jsx, Fragment: 'F' }
const A = { frase: le('lib/create/fluxoDoFilme.ts'), espera: le('components/fluxoA/Espera.tsx'), copia: le('components/fluxoA/useFluxoCopy.ts'), textos: le('lib/ui/fluxoACopy.json'), palco: le('components/premiere/Premiere.tsx') }

function confere(a) {
  const { fraseDoEstado } = carrega(a.frase), textos = JSON.parse(a.textos)
  for (let total = 1; total <= 10; total++) for (let prontas = 0; prontas < total; prontas++) assert.equal(fraseDoEstado({ fase: 'fal_polling', prontas, total }), 'Filming your scenes')
  assert.match(fraseDoEstado({ fase: 'fal_polling', prontas: 2, total: 2 }), /^All scenes filmed/)
  assert.equal(fraseDoEstado({ fase: 'generating', prontas: 0, total: 0 }), 'Getting your scenes ready to film')
  assert.match(fraseDoEstado({ fase: 'fal_polling', prontas: 0, total: 1, reconectando: true }), /^Reconnecting/)

  for (const lingua of ['en', ...Object.keys(textos)]) for (const total of [1, 2, 4]) {
    const copia = carrega(a.copia, { '@/components/InterfaceLanguage': { useInterfaceLanguage: () => lingua, useUiCopy: () => (en) => en }, '@/lib/ui/useTextosCriacao': { useTextosCriacao: idioma => ({ fluxo: (textos)[idioma] }) }, '@/lib/ui/criacao/ideias.json': { default: {} } })
    const { EsperaNoFluxo } = carrega(a.espera, { 'react/jsx-runtime': React, './useFluxoCopy': copia, './Palco': { Cartas: 'Cartas', LugarDoAviso: 'Aviso', tamanhoDoTexto: () => 'g' }, '@/lib/renderWaitCopy': { renderWaitTimeOnly: () => null }, '@/lib/growth/fotosDaEspera2712': { mostraAsFotos2712: () => false } })
    const itens = Array.from({ length: total }, (_, i) => ({ key: 's' + i, label: 'Scene ' + (i + 1), status: i ? 'working' : 'ready', url: null }))
    const falas = [], barras = []
    const anda = (n) => { if (typeof n === 'string' || typeof n === 'number') falas.push(String(n)); else if (Array.isArray(n)) n.forEach(anda); else if (n?.props) { if (n.props.role === 'progressbar') barras.push(n.props['aria-valuenow']); anda(n.props.children) } }
    anda(EsperaNoFluxo({ frase: fraseDoEstado({ fase: 'fal_polling', prontas: 1, total: total + 1 }), titulo: 'The lighthouse', itens, prontas: 1, limpa: () => false, proteger: true, aviso: null, rotulo: 'R' }))
    assert.ok(!falas.some((f) => /\d/.test(f)), `${lingua}, ${total}: ${falas.join(' | ')}`)
    if (lingua !== 'en') assert.ok(!falas.includes('Filming your scenes'), 'traduzida em ' + lingua)
    assert.equal(barras.length, total > 1 ? 1 : 0, 'a barra continua mostrando o avanço')
  }
  const filme = a.palco.slice(a.palco.indexOf("if (props.layout === 'palco')"), a.palco.indexOf("aria-label={`Your ${NOUN[surface]} is being made`} aria-live=\"polite\">"))
  assert.ok(filme.length > 500 && !filme.includes('of {total} ready') && filme.includes('data-premiere-pct'))
}
confere(A)
const mutantes = [
  ['conta na frase', 'frase', "return 'Filming your scenes'", 'return `Filming scene ${s.prontas + 1} of ${s.total}`'],
  ['conta embaixo da barra', 'espera', '</ol>}', '</ol>}<p>{prontas} / {total}</p>'],
  ['sem espanhol', 'textos', '"Filming your scenes": "Rodando tus escenas",', ''],
  ['conta no palco', 'palco', "          <p className={s.palcoFrase} data-premiere-status=\"\">", "          <span>{ready} of {total} ready</span><p className={s.palcoFrase} data-premiere-status=\"\">"],
]
for (const [nome, k, de, para] of mutantes) { assert.ok(A[k].includes(de), 'mutante sem alvo: ' + nome); assert.throws(() => confere({ ...A, [k]: A[k].replace(de, () => para) }), undefined, 'mutante vivo: ' + nome) }
console.log(`PASS espera sem contar clipes · ${mutantes.length}/${mutantes.length} mutantes mortos`)
