// ADMIN-7-DIAS-2912. Relógio fixo, pessoas fictícias e os mesmos módulos da tela, sem rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import React from 'react'
import * as jsx from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const PECA = 'components/admin/painel/Comparacao.tsx', CONTAS = 'lib/admin/painel/contas.ts'
const AGORA = Date.parse('2026-12-29T09:15:00-03:00')
const em = (dias, hora = '08:00') => new Date(Date.parse(`2026-12-29T${hora}:00-03:00`) - dias * 86_400_000).toISOString()
const conta = (id, dias, hora, signup_country = 'US') => ({ id, created_at: em(dias, hora), signup_country })
const registro = (user_id, dias, hora) => ({ user_id, created_at: em(dias, hora) })
const evento = (name, ...args) => ({ name, ...registro(...args) })
const abertura = (...args) => evento('checkout_started', ...args)

function conferirSelo({ Comparacao }) {
  const selo = (agora, antes, props) => renderToStaticMarkup(React.createElement(Comparacao, { agora, antes, ...props }))
  for (const ausente of [undefined, null, NaN, Infinity, -Infinity]) {
    assert.equal(selo(ausente, 10), '')
    assert.equal(selo(10, ausente), '')
  }
  for (const [agora, antes] of [[0, 0], [4, 4], [1004, 1000], [996, 1000]]) {
    assert.match(selo(agora, antes), />igual</)
    assert.doesNotMatch(selo(agora, antes), /▲|▼|0%|NaN|Infinity/)
  }
  assert.match(selo(1, 0), />novo<.*há 7 dias: 0/)
  assert.doesNotMatch(selo(1, 0), /%|NaN|Infinity/)
  assert.match(selo(0, 15), /▼ 100%/)
  assert.match(selo(118, 100), /pn-sobe.*aria-label="subiu 18 por cento".*▲ 18%.*há 7 dias: 100/)
  assert.match(selo(93, 100), /pn-desce.*aria-label="caiu 7 por cento".*▼ 7%.*há 7 dias: 100/)
  assert.match(selo(5, 3), /▲ 67%/)
  assert.match(selo(2, 3), /▼ 33%/)
  assert.match(selo(11, 7), /▲ 57%/)
  assert.match(selo(8.2, 7.6, { formato: 'nota' }), /▲ 8%.*há 7 dias: 7,6/)
  assert.match(selo(60, 80, { formato: 'dinheiro' }), /▼ 25%.*há 7 dias: US\$ 80/)
  assert.match(selo(12_000_000, 10_000_000), /▲ 20%.*há 7 dias: 10\.000\.000/)
  assert.match(selo(3, 2, { ateEstaHora: true }), /há 7 dias até esta hora: 2/)
  const parte = selo(72, 64, { formato: 'parte', soSelo: true })
  assert.match(parte, /8 pontos/)
  assert.doesNotMatch(parte, /%/)
  assert.match(selo(1, 0, { formato: 'parte', soSelo: true }), /▲ 1 ponto</)
  assert.doesNotMatch(selo(2, 1, { soSelo: true }), /há 7 dias/)
}

function conferirDinheiro(C) {
  const fim = (...args) => evento('subscription_ended', ...args)
  const vendas = [registro('nova', 1), registro('no-corte', 7, '09:15'), registro('entrou-e-saiu', 5)]
  const saidas = [fim('saiu', 7, '09:16'), fim('saiu', 4), fim('fim', 1), fim('casa', 3), fim('antiga', 8),
    fim('entrou-e-saiu', 2), evento('second_subscription_ended', 'outra', 2)]
  const recusas = [registro('recusada', 1), registro('recusada', 3), registro('saiu', 5),
    registro('antiga', 1), registro('antiga', 9), registro('regularizou', 4)]
  const pagos = [...vendas, registro('regularizou', 1)]
  const valores = new Map(Object.entries({ nova: 50, 'no-corte': 15, 'entrou-e-saiu': 8, saiu: 19.9, fim: 5.15, recusada: 9.8, regularizou: 12.3 })
    .map(([id, usd]) => [id, { usd }]))
  const antes = () => C.dinheiroHa7Dias(AGORA, ['nova', 'no-corte', 'regularizou'], vendas, saidas, recusas, pagos, valores, new Set(['casa']))
  // Continuam duas, voltam duas saídas e uma recusa. Quem entrou e saiu na semana não estava em dia no corte.
  assert.deepEqual({ ...antes() }, { assinantes: 5, mensal: 62.15 })
  valores.set('nova', { usd: NaN })
  assert.equal(antes(), undefined, 'a conta que entrou na semana também precisa de valor')
  valores.set('nova', { usd: 50 })
  valores.delete('saiu')
  assert.equal(antes(), undefined, 'sem mensalidade comprovada, sem comparação')
  assert.deepEqual({ ...C.dinheiroHa7Dias(AGORA, [], [], [], [], [], new Map(), new Set()) }, { mensal: 0, assinantes: 0 })

  const datas = [[37], [36, '00:00'], [14], [13, '00:00'], [7, '09:15'], [7, '09:16'], [6, '00:00'], [1], [0, '09:15']]
  const v = C.vendasRecentes(AGORA, datas.map(([dias, hora], i) => registro(String(i), dias, hora)))
  assert.deepEqual([v.vendas7, v.vendas7Antes, v.vendas30, v.vendas30Ha7], [3, 2, 7, 4])
}

function conferirDias(C) {
  const contas = [conta('fora', 37, '23:59'), conta('inicio', 36, '00:00'), conta('duas', 20),
    conta('semana', 13), conta('cedo', 7, '00:00'), conta('limite', 7, '09:15'), conta('tarde', 7, '09:16'), conta('nova', 0)]
  const filmes = [registro('duas', 20), registro('semana', 7, '09:15'), registro('cedo', 7, '09:16')]
  const notas = [[20, '08:00', 6], [13, '00:00', 9], [7, '09:15', 9], [7, '09:16', 1]]
    .map(([dias, hora, nota], i) => ({ link: String(i), quando: em(dias, hora), nota }))
  const eventos = [abertura('duas', 20), abertura('cedo', 7), abertura('cedo', 7, '09:15'),
    abertura('tarde', 7, '09:16'), { ...abertura('robo', 7), ua_class: 'bot' }]
  const calcular = total => C.diasHa7Dias(AGORA, contas, filmes, notas, eventos, [], total)
  const a = calcular(1000)
  assert.deepEqual([a.total, a.mes, a.hoje.dia, a.hoje.contas, a.hoje.filmes, a.hoje.pagamento, a.nota7],
    [998, 5, '2026-12-22', 2, 1, 1, 9])
  assert.deepEqual({ ...a.graficos[7] }, { contas: 3, filmes: 1, pagamento: 1, nota: 9 })
  assert.deepEqual({ ...a.graficos[14] }, { contas: 4, filmes: 2, pagamento: 2, nota: 8 })
  assert.equal(calcular(null).total, null)
  assert.equal(calcular(null).mes, 5)
  assert.equal(calcular(1).total, null, 'uma leitura incompleta não pode resultar em total negativo')
}

function conferirFunil(C) {
  const contas = [conta('fora', 37), conta('paga', 36, '00:00'), conta('oferta', 22),
    conta('filme', 9), conta('limite', 7, '09:15'), conta('tarde', 7, '09:16'), conta('outro', 8, '08:00', 'IN')]
  const filmes = [registro('paga', 30), registro('oferta', 8), registro('filme', 7, '09:16')]
  const eventos = [evento('pricing_view', 'paga', 29), abertura('paga', 28), evento('pricing_view', 'oferta', 7, '09:16'), abertura('oferta', 6)]
  const pagos = [registro('paga', 7, '09:15'), { ...registro('oferta', 5), peloApp: true }]
  assert.deepEqual({ ...C.funilHa7Dias(AGORA, contas, filmes, eventos, pagos) },
    { contas: 4, filme: 2, oferta: 1, pagamento: 1, depoisDaOferta: 1, pagou: 1 })
}

function provar(source) {
  const carregar = createOfflineLoader({ mocks: { 'react/jsx-runtime': jsx, react: React }, source })
  conferirSelo(carregar(PECA))
  const C = carregar(CONTAS)
  conferirDinheiro(C)
  conferirDias(C)
  conferirFunil(C)
}
provar()

// Cada alteração isolada tem que reprovar por uma asserção do teste, sem aceitar erro de execução como prova.
const mutantes = [
  [CONTAS, '(agora - antes) / antes', '(agora - antes) / agora'],
  [CONTAS, 'Math.round(Math.abs(dif))', 'Math.floor(Math.abs(dif))'],
  [CONTAS, 'antes === 0 && agora > 0', 'antes === 0 && agora >= 0'],
  [PECA, "formato === 'parte'", 'false'],
  [PECA, 'aria-label={fala}', 'aria-label={texto}'],
  [CONTAS, 'filmes.filter(ate)', 'filmes'],
  [CONTAS, 'eventos.filter(ate)', 'eventos'],
  [CONTAS, 'pagos.filter(ate)', 'pagos'],
  [CONTAS, "e.name === 'subscription_ended'", "e.name === 'second_subscription_ended'"],
  [CONTAS, 'for (const id of recusados) antes.add(id)', ''],
  [CONTAS, 'for (const id of jaRecusados) antes.delete(id)', ''],
  [CONTAS, 'antes.delete(v.user_id)', 'antes.add(v.user_id)'],
  [CONTAS, 'if (casa.has(id))', 'if (false)'],
  [CONTAS, 'vendas7Antes: entre(7, corte)', 'vendas7Antes: entre(7, agora)'],
  [CONTAS, 'diaADia(corte, contas', 'diaADia(inicioDoDia(corte) + DIA_MS - 1, contas'],
  [CONTAS, 'inicioDaJanela(corte, 30)', 'inicioDaJanela(agora, 30, 1)'],
  [CONTAS, 'total - novas : null', 'total : null'],
]
for (const [arquivo, original, troca] of mutantes) {
  const texto = fs.readFileSync(arquivo, 'utf8').replaceAll('\r\n', '\n')
  assert.equal(texto.split(original).length, 2, original)
  const mutado = texto.replace(original, () => troca)
  assert.throws(() => provar((nome, fonte) => nome === arquivo ? mutado : fonte), assert.AssertionError, original)
}
console.log(`ok · comparação de 7 dias, dinheiro, vendas, contas, relógio, gráficos e funil · ${mutantes.length} mutantes reprovados`)
