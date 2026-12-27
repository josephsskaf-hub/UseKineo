// KINEO-FALA-15S-GRATIS-0212 volta 3 — o POST REAL do escritor (app/api/generate-script/route.ts) com RELÓGIO e TRANSPORTES SIMULADOS, do jeito
// que o revisor independente ensaiou: Date/setTimeout de mentira (o tempo só anda quando nada mais anda), OpenAI, Supabase (perfil, contagens
// e a leitura de service role dos eventos), writeServerEvent e waitUntil de mentira. Nenhuma rede, nenhum banco, nenhum crédito.
// `rotaSrc` troca a fonte da rota (a base desfeita pelo recibo); `mutar`/`mutarRota` transformam o módulo e a rota (os mutantes).
import { createOfflineLoader } from './offline-ts-loader.mjs'

const MOD = 'lib/cinematic/fala15sGratis0212.ts'
const ROTA = 'app/api/generate-script/route.ts'
const lf = (t) => String(t).replace(/\r\n/g, '\n')
const STAMP = Date.parse('2026-12-02T15:20:00Z')
const ehEscritor = (system) => String(system ?? '').includes('world-class viral YouTube Shorts scriptwriter')

export async function postarComRelogio(caso, { rotaSrc = null, off = false, mutar = null, mutarRota = null } = {}) {
  let decorrido = 0, seq = 0
  const tarefas = new Map()
  const agendar = (fn, ms) => { const id = ++seq; tarefas.set(id, { fn, em: decorrido + Math.max(0, Number(ms) || 0), id }); return id }
  const dormir = (ms) => new Promise((ok) => agendar(ok, ms))
  class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [STAMP + decorrido])) } static now() { return STAMP + decorrido } }
  const modelo = [], eventos = [], leituras = [], adiados = []
  const perfil = { plan: 'free', has_paid: false, trial_status: 'active', trial_ends_at: '2026-12-05T10:00:00Z', trial_credits_used: 0, created_at: '2026-09-20T10:00:00Z', video_credits: 10, ...(caso.perfil ?? {}) }
  const consulta = (tabela) => {
    const r = { tabela, filtros: [] }
    const q = {
      select: (cols) => { r.cols = cols; return q },
      eq: (...a) => { r.filtros.push(['eq', ...a]); return q }, neq: (...a) => { r.filtros.push(['neq', ...a]); return q },
      like: (...a) => { r.filtros.push(['like', ...a]); return q }, is: (...a) => { r.filtros.push(['is', ...a]); return q },
      gte: (...a) => { r.filtros.push(['gte', ...a]); return q }, lte: (...a) => { r.filtros.push(['lte', ...a]); return q },
      in: (...a) => { r.filtros.push(['in', ...a]); return q }, order: () => q, limit: () => q,
      maybeSingle: async () => { leituras.push({ ...r, em: decorrido }); if (/trial_ends_at/.test(r.cols ?? '') && caso.atrasoDoPerfil) await dormir(caso.atrasoDoPerfil); return { data: { ...perfil }, error: null } },
      then: (ok, erro) => {
        leituras.push({ ...r, em: decorrido })
        const daSemana = r.filtros.some((f) => f[1] === 'quality_mode')
        const count = tabela === 'videos' ? (daSemana ? caso.filmesDaSemana ?? 0 : caso.filmesNaVida ?? 0) : caso.debitos ?? 0
        return Promise.resolve({ count, error: null }).then(ok, erro)
      },
    }
    return q
  }
  const admin = {
    from: (tabela) => {
      const r = { tabela: 'admin:' + tabela, filtros: [] }
      const q = {
        select: (cols) => { r.cols = cols; return q }, eq: (...a) => { r.filtros.push(['eq', ...a]); return q }, in: (...a) => { r.filtros.push(['in', ...a]); return q },
        lte: (...a) => { r.filtros.push(['lte', ...a]); return q }, order: () => q, limit: () => q,
        then: (ok, erro) => {
          leituras.push({ ...r, em: decorrido })
          const concessao = r.filtros.some((f) => f[0] === 'eq' && f[2] === 'region_free_film_granted')
          const data = concessao ? (caso.concessao ? [{ created_at: '2026-10-28T21:00:00Z', metadata: { granted: true } }] : [])
            : caso.paisFixado ? [{ metadata: { country: caso.paisFixado } }] : []
          return Promise.resolve({ data, error: null }).then(ok, erro)
        },
      }
      return q
    },
  }
  let legado = 0, novas = 0
  const create = async (req, opts) => {
    const system = req.messages.find((m) => m.role === 'system')?.content ?? ''
    if (!ehEscritor(system)) { modelo.push({ tipo: 'juiz', em: decorrido }); return { choices: [{ message: { content: '{"hook_promises_answer":true,"ends_with_concrete_answer":true}' } }] } }
    // KINEO-TRES-PARTES-2512 também pede n=3 na escrita inicial e no retry.
    // Só o pedido da função pedidoDaFala0212 é uma reescrita da fala.
    const reescrita = /^This film is ONE 15-second shot and this script has \d+ spoken words: read aloud it runs past 15 seconds\. Rewrite the WHOLE script, shorter,/.test(req.messages.at(-1)?.content ?? '')
    if (reescrita && req.n !== 3) throw new Error('a reescrita precisa solicitar os três candidatos')
    const d = reescrita ? (caso.reescritas ?? [])[novas++] ?? { textos: [] } : (caso.legado ?? [])[legado++] ?? { textos: [caso.original], atraso: 0 }
    const item = { tipo: reescrita ? 'reescrita' : 'legado', em: decorrido, timeout: opts?.timeout ?? null, sinal: !!opts?.signal, pedido: reescrita ? req.messages[req.messages.length - 1]?.content : undefined }
    modelo.push(item)
    const atraso = d.atraso ?? 0
    if (!d.ignoraSinal && item.timeout !== null && atraso > item.timeout) { await dormir(item.timeout); item.fim = decorrido; throw Object.assign(new Error('Request timed out.'), { name: 'APIConnectionTimeoutError' }) }
    if (atraso) await dormir(atraso)
    item.fim = decorrido
    return { choices: (d.textos ?? []).map((t) => ({ message: { content: t } })) }
  }
  const load = createOfflineLoader({
    env: { KINEO_REVERSE_TRIAL_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture' },
    globals: { Date: Relogio, setTimeout: agendar, clearTimeout: (id) => { tarefas.delete(id) }, AbortController },
    mocks: {
      'next/server': { NextResponse: { json: (b, init) => ({ body: b, status: init?.status ?? 200 }) }, NextRequest: class {} },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-relogio-0212' } } }) }, from: consulta }) },
      '@supabase/supabase-js': { createClient: () => admin },
      '@/lib/openai': { OPENAI_SCRIPT_TIMEOUT_MS: 35000, openai: { chat: { completions: { create } } } },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { const row = { name: e.name, em: decorrido, metadata: e.metadata }; eventos.push(row); const a = caso.atrasoDoEvento?.[e.name]; if (a) await dormir(a); row.fim = decorrido; return true } },
      '@/lib/posResposta': { waitUntilDaRequisicao: () => (caso.waitUntil ? (p) => { adiados.push(p) } : null) },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' },
      '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) },
      '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
    },
    source: (rel, src) => {
      if (rel === ROTA) { const s = rotaSrc !== null ? lf(rotaSrc) : src; return mutarRota ? mutarRota(s) : s }
      if (rel === MOD) { let s = mutar ? mutar(src) : src; if (off) s = s.replace("export const FALA_15S_GRATIS_0212: ModoFala15sGratis0212 = 'on'", "export const FALA_15S_GRATIS_0212: ModoFala15sGratis0212 = 'off'"); return s }
      return src
    },
  })
  const rota = load('@/' + ROTA)
  const corpo = { topic: caso.topic, language: 'en', targetSeconds: 15, engine: 'seedance', ...(caso.corpo ?? {}) }
  const req = { json: async () => corpo, headers: { get: (n) => (String(n).toLowerCase() === 'x-vercel-ip-country' ? caso.pais ?? null : null) } }
  let pronto = false, valor, erro
  rota.POST(req).then((v) => { pronto = true; valor = v }, (e) => { pronto = true; erro = e })
  for (let i = 0; i < 2000 && !pronto; i++) {
    await new Promise(setImmediate)
    if (pronto) break
    const prox = [...tarefas.values()].sort((a, b) => a.em - b.em || a.id - b.id)[0]
    if (!prox) throw new Error('relógio: promessa pendente sem tarefa simulada')
    tarefas.delete(prox.id); decorrido = Math.max(decorrido, prox.em); prox.fn()
  }
  if (!pronto) throw new Error('relógio: o POST não terminou')
  if (erro) throw erro
  return { status: valor.status, script: valor.body?.script, decorrido, modelo, eventos: eventos.map((e) => ({ name: e.name, em: e.em, fim: e.fim ?? null })), escrito: eventos.find((e) => e.name === 'script_written')?.metadata ?? null, leituras: leituras.map((l) => ({ tabela: l.tabela, em: l.em })), adiados: adiados.length }
}
