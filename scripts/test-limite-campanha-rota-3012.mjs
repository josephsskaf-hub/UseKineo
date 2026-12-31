// Run the exported POST, including authentication, debit, signed claim and the provider boundary.
import assert from 'node:assert/strict'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
import { CURTA } from './test-support/filme-com-ficha-2712.mjs'

const script = CURTA.falas.map((text, i) => ['HOOK (0-4s)', 'MICRO REWARD 1', 'PAYOFF'][i] +
  ': [Pexels: ' + CURTA.visuais[i] + '] ' + text).join('\n\n')
const idea = CURTA.ideia
for (const [pais, code, denied] of [['BR', 'ok', 'outros'], ['US', 'cap', 'geral'], ['US', 'ok', null]]) {
  let reservations = 0
  const r = await pedirFilme({
    email: 'client@example.org', script, idea, pais,
    corpo: { voice_mode: 'narrator', dialogue_or_ask: false },
    tabelas: {
      kling4_trial_films: Array.from({ length: 8 }, (_, i) => ({
        job_id: 'earlier-' + i, user_id: 'other-' + i, country: 'BR',
        request_day: new Date().toISOString().slice(0,10), reserved_milliusd: 2355, released_at: null, settled_milliusd: null,
      })),
    },
    bancoDoCredito: () => ({
      reserve_kling4_trial: () => { reservations++; return { data: { code, reserved_milliusd: 2355 }, error: null } },
    }),
  })
  // The measured narration uses Gemini Flash TTS before the reservation. Count video endpoints only.
  const movies = r.pedidos.filter(p => p.metodo === 'POST' && !new URL(p.url).pathname.endsWith('-tts') &&
    /gemini|kling|seedance|h3-max|text-to-video|image-to-video/.test(p.url))
  const summary = JSON.stringify({ pais, code, status: r.status, reason: r.json.reason, reservations, credits: r.credito, engines: movies.map(p => new URL(p.url).pathname) })
  console.log(summary)
  assert.equal(reservations, denied === 'outros' ? 0 : 1, summary)
  if (denied) {
    assert.equal(r.status, 422)
    assert.deepEqual(r.json, { reason: 'free_films_full_today', refunded: true, saved: true })
    assert.equal(movies.length, 0)
    assert.ok(r.credito[0] < 0)
    assert.deepEqual(r.credito, [r.credito[0], -r.credito[0]])
    assert.equal(r.saldo, 40)
    assert.deepEqual(r.evento('free_film_cap_reached').map(e => ({ ...e })), [{ grupo: denied, pais }])
    for (const event of ['free_film_engine_used','dialogue_not_possible']) assert.equal(r.evento(event).length, 0)
    const claim = r.evento('cinematic_submission_claim')[0]
    assert.equal(claim.status, 'released')
    assert.deepEqual({ ...claim.response.free_film_draft }, { idea, script })
  } else {
    assert.equal(r.status, 200)
    assert.equal(movies.length, 1)
    assert.equal(r.credito.length, 1)
    assert.equal(r.evento('free_film_cap_reached').length, 0)
  }
}

