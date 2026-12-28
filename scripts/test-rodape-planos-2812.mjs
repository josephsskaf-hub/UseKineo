import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'
import { abrir } from './test-support/tela-viva-2312.mjs'

const files = readdirSync('lib/ui/interface', { recursive: true }).filter(f => f.endsWith('.ts')).map(f => 'lib/ui/interface/' + f)
for (const file of [...files, 'lib/ui/interfaceHindi.ts']) {
  const dict = readFileSync(file, 'utf8')
  for (const label of ['Get started', 'Annual', 'Monthly', 'Sign in to continue', 'Could not start the payment. Please try again.',
    'We could not read your account just now. Nothing was charged. Please try again.', 'That did not work. Please try again.']) {
    assert.equal(dict.split("'" + label + "':").length, 2, file + ' ' + label)
  }
}

const source = readFileSync('app/pricing/PricingClient.tsx', 'utf8')
const footer = source.slice(source.indexOf('  const naoEscolheu ='), source.indexOf('  const pageBody = naLingua'))
const js = ts.transpileModule(footer, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText
const render = new Function('React', 'Link', 'OFFER', 'paisComGratis', js + '\nreturn naoEscolheu')
for (const country of [true, false, undefined, null]) {
  const html = renderToStaticMarkup(render(React, 'a', { copy: { ctaPrimary: 'Start free' } }, country))
  assert.match(html, /href="\/signup"/)
  assert.equal(html.includes('Start free'), country === true)
  assert.equal(html.includes('Get started'), country !== true)
}
const aba = abrir()
await aba.montar(React.createElement(aba.m('components/pricing/PricingAudience').PricingTeamsBlock))
const contact = aba.um(p => p['data-kineo'] === 'pricing-teams-contact', 'Talk to us')
assert.equal(contact.props.href, '/agencies') // a página tem formulário; mailto não abre nada em computador sem programa de e-mail
console.log('ok: grátis só com país confirmado e contato pela página com formulário')
