// The phone version of /admin puts sales, today and warnings first; the desktop order stays as it was.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const css = read('components/admin/painel/painel.css'), tela = read('components/admin/painel/Painel.tsx')
const checks = (c, t) => {
  const corte = c.indexOf('@media(max-width:900px)'), pc = c.slice(0, corte), cel = c.slice(corte)
  const ordem = s => Number(cel.match(new RegExp(s.replace(/[.*()#>:]/g, '\\$&') + ' \\{ order:(\\d)'))?.[1] ?? NaN)
  return [
    /\.pn-so, \.pn-cel \{ display:none \}/.test(pc),
    // Apenas o selo e a referência podem ocupar a grade interna do cartão no computador.
    !/order:\d/.test(pc.replace(/border:/g, '')) && !/display:contents/.test(pc.replace('.pn .pn-sinais .pn-comparacao, .pn .pn-motor-semana .pn-comparacao { display:contents }', '')),
    ordem('.pn-w>:is(.pn-topo,.pn-frente,.pn-hero)') < ordem('.pn-cel') && ordem('.pn-cel') < ordem('.pn-w .pn-atencao') && ordem('.pn-w .pn-atencao') < ordem('.pn-venda>:not(.pn-atencao)'),
    ordem('.pn-venda>:not(.pn-atencao)') < ordem('#pessoas') && ordem('#pessoas') < ordem('.pn-w>*') && ordem('.pn-w>*') < ordem('#mudancas'),
    ['Nota dos filmes', 'Contas hoje', 'Filmes hoje', 'Abriram o pagamento'].every(x => t.slice(t.indexOf('function HojeNoCelular'), t.indexOf('function Cartao(')).includes(`'${x}'`)),
    /mediaDasNotas\(dias\.slice\(-7\)\)/.test(t) && /<HojeNoCelular bloco=\{dias\} \/>/.test(t),
  ]
}
assert.deepEqual(checks(css, tela), Array(6).fill(true))
for (const [a, b] of [['.pn-cel { order:1', '.pn-cel { order:5'], ['.pn-so, .pn-cel { display:none }', '.pn-so { display:none }'], ['.pn-w .pn-atencao { order:2 }', '']]) {
  assert.ok(css.includes(a)); assert.ok(checks(css.replace(a, b), tela).includes(false), a)
}
const file = 'components/admin/painel/Painel.tsx'
const { HojeNoCelular } = createOfflineLoader({
  mocks: { 'react/jsx-runtime': jsx },
  source: (f, s) => f !== file ? s : `
    import { mediaDasNotas, META_NOTA } from '@/lib/admin/painel/contas'
    import { Comparacao } from './Comparacao'
    const n = (v, casas = 0) => v.toFixed(casas).replace('.', ',')
    export ${s.slice(s.indexOf('function HojeNoCelular('), s.indexOf('function ContasNoTotal('))}`,
})(file)
const dias = [{ contas: 999, filmes: 999, pagamento: 999, notas: 1, soma: 6 }, { contas: 12, filmes: 2, pagamento: 1, notas: 1, soma: 9 }]
const hoje = antes => renderToStaticMarkup(HojeNoCelular({ bloco: { dados: { dias, antes } } }))
const html = hoje({ nota7: 6, hoje: { contas: 10, filmes: 4, pagamento: 0 } })
assert.equal(html.match(/há 7 dias até esta hora:/g)?.length, 4)
assert.match(html, /▲ 25%.*até esta hora: 6,0.*▲ 20%.*até esta hora: 10.*▼ 50%.*até esta hora: 4.*novo.*até esta hora: 0/)
assert.doesNotMatch(html, /ontem|999/)
assert.doesNotMatch(hoje(undefined), /pn-dif|há 7 dias|ontem|999/)
console.log('ok · admin on the phone: most important first, same time seven days ago · 3 mutants caught')
