// The phone version of /admin puts sales, today and warnings first; the desktop order stays as it was.
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const css = read('components/admin/painel/painel.css'), tela = read('components/admin/painel/Painel.tsx')
const checks = (c, t) => {
  const corte = c.indexOf('@media(max-width:900px)'), pc = c.slice(0, corte), cel = c.slice(corte)
  const ordem = s => Number(cel.match(new RegExp(s.replace(/[.*()#>:]/g, '\\$&') + ' \\{ order:(\\d)'))?.[1] ?? NaN)
  return [
    /\.pn-so, \.pn-cel \{ display:none \}/.test(pc),
    !/order:\d/.test(pc.replace(/border:/g, '')) && !/display:contents/.test(pc),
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
console.log('ok · admin on the phone: most important first · 3 mutants caught')
