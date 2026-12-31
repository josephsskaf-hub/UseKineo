// A única preparação na tela real é colocá-la na etapa em que a aba adormeceu.
import assert from 'node:assert/strict'
import { pessoa, tela, GERADOR, FILMES } from './test-support/pessoa-na-tela-2712.mjs'

const ponto = "  if (entryView !== 'render') {"
const troca = ['aba adormecida', GERADOR, ponto, `
  window.chaveAtiva = activeRenderStorageKey(currentUserIdRef.current)
  window.esperar = (fase, id) => {
    setPhase(fase)
    setGenerationId(fase === 'composing' ? 'historia-teste' : id)
    setFalRequestIds(['cena'])
    setRenderId(fase === 'composing' ? id : null)
    setError(null)
    setFinalVideoUrl(null)
  }
${ponto}`]
const relogio = Date.now, agendar = globalThis.setTimeout
let consulta, resposta, pedido, etapa, chamadas = 0, agora = relogio()
function casa(c, _, url) {
  if (c === '/api/cinematic-clip-status' || c.startsWith('/api/compose/status/')) {
    if (!pedido) throw new TypeError('offline')
    return pedido
  }
  if (c !== '/api/compose/active') return null
  if (url === c) return [{ state: 'none' }]
  assert.equal(url, c + (etapa.generation_id ? '?generationId=' + etapa.generation_id : '?renderId=' + etapa.render_id))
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
  if (['pollFal', 'poll', 'fire'].includes(fn.name)) { consulta = { fn, ms }; return 0 }
  return agendar(fn, ms, ...args)
}
async function avancar(ms) {
  assert.ok(consulta, 'próxima leitura agendada')
  const proxima = consulta
  consulta = undefined
  agora += ms ?? proxima.ms
  await proxima.fn()
  await t.assenta()
}
async function acordar(fase, retorno, leitura, salto = 3600000, id = fase === 'composing' ? 'montagem' : 'historia-teste') {
  consulta = undefined
  pedido = leitura
  etapa = fase === 'composing' ? { render_id: id } : { generation_id: id }
  resposta = retorno && { ...etapa, ...retorno }
  window.esperar(fase, id)
  await t.assenta()
  if (etapa.render_id) localStorage.setItem(window.chaveAtiva, 'em espera')
  await avancar(salto)
}
function terminou(montagem) {
  assert.equal(estado(), 'failed')
  assert.equal(consulta, undefined)
  assert.equal(t.botao(/Retry/)?.props.disabled, false)
  if (montagem) assert.equal(localStorage.getItem(window.chaveAtiva), null)
  assert.doesNotMatch(t.texto(pagina()), /could not reach|been returned|being returned|No credits were charged/i)
}
try {
  Date.now = () => agora
  for (const fase of ['fal_polling', 'composing']) {
    await acordar(fase)
    assert.equal(estado(), 'filming')
    assert.match(t.texto(pagina()), /We could not reach Kineo. Your film may be ready in your Library\./)
    assert.ok(t.acha(p => p.href === '/library').length)
    assert.doesNotMatch(t.texto(pagina()), /been returned|being returned|generation failed/i)
    resposta = { state: 'none', degraded: true }
    window.dispatchEvent({ type: 'online' })
    await t.assenta()
    assert.match(t.texto(pagina()), /could not reach/)
    resposta = { ...etapa, state: 'completed', render_id: 'montagem', video_id: 'ilha', video_url: '/ilha.mp4' }
    const antes = chamadas
    window.dispatchEvent({ type: 'online' })
    await t.assenta()
    assert.equal(chamadas, antes + 1)
    assert.equal(estado(), 'ready')
    assert.ok(video())
  }
  const antes404 = chamadas, devolucao = 'This cinematic generation was closed and its credits were refunded.'
  await acordar('fal_polling', { state: 'failed', refunded: true, error: devolucao }, [{}, 404], 1500)
  assert.equal(chamadas, antes404 + 1)
  assert.equal(estado(), 'failed')
  assert.ok(t.texto(pagina()).includes(devolucao))
  await acordar('composing', { state: 'none' }, [{ phase: 'failed', error: 'Film unavailable.' }])
  assert.equal(estado(), 'failed')
  assert.doesNotMatch(t.texto(pagina()), /been returned|being returned|No credits were charged/i)
  assert.match(t.texto(pagina()), /Film unavailable/)
  for (const fase of ['fal_polling', 'composing']) {
    const montagem = fase === 'composing', antes = chamadas
    const leitura = montagem ? [{ phase: 'rendering' }] : [{ allDone: false, clips: [] }]
    const pendente = { state: montagem ? 'none' : 'rendering' }
    await acordar(fase, pendente, leitura)
    for (const n of [1, 2]) {
      await avancar(10000)
      assert.equal(chamadas, antes + n)
      assert.equal(estado(), 'filming')
      assert.doesNotMatch(t.texto(pagina()), /could not reach|generation failed/i)
      await avancar(50000)
    }
    assert.equal(chamadas, antes + 3)
    terminou(montagem)
    assert.match(t.texto(pagina()), /We stopped waiting on this render/)
    // Só o identificador muda. O segundo filme não herda o prazo nem as tentativas do primeiro.
    await acordar(fase, { state: 'completed', generation_id: 'outra', render_id: 'outro', video_url: '/ilha.mp4' }, leitura)
    assert.equal(video(), 0)
    assert.doesNotMatch(t.texto(pagina()), /could not reach/)
    await acordar(fase, pendente, leitura, 90000, 'segundo')
    assert.equal(chamadas, antes + 4)
    await avancar(3600000)
    await avancar(60000)
    assert.equal(estado(), 'filming')
    await avancar(60000)
    terminou(montagem)
    resposta = { ...etapa, owner_id: 'u1', state: 'completed', render_id: montagem ? 'segundo' : 'montagem', video_id: 'ilha', video_url: '/ilha.mp4' }
    window.dispatchEvent({ type: 'pageshow' })
    await t.assenta()
    assert.equal(estado(), 'ready', 'a entrega tardia substitui o aviso de prazo')
    assert.ok(video())
  }
  for (const leitura of [[{}, 400], [{}, 403], [{}, 404], [{}, 410], [{}, 422], [{ phase: 'done' }]]) {
    const antes = chamadas
    await acordar('composing', { state: 'none' }, leitura, 1500)
    for (const n of [1, 2]) {
      assert.equal(chamadas, antes + n)
      assert.equal(estado(), 'filming')
      assert.doesNotMatch(t.texto(pagina()), /could not reach/)
      await avancar()
    }
    assert.equal(chamadas, antes + 3)
    terminou(true)
  }
  const inicio = agora, antes500 = chamadas
  await acordar('composing', { state: 'rendering' }, [{}, 500], 1500)
  for (let i = 0; i < 40 && chamadas < antes500 + 3; i++) await avancar()
  assert.ok(agora - inicio < 45 * 60000)
  assert.equal(chamadas, antes500 + 3)
  assert.equal(estado(), 'filming', 'três consultas por erro 500 não vencem o prazo da montagem viva')
  await avancar(45 * 60000)
  await avancar(60000)
  await avancar(60000)
  terminou(true)
  // A rede caiu no primeiro minuto e voltou: o filme de seis minutos continua na tela, sem nova consulta e sem desistir.
  for (const fase of ['fal_polling', 'composing']) {
    const montagem = fase === 'composing', antes = chamadas, comeco = agora
    await acordar(fase, { state: montagem ? 'none' : 'rendering' }, [{}, 500], 1500, montagem ? 'curta' : 'historia-curta')
    for (let i = 0; i < 12 && chamadas === antes; i++) await avancar()
    assert.equal(chamadas, antes + 1)
    pedido = montagem ? [{ phase: 'rendering' }] : [{ allDone: false, clips: [] }]
    while (agora - comeco < 6 * 60000) { await avancar(); assert.equal(estado(), 'filming'); assert.equal(chamadas, antes + 1) }
    // Outra queda mais tarde conta do zero: a mesma folga da primeira.
    pedido = [{}, 500]
    for (let i = 0; i < 12 && chamadas === antes + 1; i++) await avancar()
    assert.equal(estado(), 'filming')
    pedido = montagem ? [{ phase: 'rendering' }] : [{ allDone: false, clips: [] }]
    for (let i = 0; i < 20; i++) { await avancar(); assert.equal(estado(), 'filming') }
  }
  assert.equal(t.de(FILMES).length, 0)
  assert.equal(t.de('/api/compose').length, 0)
  console.log('OK · cenas e montagem, offline, reconexão, pronto, três prazos, troca de filme, ausente, 500, queda curta e limpeza')
} finally {
  Date.now = relogio
  globalThis.setTimeout = agendar
  t.fala()
  await t.aba.desmontar()
}
