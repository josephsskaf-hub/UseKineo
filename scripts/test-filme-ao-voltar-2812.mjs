// A única preparação na tela real é colocá-la na etapa em que a aba adormeceu.
import assert from 'node:assert/strict'
import { pessoa, tela, GERADOR, FILMES } from './test-support/pessoa-na-tela-2712.mjs'

const ponto = "  if (entryView !== 'render') {"
const troca = ['aba adormecida', GERADOR, ponto, `
  window.esperar = fase => {
    setPhase(fase)
    setGenerationId('historia-teste')
    setFalRequestIds(['cena'])
    setRenderId(fase === 'composing' ? 'montagem' : null)
    setError(null)
    setFinalVideoUrl(null)
  }
${ponto}`]
const relogio = Date.now, agendar = globalThis.setTimeout
let consulta, resposta, pedido, etapa, chamadas = 0
function casa(c, _, url) {
  if (c === '/api/cinematic-clip-status' || c === '/api/compose/status/montagem') {
    if (!pedido) throw new TypeError('offline')
    return pedido
  }
  if (c !== '/api/compose/active') return null
  if (url === c) return [{ state: 'none' }]
  assert.equal(url, c + (etapa.generation_id ? '?generationId=historia-teste' : '?renderId=montagem'))
  chamadas++
  if (!resposta) throw new TypeError('offline')
  return [resposta]
}
const t = await tela(pessoa(150), GERADOR, { initialUserId: 'u1', initialViralPrompt: 'An island of paper', initialChipSeed: .5, fluxoA: true, seedance15: true },
  '/studio/create?engine=seedance&duration=60', casa, troca)
globalThis.requestAnimationFrame = window.requestAnimationFrame
const pagina = () => t.acha((p, tipo) => tipo === 'main')[0]
const estado = () => pagina().props['data-fluxo-a-filme']
const video = () => t.acha((p, tipo) => tipo === 'video' && p.src === '/ilha.mp4').length
globalThis.setTimeout = (fn, ms, ...args) => {
  if (['pollFal', 'poll'].includes(fn.name)) { consulta = fn; return 0 }
  return agendar(fn, ms, ...args)
}
async function acordar(fase, retorno, leitura) {
  consulta = undefined
  resposta = retorno
  pedido = leitura
  etapa = fase === 'composing' ? { render_id: 'montagem' } : { generation_id: 'historia-teste' }
  if (retorno) Object.assign(retorno, etapa)
  window.esperar(fase)
  await t.assenta()
  assert.ok(consulta, fase)
  // O 404 precisa consultar o pedido mesmo antes de vencer o prazo da aba.
  if (leitura?.[1] !== 404) Date.now = () => relogio() + 3600000
  await consulta()
  await t.assenta()
  Date.now = relogio
}
try {
  for (const fase of ['fal_polling', 'composing']) {
    await acordar(fase)
    assert.equal(estado(), 'filming')
    assert.match(t.texto(pagina()), /We could not reach Kineo. Your film may be ready in your Library\./)
    assert.ok(t.acha(p => p.href === '/library').length)
    assert.doesNotMatch(t.texto(pagina()), /been returned|being returned|generation failed/i)
    resposta = { ...etapa, generation_id: 'outra', render_id: 'outro', state: 'completed', video_url: '/ilha.mp4' }
    window.dispatchEvent({ type: 'online' })
    await t.assenta()
    assert.equal(video(), 0)
    resposta = { ...etapa, state: 'completed', render_id: 'montagem', video_id: 'ilha', video_url: '/ilha.mp4' }
    const antes = chamadas
    window.dispatchEvent({ type: 'online' })
    await t.assenta()
    assert.equal(chamadas, antes + 1)
    assert.equal(estado(), 'ready')
    assert.ok(video())
  }
  const antes404 = chamadas, devolucao = 'This cinematic generation was closed and its credits were refunded.'
  await acordar('fal_polling', { state: 'failed', refunded: true, error: devolucao }, [{}, 404])
  assert.equal(chamadas, antes404 + 1)
  assert.equal(estado(), 'failed')
  assert.ok(t.texto(pagina()).includes(devolucao))
  await acordar('composing', { state: 'none' }, [{ phase: 'failed', error: 'Film unavailable.' }])
  assert.equal(estado(), 'failed')
  assert.doesNotMatch(t.texto(pagina()), /been returned|being returned|No credits were charged/i)
  await acordar('fal_polling', { state: 'rendering' }, [{ allDone: false, clips: [] }])
  assert.equal(estado(), 'filming')
  assert.doesNotMatch(t.texto(pagina()), /could not reach|generation failed/i)
  assert.equal(t.de(FILMES).length, 0)
  assert.equal(t.de('/api/compose').length, 0)
  console.log('OK · cenas e montagem, offline, reconexão, pronto, falha e em andamento')
} finally {
  Date.now = relogio
  globalThis.setTimeout = agendar
  t.fala()
  await t.aba.desmontar()
}
