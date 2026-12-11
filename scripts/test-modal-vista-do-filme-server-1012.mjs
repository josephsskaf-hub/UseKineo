import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const film = '00000000-0000-4000-8000-000000000071'
const otherFilm = '00000000-0000-4000-8000-000000000072'
const load = createOfflineLoader({ mocks: { 'server-only': {} } })
const { findTrialReadyFilm } = load('lib/growth/trialReadyFilmServer1012.ts')

function database(tables, fail) {
  return {
    from(table) {
      let rows = tables[table] ?? []
      function value(row, field) {
        const [namespace, name] = field.split('->>')
        return name ? row[namespace]?.[name] : row[field]
      }
      return {
        select() { return this },
        eq(field, item) { rows = rows.filter(row => value(row, field) === item); return this },
        in(field, items) { rows = rows.filter(row => items.includes(value(row, field))); return this },
        order() { return this },
        limit(max) { rows = rows.slice(0, max); return this },
        then(resolve) { return Promise.resolve(resolve(fail === table ? { error: { code: 'fixture' } } : { data: rows, error: null })) },
      }
    },
  }
}
const view = (actor, name, metadata) => ({ user_id: actor, name, metadata })
const video = (actor, id, render_id, status = 'completed') => ({ user_id: actor, id, render_id, status })
const check = async (events, videos, expected, fail) =>
  assert.equal(await findTrialReadyFilm(database({ events, videos }, fail), 'owner'), expected)
const first = video('owner', film, 'render-1')
const second = video('owner', otherFilm, 'render-2')
const other = video('other', film, 'render-1')
const pending = video('owner', film, 'render-1', 'processing')
const ready = view('owner', 'video_ready_viewed', { video_id: film, attempt_id: 'attempt-1' })
const played = view('owner', 'film15_free_film_watched', { video_id: film })
const old = view('owner', 'video_ready_viewed', { attempt_id: 'attempt-1' })
const completion = view('owner', 'video_generation_completed', { attempt_id: 'attempt-1', render_id: 'render-1' })

await check([], [first, second], null)
await check([ready], [first, second], film)
await check([played], [first, second], film)
await check([ready], [other, second], null)
await check([ready], [pending, second], null)
await check([{ ...ready, user_id: 'other' }], [first], null)
await check([old, completion], [first, second], film)
await check([old, { ...completion, user_id: 'other' }], [first], null)
await check([old, completion], [other, second], null)
await check([old, { ...completion, metadata: { attempt_id: 'attempt-2', render_id: 'render-1' } }], [first], null)
await check([ready], [first], null, 'events')
await check([ready], [first], null, 'videos')
console.log('PASS · 12 controles do recibo de vista, proprietário, tentativa e filme concluído')
