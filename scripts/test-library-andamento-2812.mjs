// Falha ao abrir, leitura boa, falha temporária e conclusão. Sem esperar o relógio real.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'

const aba = abrir({ comoNoNavegador: true })
const { useFilmesEmAndamento } = aba.m('components/library/FilmesEmAndamento')
const filme = { id: 'teste', stage: 'final_cut', started_at: '2026-12-28T10:00:00Z' }
const respostas = [null, { films: [filme] }, { degraded: true, films: [] }, { films: [] }]
let saiu = 0, painel, pendente, primeiraLeitura
globalThis.fetch = async () => {
  const dados = respostas.shift()
  return { ok: !!dados, json: async () => dados }
}
function Painel() {
  painel = useFilmesEmAndamento(true, () => saiu++)
  primeiraLeitura ??= painel.lido
  return null
}
const agendar = globalThis.setTimeout
try {
  globalThis.setTimeout = (consulta, ms) => { assert.equal(ms, 20000); pendente = consulta }
  await aba.montar(React.createElement(Painel))
  assert.equal(primeiraLeitura, false, 'não liberar a oferta antes do primeiro resultado')
  assert.deepEqual(painel, { filmes: [], falhou: true, lido: true })
  for (const esperado of [[true, false], [true, true], [false, false]]) {
    const consulta = pendente
    pendente = undefined
    await consulta()
    await aba.assentar()
    assert.deepEqual(painel, { filmes: esperado[0] ? [filme] : [], falhou: esperado[1], lido: true })
  }
  assert.equal(saiu, 1)
  assert.equal(pendente, undefined, 'lista confirmada vazia encerra as consultas')
} finally { globalThis.setTimeout = agendar; await aba.desmontar() }
console.log('OK · andamento volta sem trocar de aba e preserva a última leitura')
