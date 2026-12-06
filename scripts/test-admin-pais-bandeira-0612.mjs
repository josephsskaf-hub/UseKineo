// Offline: mount the live table with fictional visitors. Both country cells must keep their separate context.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const source = fs.readFileSync('components/LiveNowPanel.tsx', 'utf8')
const names = require('../lib/admin/countryNames.pt-BR.json')
const empty = () => null
const visitors = [' se ', 'US', null, '??', 'ZZ'].map((country, i) => ({
  country, user_id: String(i), email: 'demo' + i, heat: 1, did: ['Library'],
  videos: 1, ledgerGap: 0, minutes_ago: 2, hoursOld: 24, source: 'ChatGPT',
}))
const mocks = {
  'react/jsx-runtime': require('react/jsx-runtime'),
  '@/lib/admin/countryNames.pt-BR.json': names,
  '@/components/admin/LiveNowData': { useLiveNow: () => ({ data: { online: visitors, recentes: [] } }) },
  './admin/VisitJourneyDetails': empty,
  '@/lib/admin/visitJourney': { finalPaths: () => [] },
  '@/components/admin/PessoaLink': { EmailBotao: empty, PessoaLink: ({ children }) => children },
  '@/components/admin/NumerosEmpresa': { NumerosDaEmpresa: empty, UltimosCadastros: empty, useNumerosEmpresa: () => ({}) },
  '@/components/admin/PlacarFilmeGratis': { PlacarFilmeGratis: empty },
}

function verify(text) {
  const compiled = ts.transpileModule(text, { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } })
  const exports = {}
  vm.runInNewContext(compiled.outputText, { exports, require: id => {
    assert.ok(Object.hasOwn(mocks, id), 'unexpected dependency ' + id)
    return mocks[id]
  } })
  const html = renderToStaticMarkup(React.createElement(exports.default))
  const rows = [...html.matchAll(/<tr[^>]+data-presence="online"[^>]*>([\s\S]*?)<\/tr>/g)]
  assert.equal(rows.length, visitors.length)
  for (const [i, row] of rows.entries()) {
    for (const label of ['Quem', 'Origem']) {
      const cell = row[1].match(new RegExp('<td data-label="' + label + '"[^>]*>([\\s\\S]*?)</td>'))[1]
      if (i < 2) {
        const iso = i === 0 ? 'se' : 'us'
        assert.ok(cell.includes('/admin-flags/' + iso + '.svg'), label + ': local flag')
        assert.ok(cell.includes(i === 0 ? 'Suécia' : 'Estados Unidos'), label + ': localized name')
        assert.ok(cell.includes('<small>' + iso.toUpperCase() + '</small>'), label + ': small ISO')
      } else {
        assert.ok(cell.includes('país não identificado'), label + ': unknown country')
        assert.doesNotMatch(cell, /admin-flags|\?\?/)
      }
      assert.ok(cell.includes(label === 'Quem' ? 'demo' + i : 'ChatGPT'), 'preserve original context')
    }
  }
}
test('country and attribution in both live-table cells', () => verify(source))
test('catalog matches local artwork', () => {
  const files = fs.readdirSync('public/admin-flags').filter(f => f.endsWith('.svg')).sort()
  assert.deepEqual(files, Object.keys(names).map(c => c.toLowerCase() + '.svg').sort())
  for (const f of files) {
    const svg = fs.readFileSync('public/admin-flags/' + f, 'utf8')
    assert.match(svg, /<svg\b/)
    assert.doesNotMatch(svg, /<script\b|(?:href|src)=["'](?:https?:|\/\/)|\bonload=/i)
  }
})
test('regressions of the two surfaces and unknown data are detected', () => {
  const changes = [
    ["<PaisDaVisita country={v.country} />{' '}", "{v.country}{' '}", /Quem: local flag/],
    ["<PaisDaVisita country={v.country} />{v.source", "{v.country}{v.source", /Origem: local flag/],
    ['país não identificado', '??', /unknown country/],
  ]
  for (const [before, after, error] of changes) {
    const mutant = source.replace(before, after)
    assert.notEqual(mutant, source)
    assert.throws(() => verify(mutant), error)
  }
})

