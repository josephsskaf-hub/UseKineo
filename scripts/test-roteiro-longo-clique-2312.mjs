// ROTEIRO-LONGO-2312 — a prova do clique, na tela REAL do Film (StudioNaMoldura → StudioSimples → aviso), sem navegador e sem rede:
// texto próprio com 79 a 88 s de fala e 60 s escolhidos. Generate mostra o aviso; UM clique e o pedido sai com a parte 1, 60 s, palavra por
// palavra, e passa na mesma conta de recusa do servidor. O resto do texto fica guardado e abre na caixa vazia.
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const nu = t => t.replace(/\s+/g, ' ').trim()

const film = async (opts) => {
  const t = abrir(opts)
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showRecreate: true, caixaNova: true, fluxoA: true, entry: t.m('lib/create/publicEditor').filmEntry({}, false, true), motor: 'seedance', campanha: 'create_film' }))
  return t
}
/** Os toques de quem escreve no Film: Idea → Script → Narration → "word for word". */
const escreverProprio = async (t, texto) => {
  await t.escrever(ideia, texto, 'ideia')
  await t.clicar(p => p['data-testid'] === 'fluxo-ideia-segue', 'seguir para o roteiro')
  await t.clicar(p => p['data-cx-chip'] === 'narracao', 'Narration')
  await t.escrever(p => p.type === 'checkbox', true, 'palavra por palavra')
}
const ideia = p => p.id === 'cx-ideia', gerar = p => p['data-testid'] === 'studio-simple-generate', seguir = p => p['data-roteiro-longo-seguir'] !== undefined, encurtar = p => p['data-roteiro-longo-encurtar'] !== undefined

for (const alvo of [79, 84, 88]) {
  const t = await film()
  const CV = t.m('lib/contadorVoz'), DFS = t.m('lib/durationFollowsScript')
  const fala = (x, d = 60) => CV.falaNaReguaDaTela(x, CV.reguaDoServidorNaTela({ engine: 'seedance', script: x, language: 'en', seconds: d }))
  let texto = ''
  for (let i = 1; fala(texto || 'a') < alvo; i++) texto += (texto ? ' ' : '') + (i % 2 ? `The old keeper number ${i} walked down to the shore.` : `He waited for boat ${i}.`)
  await escreverProprio(t, texto)
  await t.clicar(gerar, 'Generate')
  const custo = t.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, 60)
  checa(`${alvo} s: Generate mostra o aviso e não navega`, t.achar(p => p['data-roteiro-longo'] === 'divide').length === 1 && t.log.pushes.length === 0)
  checa(`${alvo} s: o aviso nunca aconselha 90 s (só pode aparecer como tempo de leitura)`, !/\b90\b/.test(t.texto(t.um(p => p['data-roteiro-longo'] !== undefined, 'aviso')).replace(/about \d+ s to read aloud/, '')))
  checa(`${alvo} s: o botão mostra os créditos do código`, t.texto(t.um(seguir, 'seguir')).includes(`${custo} credits`))
  await t.clicar(seguir, 'seguir')
  const u = new URL(t.log.pushes[0] ?? '/nada', 'https://x.test'), parte1 = u.searchParams.get('prompt') ?? ''
  checa(`${alvo} s: UM clique e o filme segue, uma vez`, t.log.pushes.length === 1 && u.pathname === '/studio/create' && u.searchParams.get('autoanalyze') === '1' && u.searchParams.get('studio') === '1')
  checa(`${alvo} s: 60 s, palavra por palavra`, u.searchParams.get('duration') === '60' && u.searchParams.get('script_mode') === 'verbatim')
  checa(`${alvo} s: o começo do texto da pessoa, até um fim de frase`, parte1.length > 200 && texto.startsWith(parte1) && parte1.endsWith('.'))
  checa(`${alvo} s: a parte 1 passa na recusa do servidor; o texto inteiro não passaria`, DFS.recusaPorFalaMaior1112({ speechSeconds: fala(parte1), requestedSeconds: 60, duracoes: [15, 30, 35, 45, 60, 90] }) === null && DFS.recusaPorFalaMaior1112({ speechSeconds: fala(texto), requestedSeconds: 60, duracoes: [15, 30, 35, 45, 60, 90] }) !== null)
  checa(`${alvo} s: o disparo automático recebe o mesmo texto`, JSON.parse(t.log.sessao.get('kineo:studio:go:v1') ?? '{}').prompt === parte1)
  const depois = await film({ local: t.log.local }), resto = depois.um(ideia, 'ideia').props.value
  checa(`${alvo} s: a parte 2 abre na caixa vazia, sem perder nada`, nu(parte1 + ' ' + resto) === nu(texto))
  const e = await film()
  await escreverProprio(e, texto)
  await e.clicar(gerar, 'Generate'); await e.clicar(encurtar, 'encurtar')
  checa(`${alvo} s: encurtar à mão devolve o texto inteiro e não navega`, e.um(ideia, 'ideia').props.value === texto && e.log.pushes.length === 0 && !e.achar(p => p['data-roteiro-longo'] !== undefined).length)
}
console.log(`test-roteiro-longo-clique-2312: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
