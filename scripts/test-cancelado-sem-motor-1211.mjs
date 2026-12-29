// KINEO-CANCELADO-SEM-MOTOR-1211 — guardião: a /checkout/cancelled não mostra nome de motor no filme incluído do trial.
// Regra do fundador (11/11): tela logada do caminho do dinheiro sem nome de motor.
// Prova: (1) as três frases do filme incluído não citam motor; (2) link, custo e eventos seguem o mesmo filme;
// (3) a linha do "plano que cabe" (engineLabel) fica: ela descreve o motor que a pessoa escolheu e é listada, não reescrita.
// Rodar: node scripts/test-cancelado-sem-motor-1211.mjs
import assert from 'node:assert/strict'
import { naVolta } from './test-support/voltas-telas-2912.mjs'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PAGE = 'app/checkout/cancelled/page.tsx'
const SRC = readFileSync(resolve(root, PAGE), 'utf8').replace(/\r\n/g, '\n')
const MOTORES = /\b(Seedance|MiniMax|Kling|Veo|Hailuo|Sora|Runway|Wan|Topaz|Kineo 1)\b/u

function battery(src) {
  const p = []
  const textos = [
    '`Your included ${firstDelivery.duration}s film is still available.`',
    "Your trial covers this {firstDelivery.duration}s film ({custoDoFilme('cinematic_ai', true, firstDelivery.duration)} credits). Nothing starts until you choose Generate.",
    'Build my {firstDelivery.duration}s film →',
  ]
  for (const t of textos) if (!src.includes(t)) p.push(`falta a frase sem motor: ${t.slice(0, 60)}`)
  // nenhum nome de motor em texto visível: tira o que é técnico (link, evento) e procura no resto do JSX/strings
  const visivel = src
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\/\*|\*)/u.test(l))
    .map((l) => l.replace(/engine=seedance/gu, '').replace(/target_engine: 'seedance'/gu, '').replace(/\/\*[^*]*\*\//gu, ''))
    .join('\n')
  const m = visivel.match(MOTORES)
  if (m) p.push(`nome de motor visível na página: ${m[0]}`)
  // O endereço base recebe o identificador da ideia desta tentativa quando ela existe.
  if (!src.includes('const freeEditor = `/create/film?engine=seedance&duration=${firstDelivery.duration}&intent_campaign=${firstDelivery.version}`')) p.push('o link do filme incluído mudou')
  if (src.split("target_engine: 'seedance',").length !== 3) p.push('o motor de destino nos eventos mudou')
  if (!src.includes("trackEvent('checkout_cancelled_trial_delivery_clicked'")) p.push('o evento do clique mudou')
  if (!src.includes('{planFitReturn.monthlyVideos} × {planFitReturn.seconds}s {planFitReturn.engineLabel} video')) p.push('a linha do "plano que cabe" foi reescrita (era para só listar)')
  return p
}

let failed = 0
const base = battery(SRC)
console.log(base.length === 0 ? 'PASS /checkout/cancelled sem nome de motor no filme incluído; link, eventos e plano-que-cabe intocados' : 'FAIL\n  ' + base.join('\n  '))
if (base.length) failed++

const muta = (from, to) => { if (!SRC.includes(from)) throw new Error('mutante sem âncora: ' + from.slice(0, 60)); return SRC.replace(from, to) }
const MUTANTES = [
  ['Seedance volta no aviso', muta('s film is still available.`', 's Seedance episode is still available.`')],
  ['Seedance volta no botão', muta('Build my {firstDelivery.duration}s film →', 'Build my {firstDelivery.duration}s Seedance episode →')],
  ['MiniMax no texto', muta('Your trial covers this {firstDelivery.duration}s film', 'Your trial covers this {firstDelivery.duration}s MiniMax H3 Turbo film')],
  ['link mudou', muta('engine=seedance&duration=', 'engine=h3&duration=')],
  ['plano-que-cabe reescrito', muta('{planFitReturn.seconds}s {planFitReturn.engineLabel} video', '{planFitReturn.seconds}s video')],
]
let killed = 0
for (const [nome, src] of MUTANTES) {
  let p
  try { p = battery(src) } catch (e) { p = [`lançou: ${e.message}`] }
  if (p.length > 0) killed++
  else { failed++; console.log(`SOBREVIVEU mutante: ${nome}`) }
}
console.log(`mutantes: ${killed}/${MUTANTES.length} mortos`)
if (failed) { console.log('FAIL'); process.exit(1) }

const texto = 'A diver finds a letter addressed to her future self, hidden inside a seashell.'
async function filme(ideia, fonte = SRC) {
  await naVolta({ query: 'tier=basic&billing=monthly', ideia, fonte,
    resposta: url => url === '/api/stripe/checkout/resume' ? { reason: 'trial_first_delivery_pending' } : null,
  }, async ({ aba, pagina, pedidos, texto: visivel, links, clicar }) => {
    const curto = aba.m('lib/engineLaunch').SEEDANCE_15S_PUBLIC
    const trial = aba.m('lib/growth/trialBalanceBridge')
    const duration = curto ? trial.TRIAL_SHORT_FILM_DURATION : trial.TRIAL_FIRST_DELIVERY_DURATION
    const version = curto ? trial.TRIAL_FIRST_DELIVERY_SHORT_VERSION : trial.TRIAL_FIRST_DELIVERY_VERSION
    const base = '/create/film?engine=seedance&duration=' + duration + '&intent_campaign=' + version
    assert.equal(pagina().props['data-volta'], ideia ? 'especial' : 'gratis')
    assert.doesNotMatch(visivel(), MOTORES)
    const href = links().find(link => link?.startsWith(base))
    assert.ok(href, 'Filme incluído abre o editor novo')
    if (ideia) {
      const regra = aba.m('lib/credits/regraDaVitrine2612').REGRA_DA_VITRINE
      const custo = aba.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, duration, regra)
      assert.ok(visivel().includes('Your included ' + duration + 's film is still available.'))
      assert.ok(visivel().includes('Your trial covers this ' + duration + 's film (' + custo + ' credits).'))
      assert.ok(visivel().includes('Build my ' + duration + 's film'))
      const id = new URL(href, 'https://offline.invalid').searchParams.get('checkout_return')
      assert.ok(id, 'Recuperar o filme da desistência')
      assert.equal(href, base + '&checkout_return=' + id)
      const { peekFilmDraft } = aba.m('lib/create/libraryFilmDraft')
      assert.equal(peekFilmDraft('other', id), null)
      const salvo = peekFilmDraft('u1', id)
      assert.deepEqual([salvo.text, salvo.engine, salvo.duration], [ideia, 'seedance', duration])
    } else {
      assert.equal(href, base)
      assert.ok(visivel().includes('Make my free film'))
    }
    const eventos = () => aba.log.events.filter(([nome]) => nome.startsWith('checkout_cancelled_trial_delivery_'))
    const dados = { tier: 'basic', billing: 'monthly', version, target_engine: 'seedance', target_duration: duration }
    const oferta = ['checkout_cancelled_trial_delivery_offered', dados]
    assert.deepEqual(eventos(), [oferta])
    assert.equal(await clicar(href), href)
    assert.deepEqual(eventos(), [oferta, ['checkout_cancelled_trial_delivery_clicked', dados]])
    assert.deepEqual(pedidos.filter(([url]) => url.startsWith('/api/stripe/')), [['/api/stripe/checkout/resume', 'GET']])
  })
}
await filme()
await filme(texto)
await assert.rejects(filme(null, muta('/create/film?engine=seedance', '/studio/create?engine=seedance')), /abre o editor novo/)
await assert.rejects(filme(texto, muta('? freeReturn.href : freeEditor', '? freeEditor : freeEditor')), /Recuperar o filme/)
console.log('OK: volta simples e com pedido, eventos e cliques, duas contraprovas de tela')
