// KINEO-DESENHO-FALA-PUBLICO-2412 — a rota do filme INTEIRA, de verdade, fora do ar: banco em memória, IA e motor falsos, nenhuma rede. Cada chamada de fora
// fica registrada; destino que ninguém previu = erro. Serve para comparar a conta da casa com a conta de um cliente no mesmo pedido.
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { AsyncLocalStorage } from 'node:async_hooks'
import { createOfflineLoader } from './offline-ts-loader.mjs'
const req = createRequire(import.meta.url)

const lido = (row, col) => { // coluna, ou metadata->>campo
  const p = col.split(/->>?/).map((x) => x.replace(/['"]/g, '')); let v = row
  for (const k of p) v = v == null ? undefined : v[k]
  return col.includes('->>') && v != null && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v
}
const igual = (a, b) => (a == null ? b == null : typeof a === 'object' ? JSON.stringify(a) === JSON.stringify(b) : String(a) === String(b))
const casa = (row, [op, col, val]) => {
  const v = lido(row, col)
  switch (op) {
    case 'eq': return v != null && igual(v, val); case 'neq': return v != null && !igual(v, val); case 'is': return val === null ? v == null : v === val
    case 'in': return val.some((x) => igual(v, x)); case 'gte': return v != null && v >= val; case 'gt': return v != null && v > val; case 'lte': return v != null && v <= val; case 'lt': return v != null && v < val
    case 'like': case 'ilike': return v != null && new RegExp('^' + String(val).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', op === 'ilike' ? 'is' : 's').test(String(v))
    case 'contains': return v != null && Object.entries(val).every(([k, x]) => igual(v[k], x))
    case 'ou': return partes(col).some((p) => condicao(row, p))
    case 'not': return !casa(row, [val[0], col, val[1]]); default: return true
  }
}
// o filtro .or() do PostgREST: "a.eq.1,and(b.lt.2,c.is.null)"
const partes = (t) => { const r = []; let n = 0, aspas = false, i0 = 0; for (let i = 0; i <= t.length; i++) { const c = t[i]; if (c === '"') aspas = !aspas; if (!aspas && c === '(') n++; if (!aspas && c === ')') n--; if (i === t.length || (!aspas && n === 0 && c === ',')) { r.push(t.slice(i0, i)); i0 = i + 1 } } return r }
const condicao = (row, p) => { const g = /^(and|or)\((.*)\)$/s.exec(p); if (g) return g[1] === 'and' ? partes(g[2]).every((x) => condicao(row, x)) : partes(g[2]).some((x) => condicao(row, x))
  const m = /^(.+?)\.(not\.)?(eq|neq|is|gte|gt|lte|lt|like|ilike|in)\.(.*)$/s.exec(p); if (!m) throw new Error('filtro .or() não lido: ' + p)
  const v = m[3] === 'is' ? (m[4] === 'null' ? null : m[4] === 'true') : m[3] === 'in' ? m[4].slice(1, -1).split(',') : m[4].replace(/^"|"$/g, ''), ok = casa(row, [m[3], m[1], v]); return m[2] ? !ok : ok }
/** Banco em memória com o jeito do cliente do Supabase. `rpc` = as funções do banco que o teste quer responder. */
export function bancoFalso(tabelas, rpc, usuario, arquivos = new Map()) {
  const linhas = (t) => (tabelas[t] ??= [])
  const consulta = (t) => {
    const q = { filtros: [], ordem: null, limite: null, modo: 'select', corpo: null, um: null, conta: false, devolve: false }
    const executa = () => {
      const todas = linhas(t)
      if (q.modo === 'insert' || q.modo === 'upsert') {
        const novas = [].concat(q.corpo).map((r) => ({ id: randomUUID(), created_at: new Date().toISOString(), ...structuredClone(r) }))
        if (novas.some((n) => tabelas.__falhaAoGravar?.(t, n))) return { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } }
        for (const n of novas) { const i = todas.findIndex((r) => r.id === n.id); if (i >= 0) { if (q.modo === 'insert') return { data: null, error: { code: '23505', message: 'duplicate key' } }; Object.assign(todas[i], n) } else todas.push(n) }
        return fim(novas)
      }
      let sel = todas.filter((r) => q.filtros.every((f) => casa(r, f)))
      if (q.modo === 'update') { for (const r of sel) Object.assign(r, structuredClone(q.corpo)); return fim(sel) }
      if (q.modo === 'delete') { tabelas[t] = todas.filter((r) => !sel.includes(r)); return fim(sel) }
      if (q.ordem) sel = [...sel].sort((a, b) => { const x = lido(a, q.ordem[0]), y = lido(b, q.ordem[0]); return (x < y ? -1 : x > y ? 1 : 0) * (q.ordem[1] ? 1 : -1) })
      if (q.faixa) sel = sel.slice(q.faixa[0], q.faixa[1] + 1)
      if (q.limite != null) sel = sel.slice(0, q.limite)
      return fim(sel)
    }
    const fim = (r) => q.um === 'single' && r.length !== 1 ? { data: null, error: { code: 'PGRST116', message: 'no rows' } } : { data: q.um ? structuredClone(r[0] ?? null) : structuredClone(r), error: null, count: r.length }
    const api = new Proxy({}, { get: (_, k) => {
      if (k === 'then') return (ok, no) => Promise.resolve().then(executa).then(ok, no)
      if (k === 'select') return (_c, o) => { if (o?.count) q.conta = true; return api }
      if (['insert', 'upsert', 'update', 'delete'].includes(k)) return (c) => { q.modo = k; q.corpo = c; return api }
      if (k === 'single' || k === 'maybeSingle') return () => { q.um = k; return api }
      if (k === 'order') return (c, o) => { q.ordem ??= [c, o?.ascending !== false]; return api }
      if (k === 'limit') return (n) => { q.limite = n; return api }
      if (k === 'range') return (a, b) => { q.faixa = [a, b]; return api }
      if (k === 'or') return (t) => { q.filtros.push(['ou', t]); return api }
      if (k === 'match') return (o) => { for (const [c, v] of Object.entries(o)) q.filtros.push(['eq', c, v]); return api }
      if (k === 'not') return (c, op, v) => { q.filtros.push(['not', c, [op, v]]); return api }
      if (k === 'filter') return (c, op, v) => { q.filtros.push([op, c, v]); return api }
      if (['eq', 'neq', 'is', 'in', 'gte', 'gt', 'lte', 'lt', 'like', 'ilike', 'contains'].includes(k)) return (c, v) => { q.filtros.push([k, c, v]); return api }
      if (['returns', 'abortSignal', 'throwOnError', 'csv'].includes(k)) return () => api
      throw new Error('banco falso não conhece .' + String(k))
    } })
    return api
  }
  const pisos = new Map()
  return { from: consulta, rpc: async (nome, args) => {
    if (nome === 'teto_envio_0201' && !rpc?.[nome]) {
      const id = args.p_job_id
      if (!args.p_versao) return {data:{code:'ler',versao:'local',dia:new Date().toISOString().slice(0,10),
        pais:linhas('kling4_trial_films').find(f=>f.job_id===id)?.country ?? 'US',piso:pisos.get(id) ?? 0}}
      if (args.p_motor) return rpc.motor_filme_0201({...args,p_acao:'reservar'})
      pisos.set(id,args.p_piso)
      return {data:{code:'ok'}}
    }
    const f = rpc[nome]; return f ? f(args) : { data: null, error: { code: 'PGRST202', message: 'no function ' + nome } } },
    auth: { getUser: async () => ({ data: { user: { ...usuario } }, error: null }), admin: { getUserById: async () => ({ data: { user: usuario }, error: null }) } },
    storage: { createBucket: async () => ({ data: {}, error: null }), updateBucket: async () => ({ data: {}, error: null }), getBucket: async () => ({ data: {}, error: null }), from: () => ({ download: async p => ({ data: arquivos.has(p) ? new Blob([arquivos.get(p)]) : null, error: null }), upload: async (p, b) => { arquivos.set(p, b); return { data: { path: p }, error: null } }, getPublicUrl: (p) => ({ data: { publicUrl: 'https://banco.example/storage/' + p } }), createSignedUrl: async (p) => ({ data: { signedUrl: 'https://banco.example/storage/' + p }, error: null }), list: async () => ({ data: [], error: null }) }) } }
}

/** Um MP3 mudo com a duração pedida (quadros de 128 kbps a 44,1 kHz). */
export const mp3De = (s) => { const q = Math.round(s / (1152 / 44100)), b = Buffer.alloc(q * 417); for (let i = 0; i < q; i++) b.set([0xff, 0xfb, 0x90, 0x00], i * 417); return b }
/** Um MP4 mínimo: só o cabeçalho com a duração, e enchimento para passar do tamanho mínimo de quem lê. O último byte diz qual clipe é. */
export const mp4De = (s, marca = 0) => { const caixa = (t, c) => { const b = Buffer.alloc(8 + c.length); b.writeUInt32BE(b.length, 0); b.write(t, 4); c.copy(b, 8); return b }
  const mvhd = Buffer.alloc(100); mvhd.writeUInt32BE(1000, 12); mvhd.writeUInt32BE(Math.round(s * 1000), 16); const f = Buffer.alloc(12_000); f[f.length - 1] = marca
  return Buffer.concat([caixa('ftyp', Buffer.from('isom0000')), caixa('moov', caixa('mvhd', mvhd)), caixa('mdat', f)]) }
/** O começo de um PNG de verdade: só o tamanho importa a quem lê. */
export const pngDe = (largura, altura) => { const b = Buffer.alloc(33); b.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(largura, 16); b.writeUInt32BE(altura, 20); return b }

export const ENV_FALSO = { FAL_KEY: 'k', OPENAI_API_KEY: 'k', NEXT_PUBLIC_SUPABASE_URL: 'https://banco.example', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k', SUPABASE_SERVICE_ROLE_KEY: 'segredo-de-teste', CRON_SECRET: 'segredo-do-cron', CREATOMATE_API_KEY: 'k', NODE_ENV: 'production', KINEO_REVERSE_TRIAL_ENABLED: 'true' }

/** Uma rota por mundo. `rede(url, init)` devolve a Response de cada chamada de fora; `ia(corpo)` devolve o texto do modelo (ou null = fora do ar). */
export function mundoDaRota({ arquivos = new Map(), usuario, tabelas, rpc, rede, ia, source, modera = null, registro = [], segundosDaVoz = 13.5, escuta = null /* (pedido) => a transcrição de um áudio, ou null = a da narração */ }) {
  const db = bancoFalso(tabelas, rpc, usuario, arquivos)
  let fala = ''
  const NOTAS = ['sexual', 'sexual/minors', 'violence', 'violence/graphic', 'hate', 'hate/threatening', 'harassment', 'harassment/threatening', 'self-harm', 'self-harm/intent', 'self-harm/instructions', 'illicit', 'illicit/violent']
  const notas = (m) => {
    const resposta = modera?.(JSON.stringify(m.input ?? m))
    if (resposta?.category_scores) return resposta
    return { flagged: false, categories: {}, category_scores: { ...Object.fromEntries(NOTAS.map((k) => [k, 0])), ...resposta } }
  }
  const responde = async (corpo) => {
    registro.push({ tipo: 'ia', corpo }); const texto = await ia(corpo)
    if (texto == null) throw Object.assign(new Error('ia fora do ar'), { status: 500 })
    return { id: 'x', choices: [].concat(texto).map((content, index) => ({ index, finish_reason: 'stop', message: { role: 'assistant', content, refusal: null } })) /* lista = várias leituras na mesma chamada */, usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }
  }
  class OpenAI { constructor() { const c = { create: (corpo) => responde(corpo), parse: (corpo) => responde(corpo) }; this.chat = { completions: c }; this.beta = { chat: { completions: c } }; this.moderations = { create: async (m) => { registro.push({ tipo: 'moderacao', corpo: m }); return { results: [notas(m)] } } }
    this.responses = { create: async () => { throw new Error('responses fora do ar') } }; this.audio = { speech: { create: async (c) => { registro.push({ tipo: 'voz', corpo: c }); fala = String(c.input ?? ''); return { arrayBuffer: async () => new Uint8Array(mp3De(segundosDaVoz)).buffer } } }, transcriptions: { create: async (c) => { const o = escuta ? await escuta(c) : null; registro.push({ tipo: 'escuta', narracao: !o }); if (o) return o; const p = fala.split(/\s+/).filter(Boolean), d = segundosDaVoz / Math.max(1, p.length); return { text: fala, duration: segundosDaVoz, words: p.map((word, i) => ({ word, start: i * d, end: (i + 0.9) * d })), segments: [{ start: 0, end: segundosDaVoz, text: fala }] } } } }; this.images = { generate: async () => { throw new Error('imagem fora do ar') } } } }
  for (const k of ['OpenAIError', 'APIError', 'APIConnectionError', 'APIConnectionTimeoutError', 'APIUserAbortError', 'RateLimitError', 'InternalServerError', 'BadRequestError']) OpenAI[k] = class extends Error {}
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } })
  const fetchFalso = async (u, init = {}) => {
    const url = String(u?.url ?? u), corpo = typeof init.body === 'string' ? (() => { try { return JSON.parse(init.body) } catch { return init.body } })() : init.body
    if (url.startsWith('https://api.openai.com/v1/chat/completions') || url.startsWith('https://fal.run/openrouter/')) { try { return json(await responde(corpo)) } catch { return json({ error: { message: 'fora do ar' } }, 500) } }
    if (url.startsWith('https://api.openai.com/v1/moderations')) { registro.push({ tipo: 'moderacao', corpo }); return json({ results: [notas(corpo)] }) }
    if (url.startsWith('https://banco.example/storage/')) { const b = arquivos.get(url.slice('https://banco.example/storage/'.length)); return new Response(b && init.method !== 'HEAD' ? b : null, { status: b ? 200 : 404 }) }
    registro.push({ tipo: 'rede', url, metodo: init.method ?? 'GET', corpo })
    const r = await rede(url, { ...init, corpo }); if (r) return r
    throw new Error('rede não prevista: ' + (init.method ?? 'GET') + ' ' + url)
  }
  // o cliente da fal traz a própria rede: aqui ele passa pela mesma porta falsa
  const fila = async (metodo, url, corpo) => { const r = await fetchFalso(url, { method: metodo, ...(corpo ? { body: JSON.stringify(corpo) } : {}) }), dados = await r.json(); if (!r.ok) throw Object.assign(new Error('fal ' + r.status), { status: r.status, body: dados }); return dados }
  const fal = { config() {}, run: async (m, o) => ({ data: await fila('POST', 'https://fal.run/' + m, o?.input) }), subscribe: async (m, o) => ({ data: await fila('POST', 'https://fal.run/' + m, o?.input) }), storage: { upload: async () => 'https://fal.media/arquivo' },
    queue: { submit: (m, o) => fila('POST', 'https://queue.fal.run/' + m, o?.input), status: (m, o) => fila('GET', `https://queue.fal.run/${m}/requests/${o.requestId}/status`), result: async (m, o) => ({ data: await fila('GET', `https://queue.fal.run/${m}/requests/${o.requestId}`), requestId: o.requestId }) } }
  const bare = {}
  for (const m of ['next/server', 'next/headers', 'next/navigation', 'next/cache', 'stripe', 'zod', '@supabase/ssr', 'resend', 'sharp', 'server-only', 'fs', 'node:fs', 'path', 'node:path', 'os', 'node:os', 'util', 'node:util', 'node:child_process', 'child_process', 'node:async_hooks', 'async_hooks', 'node:buffer', 'react', 'fs/promises', 'node:fs/promises', 'stream', 'node:stream', 'ffmpeg-static', '@vercel/functions', 'web-push', 'node:url', 'url', 'node:zlib', 'zlib', 'node:events', 'http', 'https', 'node:http', 'node:https', 'node:dns/promises', 'node:net', 'node:dns']) { try { bare[m] = req(m) } catch { /* quem pedir recebe o erro do carregador */ } }
  const load = createOfflineLoader({
    source, evaluationTimeoutMs: 120_000, env: { ...ENV_FALSO },
    globals: { Date, fetch: fetchFalso, Response, Request, Headers, FormData, Blob, File, AbortController, AbortSignal, ReadableStream, TransformStream, setTimeout, clearTimeout, setInterval, clearInterval, setImmediate, queueMicrotask, performance, crypto: globalThis.crypto, structuredClone, atob, btoa, Error, AsyncLocalStorage,
      console: { log: (...a) => registro.push({ tipo: 'log', texto: a.map(String).join(' ') }), info() {}, debug() {}, warn: (...a) => registro.push({ tipo: 'aviso', texto: a.map((x) => x?.stack ?? String(x)).join(' ') }), error: (...a) => registro.push({ tipo: 'erro', texto: a.map((x) => x?.stack ?? (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' ') }) } },
    mocks: { 'server-only': {}, ...bare, '@fal-ai/client': { fal, ApiError: class extends Error {}, createFalClient: () => fal }, openai: { __esModule: true, default: OpenAI, toFile: async (b) => b }, '@supabase/supabase-js': { createClient: () => db }, '@/lib/supabase/server': { createClient: () => db },
      '@/lib/stripe': { __esModule: true, stripe: {}, default: {} }, 'next/headers': { cookies: () => ({ getAll: () => [], get: () => undefined, set() {}, has: () => false }), headers: () => new Headers() } },
  })
  return { load, registro, tabelas, db, json, NextRequest: bare['next/server'].NextRequest }
}

const UID = '11111111-1111-4111-8111-111111111111', JOB = '22222222-2222-4222-8222-222222222222'
const J = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } })
const FOLHA_BOA = { medium: 'cartoon_3d', characters: 1, traits: [{ trait: 'otter', category: 'species', appearance: 'yes', visible: 'yes' }] }
/** Um POST inteiro na rota do filme de 15 s, sem rede e sem banco. Devolve a resposta, os envios ao motor, os eventos e o caminho do crédito. */
export async function pedirFilme({ arquivos, email, perfil = {}, corpo = {}, pais = 'US', source, script, idea, tabelas: extra = {}, folha = FOLHA_BOA, modera, recusaDoMotor = false, escuta = null, iaAntes = null, redeAntes = null, falhaAoGravar = null, bancoDoCredito = null, cabecalhos = {}, jobId = JOB, segundosDaVoz }) {
  const agora = Date.now(), iso = (ms) => new Date(agora + ms).toISOString()
  const tabelas = { profiles: [{ id: UID, email, video_credits: 40, plan: 'free', has_paid: false, trial_status: 'active', trial_ends_at: iso(5 * 864e5), trial_credits_used: 0, trial_credits_granted: 40, created_at: iso(-36e5), credit_rule: null /* KINEO-CREDITO-POR-SEGUNDO-2612: a coluna existe e nasce vazia */, ...perfil }],
    events: [], videos: [], credit_debits: [], ...extra }
  Object.defineProperty(tabelas, '__falhaAoGravar', { value: falhaAoGravar, enumerable: false }) // (tabela, linha) => true = o banco recusa esta gravação
  const conta = tabelas.profiles[0], credito = []
  const rpc = {
    debit_video_credits_service: ({ p_render, p_cost, p_user }) => { if (!tabelas.credit_debits.some((d) => d.render_id === p_render)) { tabelas.credit_debits.push({ render_id: p_render, kind: 'video', amount: p_cost, cost: p_cost, user_id: p_user, created_at: iso(0), refunded_at: null }); conta.video_credits -= p_cost; credito.push(-p_cost) } return { data: conta.video_credits, error: null } },
    refund_render_credits: ({ p_render }) => { const d = tabelas.credit_debits.find((x) => x.render_id === p_render); if (d && !d.refunded_at) { d.refunded_at = iso(0); conta.video_credits += d.amount; credito.push(d.amount) } return { data: d?.amount ?? 0, error: null } },
    ...Object.fromEntries(['reserve_kling4_trial', 'release_kling4_trial', 'record_kling4_trial_film'].map((n) => [n, () => ({ data: { code: 'ok', reserved_milliusd: 2355 }, error: null })])),
    ...(bancoDoCredito?.({ tabelas, conta, credito }) ?? {}), // KINEO-CREDITO-POR-SEGUNDO-2612 — funções de crédito do banco que o teste quer trocar (ex.: as de verdade, num Postgres em memória)
  }
  let n = 0, nMotor = 0
  const mundo = mundoDaRota({ arquivos, usuario: { id: UID, email, email_confirmed_at: iso(-36e5), created_at: iso(-36e5) }, tabelas, rpc, source, escuta, ...(modera ? { modera } : {}), ...(segundosDaVoz ? { segundosDaVoz } : {}),
    ia: async (c) => { const t = JSON.stringify(c.messages ?? '')
      const antes = iaAntes?.(t, c); if (antes !== undefined && antes !== null) return antes // quem chama responde primeiro (o descritor, o elenco)
      if (/You describe one character reference image/.test(t)) return JSON.stringify(folha)
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: [{ name: 'the otter', description: 'an adult otter with sleek brown fur, a cream belly, round dark eyes, short whiskers, a long flat tail, small webbed paws and a tiny red scarf tied around the neck' }] })
      if (!/these 9 fields/.test(t)) return null
      return JSON.stringify({ scenes: script.split(/(?<=[.!?])\s+/).slice(0, 4).map((v, i) => ({ description: `An otter on a river bank, moment ${i + 1}, soft light`, searchKeywords: ['otter', 'river'], stockSearchQuery: 'close-up otter river', negativeVisualPrompt: 'text', scenePurpose: ['HOOK', 'ESCALATION', 'DISCOVERY', 'FINAL_LINE'][i], visualIntent: 'warm animated look', visualCategory: 'nature', voiceover: v, caption: v.slice(0, 30) })) }) },
    rede: async (url, init) => {
      const antes = redeAntes ? await redeAntes(url, init) : null; if (antes) return antes
      // true = recusa todo envio; um número = recusa só aquele envio (1 = o primeiro); 'rede2' = o 2º envio cai sem resposta
      const aoMotor = /queue\.fal\.run\/google\/gemini/.test(url) && !/\/requests\//.test(url)
      if (aoMotor) nMotor++
      if (aoMotor && recusaDoMotor === 'rede2' && nMotor === 2) throw new Error('socket hang up')
      if (aoMotor && (recusaDoMotor === true || recusaDoMotor === nMotor)) return new Response(JSON.stringify({ detail: [{ msg: 'content policy violation', type: 'content_policy_violation' }] }), { status: 422, headers: { 'content-type': 'application/json' } })
      if (/^https:\/\/fal\.run\//.test(url)) return J({ images: [{ url: `https://fal.media/img${++n}.png` }], url: `https://fal.media/img${n}.png`, audio: { url: 'https://fal.media/a.mp3' } })
      if (/^https:\/\/queue\.fal\.run\/.*\/requests\//.test(url)) return J(/status/.test(url) ? { status: 'COMPLETED' } : { images: [{ url: `https://fal.media/img${++n}.png` }] })
      if (/^https:\/\/queue\.fal\.run\//.test(url)) { const id = randomUUID(), b = `${url.split('?')[0]}/requests/${id}`; return J({ request_id: id, status: 'IN_QUEUE', status_url: `${b}/status`, response_url: b, cancel_url: `${b}/cancel` }) }
      if (/^https:\/\/banco\.example\/storage/.test(url)) return new Response(null, { status: 404 })
      if (/^https:\/\/fal\.media/.test(url)) return new Response(pngDe(768, 1376), { status: 200, headers: { 'content-type': 'image/png' } })
      return null } })
  const body = { generationId: jobId, prompt: script, original_idea: idea, duration: 15, language: 'en', script_mode: 'ai', engine: 'seedance', voice_mode: 'characters', dialogue_or_ask: true, dialogue_idea: idea, ...corpo }
  const res = await mundo.load('@/app/api/generate-video-cinematic/route.ts').POST(new mundo.NextRequest('https://www.usekineo.com/api/generate-video-cinematic', { method: 'POST', headers: { 'content-type': 'application/json', 'x-vercel-ip-country': pais, ...cabecalhos }, body: JSON.stringify(body) }))
  const texto = await res.text(); let json; try { json = JSON.parse(texto) } catch { json = { texto } }
  const limpa = (t) => t.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').replace(/img\d+/g, 'IMG').replace(/"seed":\d+/g, '"seed":0').replace(/\d{13}/g, 'T')
  const envios = mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo === 'POST' && /fal\.run/.test(x.url)).map((x) => limpa(x.url + ' ' + (typeof x.corpo === 'string' ? x.corpo : JSON.stringify(x.corpo))))
  const evento = (nome) => tabelas.events.filter((e) => e.name === nome).map((e) => e.metadata)
  return { mundo, tabelas, conta, body, pedidos: mundo.registro.filter((x) => x.tipo === 'rede' && x.metodo !== 'GET'), claim: tabelas.events.filter((e) => /claim/.test(e.name)), status: res.status, json, credito, saldo: conta.video_credits, envios, evento, razao: json?.dialogueUnavailable ?? null, fala: evento('fala_dos_personagens_2511')[0]?.modo ?? json?.fala_2511?.modo ?? null }
}
