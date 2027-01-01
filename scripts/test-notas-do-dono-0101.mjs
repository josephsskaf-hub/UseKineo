// Contratos offline. As leituras, a autenticação e o armazenamento são locais.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const read = path => readFileSync(path, 'utf8')
const require = createRequire(import.meta.url)
const now = Date.parse('2027-01-01T12:00:00Z')
Date.now = () => now
const tables = { events: [], videos: [], profiles: [], quality_receipts_2712: [], credit_debits: [], film_review_notes: [] }
const blocked = new Set(), missing = new Set()
let user = null, services = 0, refuse = false
const bucket = { getPublicUrl: path => ({ data: { publicUrl: 'https://storage.invalid/' + path } }),
  exists: async path => ({ data: !missing.has(path) }) }
const value = (row, column) => column.split(/->>?/).reduce((a, k) => a?.[k], row)
function from(table) {
  assert.ok(Object.hasOwn(tables, table), table)
  let rows = [...tables[table]], columns = '*'
  let patch
  const orders = []
  const where = predicate => { rows = rows.filter(predicate); return q }
  const q = {
    select(fields) { columns = fields; return q },
    eq: (k, v) => where(r => k.includes('->>') ? String(value(r, k)) === v : value(r, k) === v),
    is: (k, v) => where(r => (value(r, k) ?? null) === v),
    update(fields) { assert.equal(table, 'events'); patch = fields; return q },
    in: (k, vs) => where(r => vs.includes(value(r, k))),
    like: (k, v) => where(r => r[k]?.startsWith(v.slice(0, -1))),
    not: (k, op, v) => where(r => r[k] != v),
    gte: (k, v) => where(r => r[k] >= v), lte: (k, v) => where(r => r[k] <= v),
    order(k, { ascending }) { orders.push([k, ascending]); return q },
    range(start, end) {
      for (const [k, asc] of orders.reverse()) rows.sort((a, b) => (asc ? 1 : -1) * String(a[k]).localeCompare(String(b[k])))
      return { data: rows.slice(start, end + 1).map(r => Object.fromEntries(columns.split(',').map(c => {
        const [key, path = key] = c.split(':')
        return [key, value(r, path)]
      }))) }
    },
    maybeSingle() {
      if (patch && rows.length) {
        assert.equal(rows.length, 1)
        assert.equal(rows[0].name, 'lista_de_notas_0101')
        if (falhaCache) return { error: { code: 'offline' } }
        Object.assign(rows[0], patch)
      }
      return { data: rows[0] ?? null }
    },
    insert(e) {
      assert.equal(table, 'events')
      if (refuse) return { error: { code: 'failed' } }
      if (e.id && tables.events.some(r => e.id === r.id)) return { error: { code: '23505' } }
      event(e)
      return {}
    },
  }
  return q
}
const db = { from, storage: { from: () => bucket }, auth: { admin: {
  getUserById: async id => ({ data: { user: { id, banned_until: blocked.has(id) ? '2099-01-01T00:00:00Z' : null } } }),
} } }
function event(e) {
  tables.events.push({ id: 'e' + tables.events.length, created_at: new Date(now + tables.events.length).toISOString(), ...e })
}

let transcricao, chamadas = 0, falhaCache = false
const traducoes = []
const respostas = {
  'El faro guía el barco.': 'O farol guia o barco.',
  'Маяк освещает море.': 'O farol ilumina o mar.',
}
async function traduzir(body, options) {
  traducoes.push({ body, options })
  if (body.input === 'El reloj se detuvo.') return new Promise(() => {})
  if (body.input.includes('tormenta')) throw Error('indisponível')
  return { status: 'completed', output_text: respostas[body.input] }
}
const mocks = {
  '@/lib/openai': { OPENAI_WHISPER_TIMEOUT_MS: 60000, openai: { responses: { create: traduzir }, audio: { transcriptions: {
    create: async params => {
      chamadas++
      assert.equal(params.language, 'pt')
      assert.equal(params.model, 'whisper-1')
      assert.equal(params.response_format, 'verbose_json')
      return transcricao
    },
  } } } },
  '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
  '@/lib/serverEvents': {},
  '@supabase/supabase-js': {},
  'next/link': ({ children, href }) => React.createElement('a', { href }, children),
  '@/app/(dashboard)/admin/ceo/CeoClient': () => null,
}
const cache = new Map()
function load(key, base = process.cwd()) {
  if (mocks[key]) return mocks[key]
  if (key.endsWith('.css')) return {}
  if (!key.startsWith('@/') && !key.startsWith('.')) return require(key)
  const path = key.startsWith('@/') ? resolve(key.slice(2)) : resolve(base, key)
  const alias = '@/' + path.substring(process.cwd().length + 1).replaceAll('\\', '/')
  if (mocks[alias]) return mocks[alias]
  if (key.endsWith('.json')) return require(path)
  if (cache.has(path)) return cache.get(path)
  const file = existsSync(path + '.ts') ? path + '.ts' : path + '.tsx'
  const js = ts.transpileModule(read(file), { compilerOptions: { target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText
  const exports = {}
  cache.set(path, exports)
  new Function('exports', 'require', js)(exports, name => load(name, dirname(path)))
  return exports
}
const shared = load('@/app/api/admin/_shared/db')
shared.serviceClient = () => { services++; return db }
const admin = { id: 'admin', email: [...shared.ADMIN_EMAILS][0] }
const { GET, POST, fetchCache } = load('@/app/api/admin/notas/route')
const page = load('@/app/admin/notas/page').default
const { Fim, Rodada } = load('@/components/admin/NotasDoDia0101')
const { diferencas } = load('@/lib/admin/notas0101')
const url = 'https://local.invalid/api/admin/notas'
const voz = load('@/app/api/admin/notas/voz/route')
const webm = Buffer.from('1a45dfa38018538067ff1f43b675ffe78100a386810000800000', 'hex')
function ditar(tipo = 'audio/webm;codecs=opus', bytes = webm, segundos = 1) {
  const body = new FormData()
  body.set('audio', new Blob([bytes], { type: tipo }), 'voz')
  body.set('segundos', String(segundos))
  return voz.POST(new Request(url + '/voz', { method: 'POST', body }))
}
const get = (s = '') => GET(new Request(url + s))
const json = async s => { const r = await get(s); assert.equal(r.status, 200); return r.json() }
const post = b => POST(new Request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ lista: '2027-01-01', pulou: false, ...b }) }))
assert.equal(fetchCache, 'force-no-store')
for (const [visitor, status] of [[null, 401], [{ email: 'visitante@example.invalid' }, 403]]) {
  user = visitor
  assert.equal((await page()).props.denied, true)
  assert.equal((await get()).status, status)
  assert.equal((await get('?filme=abc')).status, status)
  assert.equal((await post({})).status, status)
  assert.equal((await ditar()).status, status)
}
assert.equal(services, 0)
user = admin
assert.equal((await ditar('audio/webm', new Uint8Array(4 * 1024 * 1024 + 1))).status, 413)
assert.equal((await ditar('audio/webm', webm, 61)).status, 413)
assert.equal((await ditar('text/plain')).status, 415)
assert.equal((await ditar('audio/mp4', webm)).status, 415)
const longo = Buffer.from('1a45dfa38018538067ff1f43b675ffe782ee48a386810000800000', 'hex')
assert.equal((await ditar('audio/webm', longo)).status, 413)
assert.equal(chamadas, 0)
const fala = { text: '  Cortar antes. ', duration: 2, words: [{ word: 'Cortar' }, { word: 'antes' }], segments: [{ avg_logprob: -0.37 }] }
for (const invalida of [{ text: '' }, { words: [] }, { text: '...' }, { segments: [] },
  { segments: [{ avg_logprob: -0.2 }, { avg_logprob: -1.01 }] }]) {
  transcricao = { ...fala, ...invalida }
  const r = await ditar()
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { texto: '' })
}
transcricao = { ...fala, duration: 61 }
assert.equal((await ditar()).status, 413)
transcricao = { ...fala, segments: [{ avg_logprob: -1 }] }
assert.deepEqual(await (await ditar()).json(), { texto: 'Cortar antes.' })
const mp4 = Buffer.alloc(48)
mp4.writeUInt32BE(12); mp4.write('ftyp', 4); mp4.write('M4A ', 8)
mp4.writeUInt32BE(36, 12); mp4.write('moov', 16)
mp4.writeUInt32BE(28, 20); mp4.write('mvhd', 24)
mp4.writeUInt32BE(1000, 40); mp4.writeUInt32BE(61000, 44)
assert.equal((await ditar('audio/mp4', mp4)).status, 413)
mp4.writeUInt32BE(1200, 44)
assert.deepEqual(await (await ditar('audio/mp4', mp4)).json(), { texto: 'Cortar antes.' })
assert.equal(tables.events.length, 0)
const { formatoDisponivel, erroMicrofone } = load('@/components/admin/useVozNota0101')
assert.match(erroMicrofone(new DOMException('', 'NotAllowedError')), /permissões deste site/)
assert.equal(erroMicrofone(new DOMException('', 'NotFoundError')), '')
assert.equal(await formatoDisponivel(), undefined)
globalThis.MediaRecorder = { isTypeSupported: t => t !== 'audio/webm;codecs=opus' }
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: {
  getUserMedia: () => {}, enumerateDevices: async () => [{ kind: 'audioinput' }],
} } })
assert.equal(await formatoDisponivel(), 'audio/mp4')
navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput' }]
assert.equal(await formatoDisponivel(), undefined)
for (const lista of [async () => [], async () => { throw new Error('bloqueado') }]) {
  navigator.mediaDevices.enumerateDevices = lista
  assert.equal(await formatoDisponivel(), 'audio/mp4')
}
const { tipoDoPedido } = load('@/lib/admin/filmesNotas0101')
assert.equal(tipoDoPedido({}), null)
assert.equal(tipoDoPedido({ voz: 'characters' }), null)
assert.equal(tipoDoPedido({ estilo: 'anime', conversaLonga: {} }), 'anime · conversa')
assert.equal(tipoDoPedido({ visual: 'anime' }), 'anime')
assert.equal(tipoDoPedido({ visual: 'photoreal', voz: 'outra' }), 'filme realista')
assert.equal(tipoDoPedido({ visual: 'anime', voz: 'characters' }), 'anime · conversa')
assert.equal(tipoDoPedido({ estilo: 'illustration', modo: 'falado' }), 'desenho · conversa')
assert.equal(tipoDoPedido({ estilo: 'photoreal', narrado: true }), 'filme realista · narrado')
assert.equal((await json('?resumo=1')).total, 0)
assert.equal(tables.events.length, 0)
assert.deepEqual((await json()).filmes, [])
assert.equal((await json()).resumo.sua, null)
tables.events.length = 0
const id = i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0')
const internal = load('@/lib/internalAccounts').INTERNAL_EXACT_EMAILS[0]
function film(i, score, options = {}) {
  const owner = 'owner-' + i, render = 'render-' + i, session_id = 'gen-' + i
  const path = owner + '/' + render + '.mp4'
  const link = bucket.getPublicUrl(path).data.publicUrl
  const topic = options.topic || 'O farol na tempestade'
  tables.profiles.push({ id: owner, name: 'PerfilOculto', email: options.ours ? internal : owner + '@example.invalid' })
  tables.videos.push({ id: id(i), user_id: owner, video_url: link, render_id: render, created_at: new Date(now - (options.age || i) * 3600000).toISOString(),
    status: 'completed', quality_mode: 'cinematic_ai', topic, script: options.script, duration: 15, published_via: options.quarantine ? 'quarantine' : null })
  if (score != null) tables.film_review_notes.push({ link, produto: 'filme', fonte: 'gemini', nota: score, defeitos: ['Corte abrupto'] })
  event({ name: 'compose_submission_claim', user_id: owner, session_id, metadata: { status: 'done', render_id: render } })
  event({ name: 'cinematic_submission_claim', user_id: owner, session_id, metadata: { status: 'settled', resolution_reference: 'debit-' + i,
    studio_order: options.order, response: { prompt: topic, language: options.lang, voiceover_script: options.voiceover, quality_snapshot: { style: { look: options.look } }, narrado_3112: options.narrado, kids_cartoon: options.kids, romance_adulto: options.romance } } })
  if (options.block) blocked.add(owner)
  if (options.missing) missing.add(path)
  if (options.refund) tables.credit_debits.push({ render_id: 'debit-' + i, refunded_at: '2027-01-01' })
  if (options.returned) tables.quality_receipts_2712.push({ video_id: id(i) })
  if (options.reject) event({ name: 'content_moderation_blocked', user_id: owner, metadata: {} })
}
film(1, 6, { block: true })
film(2, 6, { quarantine: true })
film(3, 6, { topic: 'Uma criança corre' })
film(4, 6, { topic: 'Romance adulto na praia' })
film(5, 6, { refund: true })
film(6, 6, { missing: true })
film(7, 6, { reject: true })
film(8, 6, { returned: true })
film(9, 6, { kids: true })
film(10, 6, { romance: true })
film(11, 8)
film(12, 7.5, { order: { look: 'animated3d', voice: 'characters' }, topic: 'PerfilOculto contato@example.invalid https://example.invalid farol' })
const roteiro = 'A embarcação avança devagar, enquanto a luz do farol corta a tempestade.'
film(13, 9.4, { topic: roteiro, order: { look: 'animated3d', voice: 'characters' } })
event({ name: 'script_written', user_id: 'owner-13', metadata: { original_idea: 'Mostrar um barco à noite.', script_head: roteiro } })
film(14, null)
film(15, 8, { ours: true })
film(16, 6.2)
film(17, 9.1, { look: 'anime', narrado: true })
film(18, 9.9)
film(19, 7)
film(20, null)
film(21, 7, { ours: true })
film(22, 8, { age: 96 })
film(23, 9, { age: 350 })
film(24, 5)
event({ name: 'nota_do_dono_0101', user_id: admin.id, session_id: id(24), metadata: { lista: '2026-12-31', nota: 9, pulou: false } })
const [start, concurrent] = await Promise.all([json(), json()])
assert.deepEqual(start, concurrent)
assert.deepEqual(start.filmes.map(f => f.id), [12,16,19,13,17,18,14,20,15,21].map(id))
assert.equal(start.filmes[8].origem, 'nosso')
assert.equal(start.filmes[0].tipo, 'cartoon 3D · conversa')
assert.equal(start.filmes[1].tipo, null)
assert.equal(start.filmes[4].tipo, 'anime · narrado')
assert.equal(start.filmes[3].pedido, 'Mostrar um barco à noite.')
globalThis.fetch = async (address, options) => {
  assert.equal(address, bucket.getPublicUrl('owner-12/render-12.mp4').data.publicUrl)
  assert.equal(options.headers.Range, 'bytes=0-1')
  return new Response(new Uint8Array([0, 1]), { status: 206, headers: { 'Content-Range': 'bytes 0-1/32', 'X-Private': 'owner-12' } })
}
const trecho = await GET(new Request(url + '?filme=' + id(12), { headers: { Range: 'bytes=0-1' } }))
assert.equal(trecho.status, 206)
assert.equal(trecho.headers.get('Content-Range'), 'bytes 0-1/32')
assert.equal(trecho.headers.get('X-Private'), null)
assert.match(trecho.headers.get('Cache-Control'), /no-store/)
assert.equal((await get('?filme=' + id(1))).status, 404)
assert.doesNotMatch(JSON.stringify(start), /PerfilOculto|example.invalid|owner-|abrupto|7\.5|9\.4|defeitos/)
assert.ok(start.filmes.every(f => !('conferente' in f)))
film(25, 5, { age: 1 })
assert.deepEqual(await json(), start)
assert.equal(tables.events.filter(e => e.name === 'lista_de_notas_0101').length, 1)
assert.equal((await post({ id: id(1), nota: 9 })).status, 409)
assert.equal((await post({ id: id(12), nota: 11 })).status, 400)
assert.equal((await post({ id: id(12), nota: 7.5 })).status, 400)
assert.equal((await post({ id: id(12), lista: '2026-12-31', nota: 7 })).status, 409)
refuse = true
assert.equal((await post({ id: id(12), nota: 7 })).status, 503)
refuse = false
assert.deepEqual(await (await post({ id: id(12), nota: 6, conferente: 10 })).json(), { conferente: 7.5, defeitos: ['Corte abrupto'] })
const html = '<img src=x onerror=alert(1)>' + 'x'.repeat(500)
await post({ id: id(12), nota: 10 })
await post({ id: id(12), nota: 10, comentario: html, tipo: 'inventado' })
assert.equal(tables.events.at(-1).metadata.tipo, 'cartoon 3D · conversa')
const summary = await json('?resumo=1')
assert.equal(summary.sua, 10)
assert.equal(summary.total, 1)
assert.deepEqual(summary.tipos, [])
assert.equal(summary.conferente, 7.5)
assert.equal(tables.events.at(-1).metadata.comentario.length, 400)
assert.deepEqual(await (await post({ id: id(16), pulou: true })).json(), { pulou: true })
assert.equal((await json()).resumo.total, 1)
assert.ok(!(await json()).filmes.some(f => f.id === id(16) || f.id === id(12)))
for (const f of (await json()).filmes) assert.equal((await post({ id: f.id, nota: 8 })).status, 200)
const end = await json()
assert.equal(end.resumo.total, 10)
assert.equal(end.resumo.sua, 8.2)
assert.deepEqual(end.resumo.tipos, [{ tipo: 'cartoon 3D · conversa', total: 2, media: 9 }])
assert.equal(end.avaliados.filter(f => f.id === id(12)).length, 1)
assert.equal(end.avaliados.find(f => f.id === id(12)).comentario, html.slice(0, 400))
assert.equal(end.temMais, true)
assert.equal(end.resumo.pares, 8)
assert.equal(end.filmes.length, 0)
assert.equal(diferencas(end.avaliados)[0].id, id(12))
const rendered = renderToStaticMarkup(React.createElement(Fim, { dia: end }))
assert.ok(rendered.includes('&lt;img') && !rendered.includes('<img'))
assert.deepEqual((await json('?mais=1')).filmes.map(f => f.id), [id(22)])
blocked.add('owner-22')
assert.deepEqual((await json('?mais=1')).filmes, [])
assert.equal((await post({ id: id(22), nota: 9 })).status, 409)
const serverOnly = read('app/api/events/route.ts').split('const SERVER_ONLY_EVENTS = new Set([')[1].split('])')[0]
for (const name of ['nota_do_dono_0101', 'lista_de_notas_0101']) assert.ok(serverOnly.includes("'" + name + "'"))
// Outra lista, só com narrativas fictícias. Nenhum dado de perfil vai ao tradutor.
for (const linhas of Object.values(tables)) linhas.length = 0
assert.equal(traducoes.length, 0)
film(31, 8, { lang: 'es-419', script: 'El faro guía el barco.', topic: 'Pedido confidencial em outra língua.',
  order: { look: 'animated3d', voice: 'narrator' } })
film(32, 8, { lang: 'ru', topic: 'Свет маяка', voiceover: 'Маяк освещает море.' })
film(33, 8, { lang: 'en-US', script: 'The ship is heading for the lighthouse.', topic: 'El faro guía el barco.' })
film(34, 8, { lang: 'pt-BR', script: 'A luz ilumina o mar.', order: { language: 'es' } })
film(35, 8, { lang: 'es', script: 'La tormenta se acerca.' })
film(36, 8, { lang: 'es', topic: 'La noche y el mar.' })
film(37, 8, { lang: 'ru', script: 'Ребёнок играет в парке.' })
film(38, 8, { lang: 'ru', script: 'Романтическое свидание.' })
film(39, 8, { lang: 'ru', script: 'Ему 12 лет.' })
film(40, 8, { lang: 'es', script: 'El faro guía el barco.', block: true })
film(41, 8, { lang: 'es', script: 'PerfilOculto contacto@example.invalid https://example.invalid +55 11 99999 0000' })
film(42, 8, { lang: 'es', script: 'The captain and the crew are on the way to the island.' })
await json('?resumo=1')
assert.equal(traducoes.length, 0)
const [dia, simultaneo] = await Promise.all([json(), json()])
assert.deepEqual(simultaneo, dia)
assert.deepEqual(dia.filmes.map(f => f.id), [31,32,33,34,35,36,41,42].map(id))
const cartao = i => dia.filmes.find(f => f.id === id(i))
const tela = i => renderToStaticMarkup(React.createElement(Rodada, { dia, filme: cartao(i) }))
assert.equal(cartao(31).traducao, 'O farol guia o barco.')
assert.equal(cartao(32).traducao, 'O farol ilumina o mar.')
assert.match(tela(31), /cliente · cartoon 3D · narrado · espanhol/)
assert.match(tela(31), /Em português:/)
assert.match(tela(32), /russo/)
assert.match(tela(32), /Não entendi a língua/)
assert.match(tela(33), /inglês/)
assert.match(tela(34), /português/)
for (const i of [33,34,42]) assert.doesNotMatch(tela(i), /Em português:|Não entendi a língua/)
for (const i of [35,36]) {
  assert.equal(cartao(i).traducao, undefined)
  assert.match(tela(i), /Não entendi a língua/)
}
assert.deepEqual(traducoes.map(t => t.body.input).sort(), [...Object.keys(respostas), 'La tormenta se acerca.'].sort())
for (const { body, options } of traducoes) {
  assert.equal(options.timeout, 6000)
  assert.equal(options.maxRetries, 0)
  assert.ok(options.signal)
  assert.equal(body.store, false)
  assert.equal(body.model, load('@/lib/aiModels').AI_TEXT_MODELS.scenePlannerLight)
  assert.doesNotMatch(JSON.stringify(body), /PerfilOculto|example.invalid|owner-|Pedido confidencial|99999/)
}
assert.doesNotMatch(JSON.stringify(dia), /Маяк освещает|textoFalado|tormenta|defeitos|owner-/)
const registro = tables.events.find(e => e.name === 'lista_de_notas_0101')
assert.equal(registro.metadata.traducoes[id(31)], cartao(31).traducao)
assert.equal(registro.metadata.traducoes[id(35)], null)
assert.deepEqual(await json(), dia)
assert.equal(traducoes.length, 3)
await post({ id: id(31), pulou: true })
assert.equal((await json('?resumo=1')).total, 0)
assert.equal((await json()).filmes[0].id, id(32))
assert.equal(traducoes.length, 3)
// Uma lista anterior à tradução continua utilizável mesmo sem poder guardar a reserva.
delete registro.metadata.traducoes
delete registro.metadata.revisao
falhaCache = true
assert.equal((await json()).filmes[0].traducao, undefined)
assert.equal(traducoes.length, 3)
falhaCache = false
assert.equal((await json()).filmes[0].traducao, cartao(32).traducao)
assert.equal(traducoes.length, 5)
// Um tradutor que não responde não bloqueia a lista nem apaga outro resultado.
for (const linhas of Object.values(tables)) linhas.length = 0
film(43, 8, { lang: 'es', script: 'El reloj se detuvo.' })
film(44, 8, { lang: 'ru', script: 'Маяк освещает море.' })
const comAtraso = await json()
assert.equal(traducoes.find(t => t.body.input === 'El reloj se detuvo.').options.signal.aborted, true)
assert.equal(comAtraso.filmes[0].traducao, undefined)
assert.equal(comAtraso.filmes[1].traducao, cartao(32).traducao)
assert.deepEqual(await json(), comAtraso)
assert.equal(traducoes.length, 7)
console.log('OK · tradução, idiomas, privacidade, cache, falhas, voz, formatos, permissão, confiança, tipos, acesso, seleção, exclusões, lista diária, voto cego, repetição, pulo, médias, HTML, reserva e dia vazio')
