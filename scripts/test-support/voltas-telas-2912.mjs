// Página real, com os efeitos e cliques da aba local. Leituras, relógio e navegação ficam aqui.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './tela-viva-2312.mjs'

export async function naVolta({ query, resposta, fonte, ideia }, conferir) {
  const arquivo = 'app/checkout/cancelled/page.tsx'
  const aba = abrir({ caminho: '/checkout/cancelled', comoNoNavegador: true, conta: () => 'u1',
    fontes: fonte ? { [arquivo]: fonte } : {} })
  const pedidos = [], compras = [], tempos = new Map(), foco = new Set()
  const params = new URLSearchParams(query)
  if (ideia) {
    const { checkoutForLongFilm } = aba.m('lib/create/editorAttemptClient')
    const link = checkoutForLongFilm('/api/stripe/checkout?' + params, 'u1', ideia)
    const id = new URL(link, 'https://offline.invalid').searchParams.get('editor_attempt')
    assert.ok(id, 'Origem do pedido no editor')
    params.set('editor_attempt', id)
  }
  document.getElementById = () => null
  Object.assign(window.location, { pathname: '/checkout/cancelled', origin: 'https://offline.invalid', search: '?' + params })
  window.addEventListener = (n, f) => { if (n === 'focus') foco.add(f) }
  window.removeEventListener = (n, f) => { if (n === 'focus') foco.delete(f) }
  let seq = 0
  window.setTimeout = (fn, ms) => { tempos.set(++seq, { fn, ms }); return seq }
  window.clearTimeout = id => tempos.delete(id)
  window.fetch = globalThis.fetch = async (url, opts = {}) => {
    pedidos.push([url, opts.method ?? 'GET'])
    const data = await resposta(url, opts)
    return { ok: !!data, status: data ? 200 : 503, json: async () => data }
  }
  aba.m('next/navigation').useSearchParams = () => params
  aba.m('next/link').default = ({ children, replace, ...props }) => React.createElement('a', props, children)
  aba.m('components/pricing/usePrimeiroMes').useOfertasDaVolta = () => ({ primeiroMes: false, anual: null, parceiro: false, estado: 'lido' })
  aba.m('lib/checkoutTelemetry').useCheckoutLaunch = () => ({ pending: null, launch: (_, href) => { compras.push(href); return true } })
  const pagina = () => aba.um((_, tipo) => tipo === 'main', 'Volta do checkout')
  const texto = () => aba.texto(pagina())
  const links = () => aba.achar((p, tipo) => tipo === 'a' && p.href !== '/').map(n => n.props.href)
  async function clicar(href) {
    const link = aba.um((p, tipo) => tipo === 'a' && p.href === href, href)
    let impedido = false
    link.props.onClick?.({ preventDefault: () => { impedido = true } })
    await aba.assentar()
    assert.ok(!impedido && !link.props.disabled, 'Link disponível')
    return link.props.href
  }
  async function voltar() {
    for (const f of [...foco]) f()
    await aba.assentar()
    await aba.assentar()
  }
  async function expirar() {
    const timer = [...tempos.values()].find(t => t.ms === 5000)
    assert.ok(timer, 'Limite de espera pela leitura do plano')
    timer.fn()
    await aba.assentar()
  }
  try {
    await aba.montar(React.createElement(aba.m(arquivo).default))
    await aba.assentar()
    await conferir({ aba, pagina, pedidos, texto, links, clicar, voltar, expirar })
    assert.deepEqual(compras, [], 'Nenhum pagamento iniciado')
  } finally {
    await aba.desmontar()
  }
}
