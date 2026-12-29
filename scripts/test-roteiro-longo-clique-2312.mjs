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
/** Os toques de quem escreve no Film, na tela única (STUDIO-VIVO-2412): texto → Narration → "word for word". */
const escreverProprio = async (t, texto) => {
  await t.escrever(ideia, texto, 'ideia')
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
  const u = new URL(t.log.pushes[0] ?? '/nada', 'https://x.test'), id = u.searchParams.get('pedido')
  const { readFilmRequest } = t.m('lib/create/pedidoNaAba2912')
  const pedido = readFilmRequest('conta-de-teste', id), parte1 = pedido?.query.get('prompt') ?? ''
  checa(alvo + ' s: referência privada da conta, sem texto na URL', !!id && !u.searchParams.has('prompt') && !decodeURIComponent(u.search).includes('keeper') && !readFilmRequest('outra', id))
  checa(`${alvo} s: UM clique e o filme segue, uma vez`, t.log.pushes.length === 1 && u.pathname === '/studio/create' && u.searchParams.get('autoanalyze') === '1' && u.searchParams.get('studio') === '1')
  checa(`${alvo} s: 60 s, palavra por palavra`, pedido?.query.get('duration') === '60' && pedido.query.get('script_mode') === 'verbatim' && pedido.draft.duration === 60 && pedido.draft.verbatim && pedido.draft.text === parte1)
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
// A conta ainda sendo lida: o botão espera e diz isso; quando ela chega, o mesmo clique segue. Nunca culpa o navegador.
const texto80 = Array.from({ length: 34 }, (_, i) => i % 2 ? `He waited for boat ${i}.` : `The old keeper number ${i} walked down to the shore.`).join(' ')
async function semConta(fontes = {}) {
  let quem
  const t = await film({ conta: () => quem, fontes })
  await escreverProprio(t, texto80)
  await t.clicar(gerar, 'Generate')
  const aviso = () => t.texto(t.um(p => p['data-roteiro-longo'] !== undefined, 'aviso')), esperou = t.um(seguir, 'seguir').props.disabled === true && /Checking your account/.test(aviso())
  if (esperou) { quem = 'conta-de-teste'; await t.assentar() }
  await t.clicar(seguir, 'seguir')
  return { esperou, saiu: t.log.pushes.length === 1, guardou: [...t.log.local.keys()].some(k => k.startsWith('kineo:script-part-2:v1:')) }
}
const conta = await semConta()
checa('conta sendo lida: o botão espera, e depois segue com a parte 2 guardada', conta.esperou && conta.saiu && conta.guardou)
const { readFileSync } = await import('node:fs'), A = 'components/create/RoteiroLongo.tsx', aviso = readFileSync(A, 'utf8').replace(/\r\n/g, '\n')
const mudo = aviso.replace('divide !== null && conta === undefined', 'false'), mutado = await semConta({ [A]: mudo })
checa('pega: o botão que não espera a conta', mudo !== aviso && !mutado.esperou && !mutado.saiu)
{
  const t = await film({ conta: () => null }), copy = t.m('lib/ui/roteiroLongoCopy.json').en
  await escreverProprio(t, texto80); await t.clicar(gerar, 'Generate'); await t.clicar(seguir, 'seguir')
  const dito = t.achar(p => p.role === 'alert').map(t.texto).join(' ')
  checa('sem sessão: diz para entrar, sem falar do navegador, e o texto fica inteiro', dito.includes(copy.semConta) && t.log.pushes.length === 0 && t.um(ideia, 'ideia').props.value === texto80)
  const u = await film(); globalThis.localStorage.setItem = () => { throw new Error('cheio') }
  await escreverProprio(u, texto80); await u.clicar(gerar, 'Generate'); await u.clicar(seguir, 'seguir')
  checa('navegador sem espaço: diz isso, sem falar em session storage', u.achar(p => p.role === 'alert').map(u.texto).join(' ').includes(copy.semGuarda) && !/session storage/i.test(copy.semGuarda) && u.log.pushes.length === 0)
}
// Filme grátis: com "word for word" o Film já mostra créditos no Generate (firstFilmFree exige o modo da ideia), então o aviso nunca contradiz um botão grátis.
const F = readFileSync('components/studio/StudioSimples.tsx', 'utf8').replace(/\r\n/g, '\n')
const regra = /const firstFilmFree = (Boolean\([\s\S]*?\))\n  const verifyingOffer/.exec(F)?.[1]
const gratis = (r, palavraPorPalavra) => new Function('entry', 'temFilmeGratis', 'duracao', 'motor', 'palavraPorPalavra', 'requestedDuration', 'return ' + r)({ confirmedCountry: true }, true, 15, 'seedance', palavraPorPalavra, null)
checa('o aviso e o filme grátis nunca aparecem juntos no Film', gratis(regra, false) === true && gratis(regra, true) === false && F.includes("if (palavraPorPalavra && effectiveVoice !== 'characters') {\n      const limiteDoTexto = medirRoteiro("))
checa('pega: o grátis valendo no modo do aviso', gratis(regra.replace('!palavraPorPalavra && ', ''), true) === true)
console.log(`test-roteiro-longo-clique-2312: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
