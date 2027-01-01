// React real, relógio determinístico e armazenamento de uma conta fictícia.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import React from 'react'
import * as runtime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const { create, act } = createRequire(import.meta.url)(process.env.KINEO_CITATION_TEST_RENDERER || 'react-test-renderer')
const h = React.createElement
const arquivo = 'components/Maestro2912.tsx'
const storage = () => {
  const data = new Map()
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
}
const bloqueado = { getItem() { throw Error('bloqueado') }, setItem() { throw Error('bloqueado') } }
function aba({ rota = '/library', local = storage(), sessao = storage(), locks, mutar = s => s } = {}) {
  let agora = 90000000, tela
  const timers = new Map()
  const load = createOfflineLoader({
    // Só imports de estilo sem bindings. O carregador continua recusando módulos desconhecidos.
    source: (file, s) => (file === arquivo ? mutar(s) : s).replace(/^[ \t]*import[ \t]+(['"])[^'"\r\n]+\.css\1;?[ \t]*$/gm, ''),
    mocks: {
      react: React, 'react/jsx-runtime': runtime,
      'next/navigation': { usePathname: () => rota },
      // Player e ações nas bordas. A escolha de qual cartão montar é do FilmReadyReveal real.
      '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
      '@/lib/credits/regraNaTela2701': { useRegraDaCompra: () => 'filme' },
      '@/lib/growth/ofertaMesmoFilme0712': { sameFilmCopy: () => ({}) },
      '@/components/premiere/Premiere': { PremiereResult: ({children}) => children },
      '@/components/FilmReadyFullVersionUpsell': () => h('button', null, 'comprar'),
      '@/components/premiere/FilmDeliveryPlanOffer': () => h('button', null, 'planos'),
      '@/components/billing/QualityRefundNotice2712': () => h(Cartao, { tipo:'dinheiro', nome:'recibo' }),
      '@/components/growth/SameFilmDownloadOffer': {},
      '@/lib/growth/umaSuperficie0912': {}, '@/lib/analytics': {}, '@/lib/growth/resultVideoValueSample': {},
      '@/lib/growth/filmeProntoAviso0912': {},
      './InterfaceLanguage': { UiLabel: ({children}) => children },
      './AccountActorContext': { useAccountActor: () => 'dona' },
    },
    globals: {
      Date: class extends Date { static now() { return agora } }, performance: { now: () => agora },
      navigator: { locks }, sessionStorage: sessao, localStorage: local,
      document: { hidden: false, addEventListener() {}, removeEventListener() {} },
      setTimeout: (fn, ms) => { timers.set(fn, agora + ms); return fn },
      clearTimeout: fn => timers.delete(fn),
    },
  })
  const { default: Maestro, Mensagem, useMensagem } = load(arquivo)
  function Cartao({ tipo, nome }) {
    const aparece = useMensagem(tipo, true)
    return aparece && h('button', null, nome)
  }
  const montar = tipos => h(Maestro, null, ...tipos.map(nome =>
    h(Cartao, { tipo: nome.split(':')[0], nome, key: nome })))
  async function esperar(ms = 0) {
    agora += ms
    await act(async () => {
      for (const [f, prazo] of timers) if (prazo <= agora) { timers.delete(f); f() }
    })
  }
  return {
    html: () => renderToStaticMarkup(h(Maestro, null, ...['regiao','gratis','anual','completo'].map(tipo =>
      h(Mensagem, { tipo, key: tipo }, h('b', null, tipo))))),
    async mostrar(tipos, pagina = rota) {
      rota = pagina
      await act(async () => { if (tela) tela.update(montar(tipos)); else tela = create(montar(tipos)) })
      await esperar()
    },
    async revelar(oferta) {
      const Tela = load('app/(dashboard)/studio/film-ready/FilmReadyReveal.tsx').default
      const film = { id: 'f', title: 'Filme', seconds: 15, url: '/filme.mp4' }
      await act(async () => {
        tela.update(h(Maestro, null, h(Tela, { film, actor:'dona', oferta, from:null })))
      })
    },
    esperar,
    ver(...nomes) {
      const textos = tela.root.findAllByType('button').map(b => b.children[0])
      assert.deepEqual(textos.sort(), nomes.sort(), rota + ' → ' + textos)
    },
    anuncio(texto) {
      assert.equal(tela.root.findByProps({ 'aria-live': 'polite' }).children.map(el => el.children[0]).join(''), texto)
    },
    fechar: () => act(async () => tela.unmount()),
  }
}

async function prova(mutar) {
  const html = aba({ mutar }).html()
  for (const tipo of ['regiao','gratis','anual','completo']) assert.ok(html.includes('>' + tipo + '<'), tipo)
  const a = aba({ mutar })
  await a.mostrar(['dinheiro:saldo','dinheiro:recibo','convite'])
  a.ver('dinheiro:saldo','dinheiro:recibo')
  await a.fechar()
  for (const tipo of ['entrega','andamento','render','retorno','pilula','completo','episodio']) {
    const b = aba({ mutar })
    await b.mostrar(['dinheiro',tipo,'chatgpt'])
    b.ver('dinheiro',tipo)
    await b.fechar()
  }
  const producao = aba({ mutar })
  await producao.mostrar(['andamento','episodio'])
  producao.ver('andamento')
  await producao.mostrar(['retorno','episodio'])
  producao.ver('retorno')
  await producao.fechar()
  const saldo = aba({ mutar })
  await saldo.mostrar(['dinheiro','retomada'])
  saldo.ver('dinheiro')
  await saldo.mostrar(['retomada'])
  saldo.ver()
  await saldo.esperar(20000)
  saldo.ver('retomada')
  await saldo.fechar()
  const filme = aba({ mutar, rota: '/studio/film-ready' })
  await filme.mostrar([])
  await filme.revelar('full_version')
  filme.ver('comprar','recibo')
  await filme.revelar('next_film')
  filme.ver('planos','recibo')
  await filme.mostrar(['dinheiro','render','completo'])
  filme.ver('dinheiro','completo')
  await filme.fechar()
  const planos = aba({ mutar, rota: '/pricing' })
  await planos.mostrar(['dinheiro','anual:topo','anual:relogio','retomada','completo','convite'])
  planos.ver('dinheiro','anual:topo','anual:relogio','retomada','completo')
  await planos.fechar()
  const b = aba({ mutar })
  await b.mostrar(['episodio','retomada','anual'])
  b.ver('retomada')
  await b.mostrar(['episodio','anual'])
  b.ver()
  await b.esperar(19999)
  b.ver()
  await b.mostrar(['episodio','anual','dinheiro'])
  b.ver('dinheiro')
  await b.esperar(1)
  b.ver('dinheiro','episodio')
  b.anuncio('Next video ready to film')
  await b.mostrar(['completo','episodio'])
  b.ver('completo')
  await b.fechar()
  const c = aba({ mutar })
  await c.mostrar(['retorno','teste'])
  c.ver('retorno')
  await c.mostrar(['teste'])
  c.ver()
  await c.mostrar(['teste'], '/account')
  c.ver('teste')
  await c.fechar()
  const local = storage(), sessao = storage()
  const web = aba({ mutar, local, sessao })
  await web.mostrar(['gratis','anual'])
  web.ver('gratis')
  await web.mostrar(['gratis','teste'])
  web.ver('teste')
  await web.fechar()
  for (const opts of [{ local }, { sessao }]) {
    const outra = aba({ mutar, ...opts })
    await outra.mostrar(['anual'])
    outra.ver()
    await outra.fechar()
  }
  for (const locks of [undefined, { request: async () => { throw Error('negado') } }, { request: async (_, f) => f() }]) {
    const limitada = aba({ mutar, local: bloqueado, sessao: bloqueado, locks })
    await limitada.mostrar(['chatgpt','anual'])
    limitada.ver('chatgpt')
    await limitada.fechar()
  }
}

await prova()
const defeitos = [
  ['dinheiro preso', "tipo === 'dinheiro' || entrega", 'false || entrega'],
  ['todos ganham', 'mesa.vez === id', 'true'],
  ['sem coordenação', 'telas.has(rota)', 'false'],
  ['recibo apaga o filme', 'comFilme.has(p.tipo)', 'false'],
  ['dinheiro apaga a oferta do filme pronto', '|| entrega || mesa.vez === id', "|| (!(mesa.dinheiro && grupo === 'entrega') && (entrega || mesa.vez === id))", '{ inscrever, vez, inicial, rota }', '{ inscrever, vez, inicial, rota, dinheiro }'],
  ['render apaga oferta na tela pronta', "mesa?.rota === '/studio/film-ready'", 'false'],
  ['servidor vazio', 'mesa.inicial ||', ''],
  ['sem locks', 'return reservar()', 'return false'],
  ['cascata', '&& !saiu ?', '?'],
  ['episódio prende a compra', "'retomada', 'teste', 'episodio'", "'episodio', 'teste', 'retomada'"],
  ['fim do teste preso na visita', "['gratis', 'chatgpt'", "['teste', 'gratis', 'chatgpt'"],
]
for (const [nome, ...trocas] of defeitos) {
  const mutar = fonte => {
    for (let i = 0; i < trocas.length; i += 2) {
      if (!fonte.includes(trocas[i])) throw Error('sem alvo ' + nome)
      fonte = fonte.replace(trocas[i], trocas[i+1])
    }
    return fonte
  }
  await assert.rejects(prova(mutar), assert.AssertionError, nome)
  console.log('Reprovou', nome)
}
console.log('Maestro OK ·', defeitos.length, 'contraprovas')
