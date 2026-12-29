// The static GPT schema and the two standalone TS modules are consumed
// without a bundler. Regenerate their lists with --write. Default is a check.
import { readFileSync, writeFileSync } from 'node:fs'
import { STANDARD_DURATIONS } from '../lib/standardDurations.ts'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const max = Math.max(...STANDARD_DURATIONS)
const paid = new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(STANDARD_DURATIONS.slice(1).map(String))
const handoff = read('lib/gptHandoff.ts')
const pace = Number(handoff.match(/WORDS_PER_SECOND_CLASSIC = ([\d.]+)/)?.[1])
const tolerance = Number(handoff.match(/PASTE_BUDGET_OVERSHOOT = ([\d.]+)/)?.[1])
const maxWords = Math.round(Math.round(max * pace) * tolerance)
if (!maxWords) throw Error('Missing word budget for Standard')
const limit = read('lib/create/publicFilmControls1112.ts').match(/MAX_NEW_FILM_SECONDS = (\d+)/)
if (max !== Number(limit?.[1])) throw Error('Standard and Studio disagree on the film limit')
const buttons = read('app/(dashboard)/generate/GenerateClient.tsx').match(/const DURATION_OPTIONS:[^=]*=\s*\[([^\]]+)\]/)[1]
const classic = [...buttons.matchAll(/value:\s*(\d+)/g)].map(m => Number(m[1]))
if (!classic.length || classic.some(d => !STANDARD_DURATIONS.includes(d))) throw Error('Invalid classic durations')

function sync(path, update) {
  const original = read(path)
  const next = update(original)
  if (original === next) return
  if (!process.argv.includes('--write')) throw Error('Stale durations in ' + path)
  writeFileSync(new URL('../' + path, import.meta.url), next)
}

function syncList(path, name, values) {
  sync(path, src => {
    const declaration = new RegExp('export const ' + name + ' = \\[.*?\\] as const')
    if (!declaration.test(src)) throw Error(name)
    return src.replace(declaration, 'export const ' + name + ' = [' + values.join(', ') + '] as const')
  })
}
syncList('lib/gptHandoff.ts', 'DURATIONS', STANDARD_DURATIONS)
syncList('lib/pastedDirectives.ts', 'DURACOES_SUPORTADAS', classic)
sync('public/gpt/openapi.json', src => {
  const next = src.replace(/("durationSec":\s*\{\s*"type":\s*"integer",\s*"enum":\s*)\[[\d,\s]+\]/g,
    (_, prefix) => prefix + '[' + STANDARD_DURATIONS.join(', ') + ']')
    .replace(/Standard at [\d, ]+or \d+ (s|seconds)\b/g, 'Standard at ' + paid + ' $1')
    .replace(/shorten a copy to \d+ seconds/g, 'shorten a copy to ' + max + ' seconds')
    .replace(/`words` exceeds \d+/g, '`words` exceeds ' + maxWords)
  for (const key of ['HandoffRequest', 'HandoffResponse']) {
    const values = JSON.parse(next).components.schemas[key].properties.durationSec.enum
    if (String(values) !== String(STANDARD_DURATIONS)) throw Error(key)
  }
  return next
})
