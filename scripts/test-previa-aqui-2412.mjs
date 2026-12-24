// País sem filme grátis: na própria página da prévia, o botão da prévia explica onde a pessoa está e põe os planos na frente. A régua de país não muda.
// Run: node scripts/test-previa-aqui-2412.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { abrir } from './test-support/tela-viva-2312.mjs'
const React = createRequire(import.meta.url)('react')
const ler = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const previa = p => p['data-testid'] === 'region-paid-only-preview', aviso = p => p['data-testid'] === 'region-preview-here'
const CHEIO = '#2997ff'

async function faixa(caminho, estado) {
  const v = abrir({ caminho }), focos = []
  globalThis.document.querySelector = s => s.includes('scene-preview') && estado ? { dataset: { previa: estado } } : null
  globalThis.document.getElementById = id => ({ focus: () => focos.push(id), scrollIntoView: () => focos.push('rola') })
  const { default: Faixa } = v.m('components/RegionPaidOnlyBanner')
  await v.montar(React.createElement(Faixa, {}))
  const planos = () => v.um((p, t) => t === 'a' && p.href === '/pricing', 'planos')
  return { v, focos, planos, cliques: () => v.log.events.filter(([n]) => n === 'region_paid_only_preview_clicked') }
}
const C = abrir().m('lib/growth/regiaoPaga1011').PREVIA_AQUI_COPY
for (const estado of ['escrever', 'pronta', 'limite']) {
  const f = await faixa('/studio/previa', estado)
  checa(`${estado}: antes do clique, a faixa de sempre`, f.v.achar(aviso).length === 0 && f.v.achar(p => p.href === '/studio/previa').length === 0)
  await f.v.clicar(previa, 'prévia')
  checa(`${estado}: o clique explica`, f.v.texto(f.v.um(aviso, 'aviso')) === C.en[estado])
  checa(`${estado}: os planos continuam a um toque`, Boolean(f.planos()))
  checa(`${estado}: uma medição por clique, marcada`, f.cliques().length === 1 && f.cliques()[0][1].explained === true)
  checa(`${estado}: a explicação fica na tela, sem pular para a caixa`, f.focos.length === 0)
  const resta = f.v.achar(previa)
  if (estado !== 'escrever') { checa(`${estado}: não sobra botão que não faz nada`, resta.length === 0); continue }
  checa('escrever: o botão passa a dizer o que faz', resta.length === 1 && f.v.texto(resta[0]) === 'Write my idea')
  await f.v.clicar(previa, 'escrever')
  checa('escrever: o segundo toque leva à caixa da prévia', f.focos.join() === 'rola,previa-idea' && f.cliques().length === 1)
}
{ const f = await faixa('/studio/previa/', 'escrever'); checa('com barra no fim é a mesma página', f.v.achar(p => p.href === '/studio/previa').length === 0) }
{ const f = await faixa('/library', null); checa('fora dela, o botão continua levando à prévia', f.v.achar(p => p.href === '/studio/previa').length === 1 && f.v.achar(aviso).length === 0) }
{ const s = ler('app/(dashboard)/studio/previa/ScenePreviewClient.tsx'), b = ler('components/RegionPaidOnlyBanner.tsx')
  checa('a página diz em que ponto está', s.includes("data-previa={limite || left === 0 ? 'limite' : preview ? 'pronta' : 'escrever'}") && s.includes('id="previa-idea"'))
  checa('depois do clique, o botão cheio é o dos planos', b.includes('pf && !planosNaFrente ? BOTAO_CHEIO : BOTAO_LEVE') && b.includes('style={freeClip || (pf && !planosNaFrente)\n') && b.includes(`BOTAO_CHEIO: CSSProperties = { background: '${CHEIO}'`))
  checa('a faixa não decide país nem saldo', !/country|supabase|trial_status/i.test(b.slice(b.indexOf('function RegionPaidOnlyStrip('))))
}
for (const [l, t] of Object.entries(C)) for (const [e, frase] of Object.entries(t)) checa(`${l} ${e}: curta e sem prometer filme grátis`, frase.length < 200 && /plan/i.test(frase) && !/free film|filme grátis|película gratis|unlimited|ilimitad/i.test(frase))
console.log(`test-previa-aqui-2412: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
