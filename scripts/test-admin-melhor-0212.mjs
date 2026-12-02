import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const plain = (value) => JSON.parse(JSON.stringify(value))
const load = createOfflineLoader()
const presence = load('lib/admin/livePresence.ts')
const notes = load('lib/admin/filmNotes.ts')
const engines = load('lib/engineLabel.ts')
const hour = 3_600_000
const now = Date.parse('2026-12-02T15:00:00Z')
const at = (age) => new Date(now - age).toISOString()
const activity = (name, session_id, user_id, age, other = {}) => ({
  name, session_id, user_id, created_at: at(age), is_bot: 'false', path: '/create/film', ...other,
})
const arrival = (rows, age) => presence.liveArrivalFor(rows, presence.liveSessionStarts(rows, now), 'owner', at(age), now)
const current = activity('studio_viewed', 'current', 'owner', 2000)
const landing = (age, who = null) => activity('landing_session_started', 'current', who, age)
assert.equal(arrival([current, landing(120_000)], hour - 1)?.account, 'new')
assert.equal(arrival([current, landing(120_000)], hour)?.account, 'returning')
assert.equal(arrival([current, landing(120_001)], 0), null)
assert.equal(arrival([current, landing(3000), landing(130_000)], 0), null)
assert.equal(arrival([activity('visit_tab_visible', 'current', 'owner', 2000)], 0), null)
assert.equal(arrival([current, landing(3000, 'other')], 0), null)
assert.equal(arrival([current, activity('studio_viewed', 'current', 'other', 2200), landing(3000)], 0), null)
assert.equal(arrival([current, activity('landing_session_started', 'old', 'owner', 3000)], 0), null)
assert.equal(arrival([current, activity('landing_session_started', 'current', null, 3000, { path: '/admin' })], 0), null)
assert.equal(arrival([current, activity('landing_session_started', 'current', null, 3000, { is_bot: 'true' })], 0), null)

const link = 'https://example.invalid/film'
const reviewers = notes.reviewerNotesByLink([
  { link, fonte: 'gemini', nota: 3, updated_at: at(hour) },
  { link, fonte: 'gemini', nota: 8, updated_at: at(4000) },
  { link, fonte: null, nota: 0, updated_at: at(3500) },
  { link, fonte: 'revisor', nota: 4, updated_at: at(5000) },
  { link, fonte: 'auto', nota: 9, updated_at: at(1000) },
])
assert.deepEqual(plain(reviewers.get(link)), { gemini: { score: 8, at: at(4000) }, claude: { score: 0, at: at(3500) } })
const auto = (session_id, age, rest) => ({ session_id, created_at: at(age), versao: notes.FILM_AUTO_NOTE_VERSION, ...rest })
const automatic = notes.autoNotesByVideoId([
  auto('film', 6000, { nota: 3 }),
  auto('film', 5000, { score: 5 }),
  auto('film', 3000, { nota: 10, versao: 'old' }),
  auto('unrelated-film', 1000, { nota: 10, video_url: link }),
  auto('', 1000, { nota: 10, video_url: link }),
])
assert.deepEqual(plain(automatic.get('film')), { score: 5, at: at(5000) })
assert.equal(automatic.has(link), false)
const merged = { ...reviewers.get(link), auto: automatic.get('film') }
assert.deepEqual(plain(notes.filmNoteSignals(merged, at(7 * hour), now).divergent), ['gemini', 'claude'])
const waiting = { gemini: null, claude: null, auto: automatic.get('film') }
assert.equal(notes.filmNoteSignals(waiting, at(6 * hour), now).overdue, false)
assert.equal(notes.filmNoteSignals(waiting, at(6 * hour + 1), now).overdue, true)
assert.equal(notes.filmNoteSignals(waiting, null, now).waitingMs, null)
assert.equal(notes.filmNoteSignals(merged, at(7 * hour), now).overdue, false)
const film = (id, age, filmNotes) => ({ id, deliveredAt: at(age), engine: 'MiniMax H3 Turbo', notes: filmNotes })
const [today, week] = notes.reviewerFilmStats([
  film('a', 24 * hour, merged), film('a', 24 * hour, merged),
  film('b', 168 * hour, { ...waiting, gemini: { score: 10, at: at(2000) } }),
  film('c', hour, waiting), film('old', 168 * hour + 1, merged), film('future', -1, merged),
], now)
assert.deepEqual(plain(today.engines[0].gemini), { count: 1, mean: 8, eightPlus: 1 })
assert.deepEqual(plain(week.engines[0].gemini), { count: 2, mean: 9, eightPlus: 2 })
assert.deepEqual(plain(week.engines[0].claude), { count: 1, mean: 0, eightPlus: 0 })
assert.equal(engines.verifiedFilmEngine('seedance15_fallback'), null)
assert.equal(engines.verifiedFilmEngine('seedance15_fallback', { engine_used: 'seedance15_fallback', motor_real: 'h3_max_turbo' }), 'h3_max_turbo')
assert.equal(engines.engineLabelFor(null, 'seedance15'), 'Seedance 1.5')
assert.equal(engines.engineLabelFor(null, 'gemini_omni_flash'), 'Gemini Omni Flash 1.2')
assert.equal(engines.recordedFilmEngine('gemini_omni_flash'), null)
console.log('Admin: confirmed arrivals, reviewer isolation and hour limits, elapsed delivery, deduplication and honest engine receipts passed.')
