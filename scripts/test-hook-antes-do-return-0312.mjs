// KINEO-HOOK-ANTES-DO-RETURN-0312 — guardião do tombo de 03/12.
// O commit f33619c8b (03/12 08:24) pôs `useDeliveryOfferImpression(...)` DEPOIS do return antecipado
// `if (entryView !== 'render') { return (...) }` do GenerateClient. Quando entryView vira 'render', a contagem de hooks muda
// e o React derruba a tela (erro 310, "Rendered more hooks than during the previous render"): todo filme quebrava logo depois
// de "Writing your script". Este guardião prova que NENHUM hook é chamado no corpo do componente depois daquele return.
import fs from 'node:fs'
import assert from 'node:assert/strict'

const ARQ = 'app/(dashboard)/generate/GenerateClient.tsx'
const HOOK = /(^|[^.\w])use[A-Z][A-Za-z0-9]*\s*(<[^>]*>)?\(/

function hooksDepoisDoReturn(texto) {
  const L = texto.split(/\r?\n/)
  const ini = L.findIndex((l) => /^export default function GenerateClient\(/.test(l))
  assert.ok(ini >= 0, 'achou o componente GenerateClient')
  const ret = L.findIndex((l, i) => i > ini && /^  if \(entryView !== 'render'\) \{$/.test(l))
  assert.ok(ret > ini, "achou o return antecipado `if (entryView !== 'render') {`")
  const fim = L.findIndex((l, i) => i > ret && /^}$/.test(l))
  assert.ok(fim > ret, 'achou o fim do componente')
  const achados = []
  for (let i = ret + 1; i < fim; i++) {
    const l = L[i]
    // só o corpo do componente (2 espaços): declaração ou chamada direta; JSX e callbacks ficam mais fundos
    if (!/^  \S/.test(l) || /^  \/\//.test(l)) continue
    if (HOOK.test(l)) achados.push(`${i + 1}: ${l.trim().slice(0, 120)}`)
  }
  return { achados, ret: ret + 1, fim: fim + 1 }
}

const real = fs.readFileSync(ARQ, 'utf8')
const r = hooksDepoisDoReturn(real)
assert.deepEqual(r.achados, [], `hook chamado depois do return antecipado (linha ${r.ret}):\n${r.achados.join('\n')}`)

// o hook da oferta existe e mora ANTES do return
const linhas = real.split(/\r?\n/)
const hookLinha = linhas.findIndex((l) => l.startsWith('  const fullVersionOfferRef = useDeliveryOfferImpression(')) + 1
assert.ok(hookLinha > 0 && hookLinha < r.ret, `useDeliveryOfferImpression mora antes do return (linha ${hookLinha} < ${r.ret})`)

// mutantes: devolver o hook para depois do return tem de ficar vermelho
let mortos = 0
const mutantes = [
  ['hook da oferta volta para depois do return', (t) => {
    const L = t.split('\n'); const i = L.findIndex((l) => l.startsWith('  const fullVersionOfferRef = useDeliveryOfferImpression('))
    const h = L.splice(i, 2); const p = L.findIndex((l) => l.startsWith('  const pronto = pecasDoPronto(')); L.splice(p, 0, ...h); return L.join('\n')
  }],
  ['useState novo depois do return', (t) => t.replace('  const pronto = pecasDoPronto(', '  const [x0312] = useState(0)\n  const pronto = pecasDoPronto(')],
  ['useEffect novo depois do return', (t) => t.replace('  const pronto = pecasDoPronto(', '  useEffect(() => {}, [])\n  const pronto = pecasDoPronto(')],
]
for (const [nome, muta] of mutantes) {
  const m = muta(real)
  assert.notEqual(m, real, `mutante "${nome}" achou o alvo`)
  let vermelho = false
  try { vermelho = hooksDepoisDoReturn(m).achados.length > 0 } catch { vermelho = true }
  assert.ok(vermelho, `mutante "${nome}" tinha de ficar vermelho`)
  mortos++
}
console.log(`PASS test-hook-antes-do-return-0312 · 0 hook depois do return (linha ${r.ret}) · ${mortos} mutantes mortos`)
