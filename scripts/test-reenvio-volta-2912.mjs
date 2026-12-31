// O gerador e a espera são reais. Servidor e passagem do tempo só em memória.
import assert from 'node:assert/strict'
import { gerador, pessoa, FILMES, GERADOR } from './test-support/pessoa-na-tela-2712.mjs'

const filme = '11111111-2222-4333-8444-555555555555'
const outro = '33333333-3333-4333-8333-333333333333'
const expirou = { error: 'trial expired', reason: 'trial_ended', trialCreditsUsed: 10, balance: 0, upsell: 'creator' }
const espera = { state: 'rendering', starting: false }
const entregue = { state: 'completed', owner_id: 'u1', video_id: filme, video_url: '/teste.mp4', render_id: 'montagem' }
const vivo = (age = 95) => ({ id: outro, stage: 'scenes', started_at: new Date(Date.now() - age * 1000).toISOString() })

async function caso({ perdeu, gate = expirou, lista = [], consultas = [], esperaFilme = true, troca, esperado = 1, status = 402, pending = false }) {
  let id, post = 0, leu = [], liberar
  const t = await gerador(pessoa(150), {
    troca, casa(c, body) {
      if (c === '/api/generate-broll-plan') return [{ globalStyle: 'film', scenes: [{ sceneNumber: 1, brollPrompt: 'light', shotType: 'wide' }] }]
      if (c === FILMES) {
        post++
        id ??= body.generationId
        assert.equal(body.generationId, id)
        if (perdeu && post === 1) throw new TypeError('offline')
        if (pending && post === 1) return [{ pending: true, retry_after_ms: 3000 }, 503]
        return [gate, status]
      }
      if (c === '/api/renders/in-flight') return [{ films: lista }]
      return null
    },
  })
  const original = globalThis.fetch, tempo = globalThis.setTimeout
  globalThis.requestAnimationFrame = window.requestAnimationFrame
  globalThis.fetch = async (url, opts) => {
    if (!url.startsWith('/api/compose/active?generationId=')) return original(url, opts)
    const g = url.split('=')[1]
    leu.push(g)
    const r = consultas.shift()
    if (r === 'offline') throw new TypeError('offline')
    return { ok: true, status: 200, json: async () => r ? { generation_id: g, ...r } : { degraded: true } }
  }
  const estado = () => t.acha((p,tipo) => tipo === 'main')[0]?.props['data-fluxo-a-filme']
  try {
    await t.ate(() => t.botao(/create my/i), 'revisão')
    globalThis.setTimeout = (fn, ms, ...args) => {
      if (post && (ms === 3000 || ms === 10000) && fn.name === '') { liberar = fn; return 0 }
      return tempo(fn, ms, ...args)
    }
    await t.clica(t.botao(/create my/i))
    await t.ate(() => post > 0, 'pedido')
    await t.assenta()
    while (liberar) {
      assert.equal(estado(), 'filming', 'continua esperando')
      assert.deepEqual(t.aba.log.events.filter(([n]) => n === 'generation_stage_error' || n === 'generate_failed'), [])
      const continua = liberar
      liberar = null
      continua()
      await t.assenta(10)
    }
    assert.equal(post, esperado, 'não repete POST confirmado')
    if (esperaFilme) {
      assert.equal(estado(), 'ready')
      assert.ok(t.acha((p, tipo) => tipo === 'video' && p.src === entregue.video_url).length)
      assert.equal(t.aba.log.events.some(([n]) => ['generate_failed','generation_stage_error','upgrade_modal_opened'].includes(n)), false)
      assert.equal(t.idas.length, 0)
      assert.equal(leu.at(-1), lista.length ? outro : id)
    } else {
      assert.notEqual(estado(), 'ready')
      assert.notEqual(estado(), 'filming')
      assert.equal(t.acha((p, tipo) => tipo === 'video' && p.src === entregue.video_url).length, 0)
    }
  } finally {
    t.fala()
    globalThis.setTimeout = tempo
    await t.aba.desmontar()
  }
}

try {
  await caso({ perdeu: true, consultas: [espera, 'offline', espera, entregue] })
  await caso({ perdeu: true, consultas: [null, espera, entregue], esperado: 2 })
  await caso({ consultas: [entregue] })
  await caso({ status: 200, gate: {}, consultas: [espera, entregue] })
  await caso({ pending: true, consultas: [entregue], esperado: 2 })
  await caso({ lista: [vivo()], consultas: [null, espera, entregue] })
  await caso({ lista: [vivo()], consultas: [null, 'offline', entregue] })
  await caso({ lista: [vivo()], gate: { ...expirou, reason: 'trial_credits_spent' }, consultas: [null, entregue] })
  for (const item of [
    { lista: [] }, { lista: [vivo(901)] }, { lista: [vivo(), vivo()] },
    { lista: [vivo()], gate: { ...expirou, trialCreditsUsed: 0 } },
    { lista: [vivo()], gate: { ...expirou, reason: 'plan_ai_engine' } },
    { consultas: [{ ...entregue, generation_id: 'outra' }] },
    { consultas: [{ state: 'failed' }] }, { gate: { resume_same_generation: true }, consultas: [entregue] },
  ]) await caso({ esperaFilme: false, ...item })
  await assert.rejects(caso({ perdeu: true, consultas: [espera, entregue],
    troca: ['sem consulta', GERADOR, 'if (await followSubmission()) return', ''] }), /não repete POST confirmado/)
  console.log('OK · gerador montado, resposta perdida, 200 vazio, 402, 503 pendente, mesmo pedido, outra tentativa recente, oito negativos e mutação')
  process.exit(0)
} catch (e) { console.error(e); process.exit(1) }
