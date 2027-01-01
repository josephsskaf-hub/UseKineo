// KINEO-COPIA-LIMPA-0712 — guardião da cópia limpa do filme grátis guardada no render (missão
// docs/semana-3/MISSAO-COPIA-LIMPA-NO-RENDER-0712.md, com o "Ajuste de encaixe" da CEO de 07/12 14:15). EXECUTA o código
// real (transpilado em memória, imports trocados por falsos; sem rede, sem banco, sem Creatomate, sem Stripe, sem custo):
//   A  chave: entregue em 'off'; 'off' não liga para ninguém, 'internal' só conta da casa, 'public' todas.
//   B  RenderScript: só a plaqueta 'usekineo.com/free' da trilha 9 sai (também dentro de composição); legenda com o
//      mesmo texto em outra trilha fica; o original não muda; sem marca = null. Texto e trilha batem com lib/compose.ts.
//   C  assinaturas: vínculo, pedido, par do checkout e recibo forjados (outra conta, outro filme, outra sessão, sem
//      assinatura) não valem; caminho privado depende do segredo e recusa id que não é UUID.
//   D  compose e status executados: chave 'off' = ZERO chamadas; ligada = 2º render sem a plaqueta depois da resposta.
//   E  /api/compose/copia-limpa executada (por render_id): 401, desligada sem banco, outra conta 404, 402 SÓ com o pedido
//      gravado (ponto 3), leitura que falha = 503, paga = bucket privado e URL de 300 s.
//   G  /api/compose/clean-copy (contrato da tela, pontos 1, 2 e 5): eco do video_id; filme de outra conta unavailable;
//      stored (guardada); reexport só com RenderScript assinado e TODA mídia durável; clipe na
//      fal = unavailable; leitura que falha (vídeo, eventos, bucket) = 503, nunca unavailable.
//   H  checkout, webhook e volta (pontos 4 e 5): o checkout revalida dono/filme e assina o par; webhook grava o recibo
//      só com o par assinado; DUAS ABAS com retorno INVERTIDO: cada sessão destrava só o filme do próprio recibo; sem
//      recibo = aguardando; reexportação paga uma vez só (trava); checkout_ready só com a chave e filme entregável.
//   F  fiação: compose, status, checkout e webhook com as linhas marcadas nos lugares certos; nada de débito, preço ou
//      plano nos arquivos novos; bucket nunca público.
//   M  mutantes: cada um é aplicado (provado por diferença de texto) e deixa a verificação-alvo VERMELHA.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
const ARQ = {
  puro: 'lib/copiaLimpa0712.ts',
  serv: 'lib/copiaLimpa0712Server.ts',
  rota: 'app/api/compose/copia-limpa/route.ts',
  tela: 'app/api/compose/clean-copy/route.ts',
  compose: 'app/api/compose/route.ts',
  status: 'app/api/compose/status/[renderId]/route.ts',
  checkout: 'app/api/stripe/checkout/route.ts',
  webhook: 'app/api/stripe/webhook/route.ts',
  libCompose: 'lib/compose.ts',
}

let ok = 0
const falhas = []
const SEGREDO = 'segredo-de-teste'
const SUPA = 'https://falso.supabase.co'
const APP = 'https://www.usekineo.com'
const DONO = '11111111-2222-4333-8444-555555555555'
const OUTRO = '99999999-8888-4777-8666-555555555555'
const MARCADO = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const LIMPO = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff'
const VID_A = 'a0000000-0000-4000-8000-00000000000a'
const VID_B = 'b0000000-0000-4000-8000-00000000000b'
const VID_C = 'c0000000-0000-4000-8000-00000000000c'
const REN_A = 'a1111111-0000-4000-8000-00000000000a'
const REN_B = 'b1111111-0000-4000-8000-00000000000b'
const REN_C = 'c1111111-0000-4000-8000-00000000000c'
const LIM_A = 'a2222222-0000-4000-8000-00000000000a'
const LIM_B = 'b2222222-0000-4000-8000-00000000000b'
const S_A = 'cs_test_AAAAAAAAAAAAAAAAAAAAaaaa'
const S_B = 'cs_test_BBBBBBBBBBBBBBBBBBBBbbbb'
const S_C = 'cs_test_CCCCCCCCCCCCCCCCCCCCcccc'
const S_X = 'cs_test_XXXXXXXXXXXXXXXXXXXXxxxx'

function carregar(codigo, imports, extras = {}) {
  const js = ts.transpileModule(codigo, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  const ctx = vm.createContext({ exports, module: { exports }, console: { log() {}, warn() {}, error() {} }, Buffer, URL, URLSearchParams, Date, Error, Promise, Math, JSON, Symbol, Map, Set, Number, String, Array, Object, setTimeout, clearTimeout,
    process: { env: { SUPABASE_SERVICE_ROLE_KEY: SEGREDO, NEXT_PUBLIC_SUPABASE_URL: SUPA, NEXT_PUBLIC_APP_URL: APP } }, ...extras,
    require: (n) => { if (n === '@/lib/safety/accountSuspension') return carregar(rd('lib/safety/accountSuspension.ts'), {}); if (n === 'node:crypto') return crypto; if (!(n in imports)) throw new Error('import inesperado: ' + n); return imports[n] } })
  vm.runInContext(js, ctx, { timeout: 10_000 })
  return exports
}

// ── banco falso: events / profiles / videos + storage, com filtros de verdade e falhas por tabela ─────────────────
function bancoFalso({ profiles = {}, videos = [], falhar = [] } = {}) {
  const quebra = new Set(falhar)
  const log = { chamadas: 0, eventos: [], buckets: [], uploads: [], assinadas: [] }
  const tabelas = { events: [], stripe_events: [], profiles: Object.entries(profiles).map(([id, p]) => ({ id, ...p })), videos: videos.map((v) => ({ ...v })) }
  let t = 0
  const valor = (r, c) => { if (c.includes('->>')) { const [col, k] = c.split('->>'); const o = r[col]; return o && typeof o === 'object' ? (o[k] == null ? null : String(o[k])) : null } return r[c] }
  const consulta = (tabela) => {
    const filtros = []
    let lim = Infinity
    let desc = false
    const q = {
      select() { return q },
      update(patch) { q.patch=patch; return q },
      eq(c, v) { filtros.push([c, v]); return q },
      order(_c, o) { desc = o?.ascending === false; return q },
      limit(n) { lim = n; return q },
      _rodar() {
        log.chamadas++
        if (quebra.has(tabela)) return { data: null, error: { message: 'falha de leitura' } }
        let rows = tabelas[tabela].filter((r) => filtros.every(([c, v]) => valor(r, c) === v))
        rows = rows.slice().sort((a, b) => (desc ? (b._t ?? 0) - (a._t ?? 0) : (a._t ?? 0) - (b._t ?? 0))).slice(0, lim)
        if(q.patch) for(const row of rows) Object.assign(row,q.patch)
        return { data: structuredClone(rows), error: null }
      },
      maybeSingle() { const r = q._rodar(); return Promise.resolve(r.error ? { data: null, error: r.error } : { data: r.data[0] ?? null, error: null }) },
      then(res, rej) { return Promise.resolve(q._rodar()).then(res, rej) },
      async insert(row) {
        log.chamadas++
        await null
        if (quebra.has('insert')) return { error: { message: 'falha' } }
        if (tabelas[tabela].some((r) => r.id === row.id)) return { error: { code: '23505', message: 'duplicate' } }
        tabelas[tabela].push({ ...row, _t: ++t })
        return { error: null }
      },
    }
    return q
  }
  const objetos = new Set()
  const admin = {
    from: (tabela) => consulta(tabela),
    storage: {
      createBucket: async (nome, op) => { log.chamadas++; log.buckets.push({ nome, publico: op?.public }); return { error: null } },
      from: (bucket) => ({
        list: async (pasta, op) => { log.chamadas++; if (quebra.has('storage')) return { data: null, error: { message: 'falha' } }; const nome = op?.search; return { data: objetos.has(`${bucket}/${pasta}/${nome}`) ? [{ name: nome }] : [], error: null } },
        upload: async (caminho, buf) => { log.chamadas++; log.uploads.push({ bucket, caminho, bytes: buf.length }); objetos.add(`${bucket}/${caminho}`); return { error: null } },
        createSignedUrl: async (caminho, s, op) => { log.chamadas++; log.assinadas.push({ bucket, caminho, s, op }); return { data: { signedUrl: `https://falso/assinada/${caminho}?exp=${s}` }, error: null } },
      }),
    },
  }
  const inserirEvento = (e) => { tabelas.events.push({ name: e.name, user_id: e.userId ?? null, session_id: e.sessionId ?? null, metadata: e.metadata ?? null, _t: ++t }); log.eventos.push(e) }
  const guardar = (bucket, caminho) => objetos.add(`${bucket}/${caminho}`)
  return { admin, log, tabelas, inserirEvento, guardar }
}

function montarServidor(srcPuro, srcServ, { banco, modo = null, waitUntil = true, statusDoLimpo = {}, pollLanca = false, eventoFalha = [] } = {}) {
  // The original eager path remains the rollback contract.
  const base = { ...carregar(srcPuro, {}), COPIA_LIMPA_NA_HORA_0101: 'off' }
  const puro = modo ? { ...base, COPIA_LIMPA_NO_RENDER_0712: modo } : base
  const cre = { submetidos: [], polls: 0 }
  let n = 0
  const adiados = []
  const imports = {
    '@supabase/supabase-js': { createClient: () => { banco.log.chamadas++; return banco.admin } },
    '@/lib/compose': {
      submitCreatomateRender: async (source) => { cre.submetidos.push(source); n++; return n === 1 ? LIMPO : `d${String(n).padStart(7, '0')}-0000-4000-8000-000000000000` },
      pollCreatomateRender: async (id) => { cre.polls++; if (pollLanca) throw new Error('creatomate fora'); return { status: statusDoLimpo[id] ?? 'succeeded', url: 'https://cdn.creatomate.com/' + id + '.mp4' } },
    },
    '@/lib/posResposta': { depoisDaResposta: (_r, tarefa) => { if (!waitUntil) return false; adiados.push(tarefa()); return true } },
    '@/lib/serverEvents': { writeServerEvent: async (e) => { if (eventoFalha.includes(e.name)) return false; banco.inserirEvento(e); return true } },
    '@/lib/internalAccounts': { isInternalEmail: (e) => /@usekineo\.com$/i.test(String(e ?? '')) },
    '@/lib/reverseTrial': { isPayingProfile: (r) => !!r && (r.has_paid === true || (typeof r.plan === 'string' && r.plan.trim().toLowerCase() !== '' && r.plan.trim().toLowerCase() !== 'free')) },
    '@/lib/freeRedo/core': {
      FILM_SOURCE_EVENT: 'free_redo_film_source',
      verifyFilmSource: (_s, userId, renderId, m) => (m && m.render_id === renderId && m.authority === 'ok:' + userId ? { ok: true, source: m.source } : { ok: false, motivo: 'x' }),
      mediaUrlsOf: (src) => { const out = []; const walk = (l) => { for (const e of l ?? []) { if (e && ['video', 'audio', 'image'].includes(e.type) && typeof e.source === 'string') out.push(e.source); if (Array.isArray(e?.elements)) walk(e.elements) } }; walk(src?.elements); return out },
    },
    '@/lib/copiaLimpa0712': puro,
  }
  const serv = carregar(srcServ, imports, { fetch: async () => ({ ok: true, arrayBuffer: async () => new Uint8Array(1234).buffer }) })
  let queue
  Object.defineProperty(imports,'@/lib/filaLimpa0101',{get:()=>queue ??= carregar(rd('lib/filaLimpa0101.ts'),{
    ...imports, '@/lib/copiaLimpa0712Server':serv, '@/lib/fonteLimpa0101':{},
  },{setTimeout:fn=>fn()})})
  serv.queue = () => imports['@/lib/filaLimpa0101']
  return { puro, serv, cre, adiados }
}

function carregarRota(src, { puro, serv, banco, logado = DONO, email = 'x@gmail.com' }) {
  const r = carregar(src, {
    'next/server': { NextResponse: { json: (body, init) => ({ body, status: init?.status ?? 200, headers: init?.headers }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: logado ? { id: logado, email } : null } }) } }) },
    '@/lib/serverEvents': { writeServerEvent: async (e) => { banco.inserirEvento(e); return true } },
    '@/lib/copiaLimpa0712': puro,
    '@/lib/copiaLimpa0712Server': serv,
    get '@/lib/filaLimpa0101'(){ return serv.queue() },
  })
  return { GET: (q) => r.GET({ nextUrl: { searchParams: new URLSearchParams(q) } }), POST: (body) => r.POST({ json: async () => body }) }
}

const FONTE = () => ({
  output_format: 'mp4', width: 1080, height: 1920, duration: 15,
  elements: [
    { type: 'video', track: 1, source: 'https://x/cena1.mp4' },
    { type: 'text', track: 5, text: 'usekineo.com/free' },
    { type: 'composition', track: 2, elements: [{ type: 'text', track: 9, text: 'usekineo.com/free' }, { type: 'image', track: 3 }] },
    { type: 'audio', track: 6, source: 'https://x/voz.mp3' },
    { type: 'text', track: 9, time: 0, duration: 15, text: 'usekineo.com/free', x: '50%' },
  ],
})
const fonteGuardada = (userId, renderId, duravel) => ({
  name: 'free_redo_film_source', userId, sessionId: 'gen', metadata: { render_id: renderId, authority: 'ok:' + userId, source: { duration: 15, elements: [
    { type: 'video', track: 1, source: duravel ? `${SUPA}/storage/v1/object/public/broll/c1.mp4` : 'https://v3b.fal.media/files/b/x/c1.mp4' },
    { type: 'audio', track: 6, source: `${SUPA}/storage/v1/object/public/voiceovers/v.mp3` },
    { type: 'audio', track: 8, source: `${APP}/sfx/faceless15-pop.wav` },
    { type: 'text', track: 9, text: 'usekineo.com/free' },
  ] } },
})

// ── verificações ─────────────────────────────────────────────────────────────────────────────────────────────────
async function verificar(fontes) {
  const r = []
  const checa = (nome, cond) => r.push([nome, !!cond])
  const tenta = async (nome, fn) => { try { checa(nome, await fn()) } catch { checa(nome, false) } }
  const { puro: srcPuro, serv: srcServ, rota: srcRota, tela: srcTela, compose: srcCompose, status: srcStatus, checkout: srcCheckout, webhook: srcWebhook, libCompose } = fontes
  const puro = carregar(srcPuro, {})
  const vinculoDe = (userId, renderMarcado, renderLimpo) => ({ name: 'copia_limpa_0712_render', userId, sessionId: renderMarcado, metadata: puro.metadadosDoRenderLimpo({ secret: SEGREDO, userId, renderMarcado, renderLimpo, modo: 'public' }) })

  // A — chave
  checa('A1 chave em public (passo 2 de LIGAR-OFERTA-0712: todo filme grátis)', /export const COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'public'$/m.test(srcPuro) && puro.COPIA_LIMPA_NO_RENDER_0712 === 'public')
  checa('A2 off não liga para conta da casa nem de fora', puro.copiaLimpaAtiva('off', true) === false && puro.copiaLimpaAtiva('off', false) === false)
  checa('A3 internal só para conta da casa', puro.copiaLimpaAtiva('internal', true) === true && puro.copiaLimpaAtiva('internal', false) === false)
  checa('A4 public liga para todas', puro.copiaLimpaAtiva('public', false) === true)

  // B — RenderScript
  const f = FONTE()
  const antes = JSON.stringify(f)
  const limpa = puro.fonteSemMarca(f)
  const txt = JSON.stringify(limpa?.source ?? null)
  checa('B1 tira as 2 plaquetas da trilha 9 (topo e dentro da composição)', limpa?.removidos === 2 && !/"track":9/.test(txt))
  checa('B2 legenda com o mesmo texto em outra trilha fica', /"track":5,"text":"usekineo.com\/free"/.test(txt))
  checa('B3 cenas, voz, duração e o resto ficam iguais', limpa && limpa.source.duration === 15 && /cena1\.mp4/.test(txt) && /voz\.mp3/.test(txt) && limpa.source.elements.length === 4)
  checa('B4 o RenderScript original não muda', JSON.stringify(f) === antes)
  checa('B5 sem marca = null', puro.fonteSemMarca({ elements: [{ type: 'video', track: 1 }] }) === null && puro.fonteSemMarca(null) === null)
  const iMarca = libCompose.indexOf('  if (watermark) {\n    elements.push({')
  const blocoDaMarca = iMarca >= 0 ? libCompose.slice(iMarca, iMarca + 260) : ''
  checa('B6 texto e trilha da marca batem com lib/compose.ts', libCompose.includes(`const WATERMARK_TEXT = '${puro.TEXTO_DA_MARCA_0712}'`) && /type: 'text',\n\s+track: 9,/.test(blocoDaMarca) && blocoDaMarca.includes('text: WATERMARK_TEXT,') && puro.TRILHA_DA_MARCA_0712 === 9)

  // C — assinaturas
  const meta = puro.metadadosDoRenderLimpo({ secret: SEGREDO, userId: DONO, renderMarcado: MARCADO, renderLimpo: LIMPO, modo: 'public' })
  checa('C1 vínculo do dono vale', puro.lerVinculo0712(SEGREDO, DONO, MARCADO, meta)?.renderLimpo === LIMPO)
  checa('C2 vínculo lido por outra conta não vale', puro.lerVinculo0712(SEGREDO, OUTRO, MARCADO, meta) === null)
  checa('C3 vínculo de outro filme não vale', puro.lerVinculo0712(SEGREDO, DONO, LIMPO, { ...meta, render_marcado: LIMPO }) === null)
  checa('C4 linha forjada (sem assinatura ou trocada) não vale', puro.lerVinculo0712(SEGREDO, DONO, MARCADO, { ...meta, assinatura: undefined }) === null && puro.lerVinculo0712(SEGREDO, DONO, MARCADO, { ...meta, assinatura: 'a'.repeat(64) }) === null && puro.lerVinculo0712(SEGREDO, DONO, MARCADO, { ...meta, render_limpo: '00000000-0000-4000-8000-000000000000' }) === null)
  checa('C5 sem segredo não assina nada', puro.metadadosDoRenderLimpo({ secret: '', userId: DONO, renderMarcado: MARCADO, renderLimpo: LIMPO, modo: 'public' }) === null)
  const cam = puro.caminhoPrivado0712(SEGREDO, DONO, MARCADO)
  checa('C6 caminho privado na pasta do dono, sem o id do filme, muda com o segredo', typeof cam === 'string' && cam.startsWith(DONO + '/') && !cam.includes(MARCADO) && cam !== puro.caminhoPrivado0712('outro', DONO, MARCADO))
  checa('C7 id que não é UUID é recusado', puro.caminhoPrivado0712(SEGREDO, DONO, '../x') === null && puro.renderIdValido('../x') === false)
  const ped = puro.metadadosDoPedido(SEGREDO, DONO, MARCADO)
  checa('C8 pedido assinado só vale para o dono', puro.lerPedido0712(SEGREDO, DONO, ped) === MARCADO && puro.lerPedido0712(SEGREDO, OUTRO, ped) === null)
  checa('C9 ordem das travas do POST', puro.decidirPost0712({ ativa: false, vinculo: true, pago: true, guardada: true }) === 'desligada' && puro.decidirPost0712({ ativa: true, vinculo: false, pago: true, guardada: true }) === 'sem_copia' && puro.decidirPost0712({ ativa: true, vinculo: true, pago: false, guardada: true }) === 'pagar' && puro.decidirPost0712({ ativa: true, vinculo: true, pago: true, guardada: false }) === 'pendente' && puro.decidirPost0712({ ativa: true, vinculo: true, pago: true, guardada: true }) === 'entregar')
  const par = puro.metadadosDoCheckout0712(SEGREDO, DONO, VID_A, REN_A)
  checa('C10 par do checkout: vale para o dono; filme trocado ou outra conta não', puro.lerCheckout0712(SEGREDO, { ...par, supabase_user_id: DONO })?.videoId === VID_A && puro.lerCheckout0712(SEGREDO, { ...par, clean_copy_video_id: VID_B, supabase_user_id: DONO }) === null && puro.lerCheckout0712(SEGREDO, { ...par, supabase_user_id: OUTRO }) === null && puro.lerCheckout0712(SEGREDO, { clean_copy_video_id: VID_A, clean_copy_render_id: REN_A, supabase_user_id: DONO }) === null)
  const rec = puro.metadadosDoRecibo0712(SEGREDO, { userId: DONO, videoId: VID_A, renderId: REN_A, stripeSessionId: S_A })
  checa('C11 recibo: só a sessão e a conta dele', puro.lerRecibo0712(SEGREDO, DONO, S_A, rec)?.videoId === VID_A && puro.lerRecibo0712(SEGREDO, DONO, S_B, rec) === null && puro.lerRecibo0712(SEGREDO, OUTRO, S_A, rec) === null && puro.lerRecibo0712(SEGREDO, DONO, S_A, { ...rec, video_id: VID_B }) === null)
  checa('C12 mídia durável: nosso storage e nosso site sim; fal, Creatomate e http não', puro.midiaDuravel0712(`${SUPA}/storage/v1/object/public/a.mp4`, { supabaseUrl: SUPA, appUrl: APP }) && puro.midiaDuravel0712(`${APP}/sfx/a.wav`, { supabaseUrl: SUPA, appUrl: APP }) && !puro.midiaDuravel0712('https://v3b.fal.media/files/a.mp4', { supabaseUrl: SUPA, appUrl: APP }) && !puro.midiaDuravel0712('https://cdn.creatomate.com/a.mp4', { supabaseUrl: SUPA, appUrl: APP }) && !puro.midiaDuravel0712(`${SUPA}/storage/v1/object/sign/a.mp4`, { supabaseUrl: SUPA, appUrl: APP }))

  // D — compose e status
  await tenta('D1 explicitamente internal para conta de fora ou off para todos: volta na hora sem Creatomate, banco nem waitUntil', async () => {
    const banco = bancoFalso()
    const { serv, cre, adiados } = montarServidor(srcPuro, srcServ, { banco })
    const a = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: FONTE(), modo: 'internal' })
    const b = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'dono@usekineo.com', renderMarcado: MARCADO, watermark: true, source: FONTE(), modo: 'off' })
    const g = serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, modo: 'internal' })
    const w = await serv.registrarReciboPago0712({ id: S_A, metadata: { ...par, supabase_user_id: DONO } }, 'off')
    const c = await serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_A, modo: 'internal' })
    const c2 = await serv.vincularCheckout0712({ userId: DONO, email: 'dono@usekineo.com', videoId: VID_A, modo: 'off' })
    return a === 'desligada' && b === 'desligada' && g === false && w === false && c === null && c2 === null && cre.submetidos.length === 0 && adiados.length === 0 && banco.log.chamadas === 0 && banco.log.eventos.length === 0
  })
  await tenta('D2 chave do arquivo (public): conta de fora liga por padrão (2º render agendado, guarda agendada, checkout vincula)', async () => {
    const banco = bancoFalso({ videos: [{ id: VID_A, user_id: DONO, render_id: REN_A }] })
    banco.inserirEvento(vinculoDe(DONO, REN_A, LIM_A))
    const { serv, cre, adiados } = montarServidor(srcPuro, srcServ, { banco })
    const a = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: FONTE() })
    await Promise.all(adiados)
    const g = serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'x@gmail.com', renderMarcado: REN_A })
    await Promise.all(adiados)
    const c = await serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_A })
    return a === 'agendada' && cre.submetidos.length === 1 && g === true && banco.log.uploads.length === 1 && c?.ok === true
  })
  await tenta('D3 ligada: 2º render depois da resposta, sem a plaqueta, com vínculo assinado', async () => {
    const banco = bancoFalso()
    const { serv, cre, adiados } = montarServidor(srcPuro, srcServ, { banco })
    const a = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: FONTE(), modo: 'public' })
    await Promise.all(adiados)
    const ev = banco.log.eventos.find((e) => e.name === 'copia_limpa_0712_render')
    return a === 'agendada' && cre.submetidos.length === 1 && !/"track":9/.test(JSON.stringify(cre.submetidos[0])) && ev && ev.sessionId === MARCADO && puro.lerVinculo0712(SEGREDO, DONO, MARCADO, ev.metadata)?.renderLimpo === LIMPO
  })
  await tenta('D5 filme sem marca, ou conta de fora no modo internal = nenhum render a mais', async () => {
    const banco = bancoFalso()
    const { serv, cre } = montarServidor(srcPuro, srcServ, { banco })
    const semMarca = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: false, source: FONTE(), modo: 'public' })
    const interna = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: FONTE(), modo: 'internal' })
    return semMarca === 'sem_marca' && interna === 'desligada' && cre.submetidos.length === 0
  })
  await tenta('D6 status ligado: guarda no bucket PRIVADO depois da resposta, uma vez só', async () => {
    const banco = bancoFalso()
    banco.inserirEvento(vinculoDe(DONO, MARCADO, LIMPO))
    const { serv, adiados } = montarServidor(srcPuro, srcServ, { banco })
    const g = serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, modo: 'public' })
    await Promise.all(adiados)
    serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, modo: 'public' })
    await Promise.all(adiados)
    const up = banco.log.uploads
    return g === true && up.length === 1 && up[0].bucket === 'copias-limpas' && up[0].caminho === puro.caminhoPrivado0712(SEGREDO, DONO, MARCADO) && banco.log.buckets.every((b) => b.publico === false)
  })

  // E — /api/compose/copia-limpa
  const rotaCL = ({ modo = null, profiles = {}, antes = [], logado = DONO, falhar = [], eventoFalha = [] } = {}) => {
    const banco = bancoFalso({ profiles, falhar })
    for (const e of antes) banco.inserirEvento(e)
    const { puro: p, serv } = montarServidor(srcPuro, srcServ, { banco, modo, eventoFalha })
    return { ...carregarRota(srcRota, { puro: p, serv, banco, logado }), banco }
  }
  const vinc = vinculoDe(DONO, MARCADO, LIMPO)
  await tenta('E1 sem login = 401', async () => { const x = rotaCL({ logado: null }); return (await x.GET('render_id=' + MARCADO)).status === 401 && (await x.POST({ render_id: MARCADO })).status === 401 })
  await tenta('E2 chave em off: GET desligada, POST 404, sem abrir o banco', async () => { const x = rotaCL({ modo: 'off', antes: [vinc], profiles: { [DONO]: { plan: 'basic' } } }); const g = await x.GET('render_id=' + MARCADO); const p = await x.POST({ render_id: MARCADO }); return g.body.ativa === false && p.status === 404 && x.banco.log.chamadas === 0 })
  await tenta('E3 filme de outra conta = 404 sem_copia, nada guardado', async () => { const x = rotaCL({ modo: 'public', antes: [vinc], profiles: { [OUTRO]: { plan: 'pro' } }, logado: OUTRO }); const p = await x.POST({ render_id: MARCADO }); return p.status === 404 && p.body.erro === 'sem_copia' && x.banco.log.uploads.length === 0 })
  await tenta('E4 conta não paga = 402 com o pedido gravado; a volta acha o filme', async () => { const x = rotaCL({ modo: 'public', antes: [vinc], profiles: { [DONO]: { plan: 'free' } } }); const p = await x.POST({ render_id: MARCADO }); const g = await x.GET(''); return p.status === 402 && x.banco.log.uploads.length === 0 && g.body.render_id === MARCADO && g.body.pedida === true })
  await tenta('E6 conta paga pelo webhook = bucket privado e URL assinada de 300 s', async () => { const x = rotaCL({ modo: 'public', antes: [vinc], profiles: { [DONO]: { has_paid: true } } }); const p = await x.POST({ render_id: MARCADO }); const a = x.banco.log.assinadas[0]; return p.status === 200 && p.body.expira_em_s === 300 && a?.bucket === 'copias-limpas' && a.s === 300 })
  await tenta('E9 ponto 3: pedido NÃO gravado = 500, nunca 402', async () => { const x = rotaCL({ modo: 'public', antes: [vinc], profiles: { [DONO]: { plan: 'free' } }, eventoFalha: ['copia_limpa_0712_pedido'] }); const p = await x.POST({ render_id: MARCADO }); return p.status === 500 && p.body.erro === 'pedido_nao_gravado' })
  await tenta('E10 ponto 2: leitura que falha = 503, nunca "não existe"', async () => { const x = rotaCL({ modo: 'public', antes: [vinc], profiles: { [DONO]: { plan: 'pro' } }, falhar: ['events'] }); const p = await x.POST({ render_id: MARCADO }); const g = await x.GET('render_id=' + MARCADO); return p.status === 503 && g.status === 503 })

  // G — /api/compose/clean-copy (contrato da tela)
  const rotaTela = ({ modo = 'public', antes = [], videos = [], logado = DONO, falhar = [], statusDoLimpo = {}, pollLanca = false, guardados = [], profiles = {} } = {}) => {
    const banco = bancoFalso({ videos, falhar, profiles })
    for (const e of antes) banco.inserirEvento(e)
    for (const [u, rId] of guardados) banco.guardar('copias-limpas', puro.caminhoPrivado0712(SEGREDO, u, rId))
    const m = montarServidor(srcPuro, srcServ, { banco, modo, statusDoLimpo, pollLanca })
    return { ...carregarRota(srcTela, { puro: m.puro, serv: m.serv, banco, logado }), banco, ...m }
  }
  const VIDEOS = [{ id: VID_A, user_id: DONO, render_id: REN_A }, { id: VID_B, user_id: DONO, render_id: REN_B }, { id: VID_C, user_id: DONO, render_id: REN_C }]
  const vA = vinculoDe(DONO, REN_A, LIM_A), vB = vinculoDe(DONO, REN_B, LIM_B)
  await tenta('G1 chave em off: unavailable, checkout_ready false, eco do vídeo, sem abrir o banco', async () => { const x = rotaTela({ modo: 'off', antes: [vA], videos: VIDEOS, guardados: [[DONO, REN_A]] }); const g = await x.GET('video_id=' + VID_A); return g.status === 200 && g.body.video_id === VID_A && g.body.status === 'unavailable' && g.body.checkout_ready === false && x.banco.log.chamadas === 0 })
  await tenta('G2 sem login = 401', async () => { const x = rotaTela({ logado: null }); return (await x.GET('video_id=' + VID_A)).status === 401 })
  await tenta('G3 ponto 1: vídeo de outra conta = unavailable com eco do vídeo', async () => { const x = rotaTela({ antes: [vA], videos: VIDEOS, guardados: [[DONO, REN_A]], logado: OUTRO }); const g = await x.GET('video_id=' + VID_A); const direto = await x.serv.resolverVideo0712(x.banco.admin, OUTRO, VID_A); const dono = await x.serv.resolverVideo0712(x.banco.admin, DONO, VID_A); return g.status === 200 && g.body.video_id === VID_A && g.body.status === 'unavailable' && g.body.checkout_ready === false && direto === null && dono?.renderId === REN_A })
  await tenta('G4 ponto 1: video_id resolve para o render do dono; guardada = stored', async () => { const x = rotaTela({ antes: [vA], videos: VIDEOS, guardados: [[DONO, REN_A]] }); const g = await x.GET('video_id=' + VID_A); return g.body.video_id === VID_A && g.body.status === 'stored' && g.body.checkout_ready === true })
  await tenta('G5 chave off mantém a montagem viva', async () => { const x = rotaTela({ antes: [vB], videos: VIDEOS, statusDoLimpo: { [LIM_B]: 'rendering' } }); const g = await x.GET('video_id=' + VID_B); return g.body.status === 'stored' && g.body.checkout_ready === true })
  await tenta('G6 ponto 2: leitura que falha (vídeo, eventos, bucket) = 503, nunca unavailable', async () => {
    const a = await rotaTela({ videos: VIDEOS, falhar: ['videos'] }).GET('video_id=' + VID_A)
    const b = await rotaTela({ antes: [vA], videos: VIDEOS, falhar: ['events'] }).GET('video_id=' + VID_A)
    const c = await rotaTela({ antes: [vA], videos: VIDEOS, falhar: ['storage'] }).GET('video_id=' + VID_A)
    const d = await rotaTela({ antes: [vB], videos: VIDEOS, pollLanca: true }).GET('video_id=' + VID_B)
    return [a, b, c, d].every((x) => x.status === 503 && x.body.video_id && x.body.status === undefined)
  })
  await tenta('G6b ponto 2: cada leitura que falha LANÇA erro de leitura (vínculo, bucket, vídeo, perfil, recibo, pedido)', async () => {
    const x = rotaTela({ videos: VIDEOS, falhar: ['events', 'storage', 'videos', 'profiles'] })
    const lanca = async (fn) => { try { await fn(); return false } catch (e) { return e instanceof x.serv.ErroDeLeitura0712 } }
    const a = x.banco.admin
    return (await lanca(() => x.serv.vinculoDoFilme(a, DONO, REN_A))) && (await lanca(() => x.serv.existeNoBucket(a, DONO + '/x.mp4'))) && (await lanca(() => x.serv.resolverVideo0712(a, DONO, VID_A))) &&
      (await lanca(() => x.serv.contaPagaPeloWebhook(a, DONO))) && (await lanca(() => x.serv.reciboDaSessao0712(a, DONO, S_A))) && (await lanca(() => x.serv.ultimoPedido0712(a, DONO)))
  })
  await tenta('G7 ponto 2: filme antigo com RenderScript assinado e mídia durável = reexport', async () => { const x = rotaTela({ antes: [fonteGuardada(DONO, REN_C, true)], videos: VIDEOS }); const g = await x.GET('video_id=' + VID_C); return g.body.status === 'reexport' && g.body.checkout_ready === true })
  await tenta('G8 ponto 2: filme antigo com clipe na fal = unavailable (falha fechada)', async () => { const x = rotaTela({ antes: [fonteGuardada(DONO, REN_C, false)], videos: VIDEOS }); const g = await x.GET('video_id=' + VID_C); return g.body.status === 'unavailable' && g.body.checkout_ready === false })
  await tenta('G9 ponto 2: render limpo falhou e nada a reexportar = unavailable; RenderScript de outra conta não vale', async () => {
    const a = await rotaTela({ antes: [vB], videos: VIDEOS, statusDoLimpo: { [LIM_B]: 'failed' } }).GET('video_id=' + VID_B)
    const b = await rotaTela({ antes: [fonteGuardada(OUTRO, REN_C, true)], videos: VIDEOS }).GET('video_id=' + VID_C)
    return a.body.status === 'unavailable' && b.body.status === 'unavailable'
  })
  checa('G10 ponto 5: checkout_ready só com a chave e filme entregável', puro.checkoutPronto0712(true, 'stored') && puro.checkoutPronto0712(true, 'reexport') && !puro.checkoutPronto0712(true, 'unavailable') && !puro.checkoutPronto0712(false, 'stored'))

  // H — checkout, webhook, volta
  await tenta('H1 ponto 5: checkout revalida dono/filme: outra conta, indisponível e leitura que falha = não abre', async () => {
    const a = rotaTela({ antes: [vA, fonteGuardada(DONO, REN_C, false)], videos: VIDEOS, guardados: [[DONO, REN_A]] })
    const outra = await a.serv.vincularCheckout0712({ userId: OUTRO, email: 'o@gmail.com', videoId: VID_A })
    const indisp = await a.serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_C })
    const b = rotaTela({ antes: [vA], videos: VIDEOS, falhar: ['events'] })
    const erro = await b.serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_A })
    const bom = await a.serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_A })
    return outra?.ok === false && indisp?.ok === false && erro?.ok === false && bom?.ok === true && puro.lerCheckout0712(SEGREDO, { ...bom.metadata, supabase_user_id: DONO })?.renderId === REN_A
  })
  await tenta('H2 ponto 4: webhook grava recibo só com o par assinado', async () => {
    const x = rotaTela({ videos: VIDEOS })
    const semPar = await x.serv.registrarReciboPago0712({ id: S_A, metadata: { supabase_user_id: DONO, clean_copy_video_id: VID_A, clean_copy_render_id: REN_A } })
    const forjado = await x.serv.registrarReciboPago0712({ id: S_A, metadata: { ...par, clean_copy_sig: 'f'.repeat(64), supabase_user_id: DONO } })
    const bom = await x.serv.registrarReciboPago0712({ id: S_A, metadata: { ...par, supabase_user_id: DONO } })
    const ev = x.banco.log.eventos.filter((e) => e.name === 'copia_limpa_0712_recibo')
    return semPar === false && forjado === false && bom === true && ev.length === 1 && ev[0].userId === DONO && puro.lerRecibo0712(SEGREDO, DONO, S_A, ev[0].metadata)?.videoId === VID_A
  })
  await tenta('H3 ponto 4: DUAS ABAS, retorno INVERTIDO: cada sessão destrava só o filme do próprio recibo', async () => {
    const x = rotaTela({ antes: [vA, vB], videos: VIDEOS, guardados: [[DONO, REN_A], [DONO, REN_B]] })
    const ca = await x.serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_A })
    const cb = await x.serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_B })
    await x.serv.registrarReciboPago0712({ id: S_B, metadata: { ...cb.metadata, supabase_user_id: DONO } })
    await x.serv.registrarReciboPago0712({ id: S_A, metadata: { ...ca.metadata, supabase_user_id: DONO } })
    const voltaBnaAbaA = await x.POST({ session_id: S_B })
    const voltaAnaAbaB = await x.POST({ session_id: S_A })
    const pathA = puro.caminhoPrivado0712(SEGREDO, DONO, REN_A), pathB = puro.caminhoPrivado0712(SEGREDO, DONO, REN_B)
    return voltaBnaAbaA.status === 200 && voltaBnaAbaA.body.video_id === VID_B && voltaBnaAbaA.body.url.includes(pathB) && !voltaBnaAbaA.body.url.includes(pathA) &&
      voltaAnaAbaB.status === 200 && voltaAnaAbaB.body.video_id === VID_A && voltaAnaAbaB.body.url.includes(pathA)
  })
  await tenta('H4 ponto 4: sem recibo (webhook não chegou, ou sessão de outra conta) = 202 aguardando, sem URL', async () => {
    const x = rotaTela({ antes: [vA, { name: 'copia_limpa_0712_recibo', userId: OUTRO, sessionId: VID_A, metadata: puro.metadadosDoRecibo0712(SEGREDO, { userId: OUTRO, videoId: VID_A, renderId: REN_A, stripeSessionId: S_X }) }], videos: VIDEOS, guardados: [[DONO, REN_A]] })
    const a = await x.POST({ session_id: S_A })
    const b = await x.POST({ session_id: S_X })
    return a.status === 202 && a.body.status === 'awaiting_payment' && b.status === 202 && !a.body.url && !b.body.url && x.banco.log.assinadas.length === 0
  })
  await tenta('H5 ponto 4: reexportação paga uma vez só, mesmo com duas voltas juntas', async () => {
    const x = rotaTela({ antes: [fonteGuardada(DONO, REN_C, true)], videos: VIDEOS })
    const cc = await x.serv.vincularCheckout0712({ userId: DONO, email: 'x@gmail.com', videoId: VID_C })
    await x.serv.registrarReciboPago0712({ id: S_C, metadata: { ...cc.metadata, supabase_user_id: DONO } })
    const [a, b] = await Promise.all([x.POST({ session_id: S_C }), x.POST({ session_id: S_C })])
    const depois = await x.POST({ session_id: S_C })
    const env = x.cre.submetidos
    return env.length === 1 && !/"track":9/.test(JSON.stringify(env[0])) && [a.status, b.status].every((s) => s === 200 || s === 202) && depois.status === 200 && depois.body.video_id === VID_C
  })
  await tenta('H6 chave em off: POST da volta = 404 sem abrir o banco', async () => { const x = rotaTela({ modo: 'off', antes: [vA], videos: VIDEOS }); const p = await x.POST({ session_id: S_A }); return p.status === 404 && x.banco.log.chamadas === 0 })

  // F — fiação
  const linhasMarcadas = (s) => s.split('\n').filter((l) => l.includes('KINEO-COPIA-LIMPA-0712'))
  const mc = linhasMarcadas(srcCompose), ms = linhasMarcadas(srcStatus), mk = linhasMarcadas(srcCheckout), mw = linhasMarcadas(srcWebhook)
  checa('F1 compose: 1 import + 1 chamada, nada mais', mc.length === 2 && /^import \{ pedirCopiaLimpaNoCompose \} from '@\/lib\/copiaLimpa0712Server'/.test(mc[0]) && /^\s+await pedirCopiaLimpaNoCompose\(\{ userId: authenticatedUserId, email: emailDaConta, renderMarcado: renderId, watermark: watermarkApplied, source \}\)/.test(mc[1]))
  const iChamada = srcCompose.indexOf('await pedirCopiaLimpaNoCompose(')
  checa('F2 compose: chamada depois do 503 de recuperação sem esperar o medidor', iChamada > srcCompose.indexOf("{ error: 'Your render was accepted and is being recovered safely.'") && iChamada > srcCompose.indexOf('await guardarFonteDoFilme(') && !srcCompose.includes('await checkCreatomateQuota(composeAdmin)'))
  checa('F3 status: 1 import + 1 gancho fora do modo serviço, depois da cópia ao bucket público', ms.length === 2 && /^\s+if \(!isServiceFinish\) agendarGuardaDaCopiaLimpa0712\(\{ userId: user\.id, email: user\.email, renderMarcado: renderId \}\)/.test(ms[1]) && srcStatus.indexOf(ms[1]) > srcStatus.indexOf('if (!adiarEntrega) await copiarParaOBucket()'))
  const novos = srcPuro + srcServ + srcRota + srcTela
  const semComentario = novos.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  checa('F4 nada de débito, preço, Stripe ou plano nos arquivos novos; única escrita direta = a trava em events', !/debitVideoCredits|video_credits|checkoutPricing|\bstripe\.|\.rpc\(|\.from\([^)]*\)\s*\.(update|upsert|delete)\(/.test(semComentario) && (semComentario.match(/\.insert\(/g) ?? []).length === 1 && /admin\.from\('events'\)\.insert\(\{ id, name: EVENTO_REEXPORT_TRAVA_0712/.test(srcServ))
  checa('F5 bucket da cópia limpa nunca público nem URL pública', /createBucket\(BUCKET_COPIA_LIMPA_0712, \{ public: false/.test(srcServ) && !/getPublicUrl|public: true/.test(srcServ + srcRota + srcTela))
  checa('F6 usuário só de auth.getUser nas rotas', /supabase\.auth\.getUser\(\)/.test(srcRota) && /supabase\.auth\.getUser\(\)/.test(srcTela) && !/user_id|searchParams\.get\('user/.test((srcRota + srcTela).replace(/\/\/.*$/gm, '')))
  checa('F7 pago = perfil do webhook (copia-limpa) e recibo do webhook (clean-copy), nunca sessão lida na Stripe', /import \{ isPayingProfile \} from '@\/lib\/reverseTrial'/.test(srcServ) && !/stripe/i.test((srcRota + srcTela + srcServ).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/stripeSessionId|stripe_session_id|SESSAO_STRIPE|EVENTO_RECIBO|\/api\/stripe\/webhook/g, '')))
  const iWm = srcCheckout.indexOf("  if (returnToWatermark) {\n    sessionParams.success_url = `${appUrl}/generate?wm_unlock=1&session_id={CHECKOUT_SESSION_ID}`\n  }\n")
  const iBind = srcCheckout.indexOf("  const copiaLimpa0712 = returnToWatermark && req.nextUrl.searchParams.get('video_id') ? await import('@/lib/copiaLimpa0712Server').then((m) => m.vincularCheckout0712({ userId: user.id, email: user.email, videoId: req.nextUrl.searchParams.get('video_id') })).catch(() => ({ ok: false as const })) : null")
  const iNaoAbre = srcCheckout.indexOf("  if (copiaLimpa0712 && !copiaLimpa0712.ok) return isGet ? redirectError(")
  const iPar = srcCheckout.indexOf('  if (copiaLimpa0712?.ok) { Object.assign(sessionParams.metadata!, copiaLimpa0712.metadata); Object.assign(sessionParams.subscription_data!.metadata!, copiaLimpa0712.metadata); sessionParams.success_url += `&clean_copy_video=${copiaLimpa0712.videoId}` }')
  const iCria = srcCheckout.indexOf('  const createCheckoutSessionFor = (finalCustomerId: string) => {')
  checa('F8 checkout: 3 linhas depois da volta wm e antes de criar a sessão, import só com video_id e sem lançar (falha = não abre); não abre sem o par; o filme entra na success_url (idempotência)', mk.length === 3 && !/^import .*copiaLimpa0712/m.test(srcCheckout) && iWm > 0 && iBind > iWm && iNaoAbre > iBind && iPar > iNaoAbre && iCria > iPar && /success_url: sessionParams.success_url,/.test(srcCheckout.slice(iPar, iCria)))
  const iSettled = srcWebhook.indexOf("console.log('[stripe webhook] checkout payment pending; entitlement deferred:'")
  const iRecibo = srcWebhook.indexOf("        if (session.metadata?.clean_copy_video_id) await import('@/lib/copiaLimpa0712Server').then((m) => m.registrarReciboPago0712(session)).catch(() => false) // KINEO-COPIA-LIMPA-0712")
  const iGuard = srcWebhook.indexOf('checkoutFulfillmentGuard = `checkout_fulfilled:${session.id}`')
  checa('F9 webhook: recibo só depois do pagamento liquidado e antes da entrega do plano; módulo só carrega com o par; a falha do recibo não impede o plano', mw.length === 1 && !/^import .*copiaLimpa0712/m.test(srcWebhook) && iSettled > 0 && iRecibo > iSettled && iGuard > iRecibo)
  return r
}

const ORIGINAIS = Object.fromEntries(Object.entries(ARQ).map(([k, p]) => [k, rd(p)]))
const base = await verificar(ORIGINAIS)
for (const [nome, passou] of base) { if (passou) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FAIL ' + nome) } }

// ── mutantes ─────────────────────────────────────────────────────────────────────────────────────────────────────
const MUTANTES = [
  ['M1 chave volta para internal', 'puro', "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'public'", "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'internal'", 'A1 chave em public (passo 2 de LIGAR-OFERTA-0712: todo filme grátis)'],
  ['M1b chave volta a off', 'puro', "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'public'", "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'off'", 'A1 chave em public (passo 2 de LIGAR-OFERTA-0712: todo filme grátis)'],
  ['M1c chave volta para internal (comportamento: conta de fora para de ligar)', 'puro', "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'public'", "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'internal'", 'D2 chave do arquivo (public): conta de fora liga por padrão (2º render agendado, guarda agendada, checkout vincula)'],
  ['M1d chave volta a off (comportamento: conta de fora para de ligar)', 'puro', "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'public'", "COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'off'", 'D2 chave do arquivo (public): conta de fora liga por padrão (2º render agendado, guarda agendada, checkout vincula)'],
  ['M2 off passa a ligar para conta da casa', 'puro', "if (modo === 'internal') return contaInterna === true", "if (modo !== 'public') return contaInterna === true", 'A2 off não liga para conta da casa nem de fora'],
  ['M3 compose ignora a chave', 'serv', "  if (!chaveValePara(a.email, modo)) return 'desligada'\n  if (!a.watermark)", '  if (!a.watermark)', 'D1 explicitamente internal para conta de fora ou off para todos: volta na hora sem Creatomate, banco nem waitUntil'],
  ['M4 compose manda render limpo também de filme sem marca', 'serv', "  if (!a.watermark) return 'sem_marca'\n", '', 'D5 filme sem marca, ou conta de fora no modo internal = nenhum render a mais'],
  ['M5 vínculo sem conferir a assinatura', 'puro', "  if (!conferirAssinatura0712(secret, ['render', userId, renderMarcado, m.render_limpo], m.assinatura)) return null\n", '', 'C4 linha forjada (sem assinatura ou trocada) não vale'],
  ['M7 vínculo confia no dono da linha, sem filtrar pela conta', 'serv', [["    .eq('user_id', userId)\n    .eq('session_id', renderMarcado)", "    .eq('session_id', renderMarcado)"], ['lerVinculo0712(segredo(), userId, renderMarcado,', 'lerVinculo0712(segredo(), (row as { user_id?: string }).user_id ?? userId, renderMarcado,']], null, 'E3 filme de outra conta = 404 sem_copia, nada guardado'],
  ['M8 POST entrega sem a conta paga', 'puro', "  if (!f.pago) return 'pagar'\n", '', 'C9 ordem das travas do POST'],
  ['M9 bucket público', 'serv', '{ public: false, fileSizeLimit', '{ public: true, fileSizeLimit', 'F5 bucket da cópia limpa nunca público nem URL pública'],
  ['M10 tira também a legenda com o mesmo texto', 'puro', "el.type === 'text' && Number(el.track) === TRILHA_DA_MARCA_0712 && el.text === TEXTO_DA_MARCA_0712", "el.type === 'text' && el.text === TEXTO_DA_MARCA_0712", 'B2 legenda com o mesmo texto em outra trilha fica'],
  ['M12 gancho do compose antes do 503 de recuperação', 'compose', null, null, 'F2 compose: chamada depois do 503 de recuperação sem esperar o medidor'],
  ['M13 URL assinada de 1 hora', 'serv', 'createSignedUrl(caminho, URL_ASSINADA_SEGUNDOS_0712,', 'createSignedUrl(caminho, 3600,', 'E6 conta paga pelo webhook = bucket privado e URL assinada de 300 s'],
  ['P1a vídeo resolvido sem conferir o dono', 'serv', ".eq('id', videoId).eq('user_id', userId).maybeSingle()", ".eq('id', videoId).maybeSingle()", 'G3 ponto 1: vídeo de outra conta = unavailable com eco do vídeo'],
  ['P1b resposta sem eco do vídeo', 'serv', 'const fechado: EstadoDoFilme0712 = { video_id: a.videoId,', "const fechado: EstadoDoFilme0712 = { video_id: '',", 'G3 ponto 1: vídeo de outra conta = unavailable com eco do vídeo'],
  ['P2a erro de leitura vira "não existe"', 'serv', "  if (error || !Array.isArray(data)) throw new ErroDeLeitura0712('vinculo')", '  if (error || !Array.isArray(data)) return null', 'G6b ponto 2: cada leitura que falha LANÇA erro de leitura (vínculo, bucket, vídeo, perfil, recibo, pedido)'],
  ['P2b reexport sem exigir mídia durável', 'serv', '    if (midias.length === 0 || !midias.every((u) => midiaDuravel0712(u, origens))) return null\n', '', 'G8 ponto 2: filme antigo com clipe na fal = unavailable (falha fechada)'],
  ["P2c montagem viva ignorada", 'puro', "f.guardada || f.renderLimpo === 'vivo'", 'f.guardada', 'G5 chave off mantém a montagem viva'],
  ['P3 402 sem conferir que o pedido foi gravado', 'rota', "    if (!gravado) return NextResponse.json({ erro: 'pedido_nao_gravado' }, { status: 500, headers: semCache })\n", '', 'E9 ponto 3: pedido NÃO gravado = 500, nunca 402'],
  ['P4a volta destrava pelo último recibo, não pela sessão', 'serv', [["    .eq('metadata->>stripe_session_id', stripeSessionId)\n", ''], ['const r = lerRecibo0712(segredo(), userId, stripeSessionId, (row as { metadata?: unknown }).metadata)', 'const m = (row as { metadata?: { stripe_session_id?: string } }).metadata; const r = lerRecibo0712(segredo(), userId, m?.stripe_session_id ?? stripeSessionId, m)']], null, 'H3 ponto 4: DUAS ABAS, retorno INVERTIDO: cada sessão destrava só o filme do próprio recibo'],
  ['P4b webhook aceita par sem assinatura', 'puro', "  return conferirAssinatura0712(secret, ['checkout', userId, videoId, renderId], m.clean_copy_sig) ? { userId, videoId, renderId } : null", '  return { userId, videoId, renderId }', 'H2 ponto 4: webhook grava recibo só com o par assinado'],
  ['P4c filme fora da success_url (duas abas, mesma chave de idempotência)', 'checkout', '; sessionParams.success_url += `&clean_copy_video=${copiaLimpa0712.videoId}`', '', 'F8 checkout: 3 linhas depois da volta wm e antes de criar a sessão, import só com video_id e sem lançar (falha = não abre); não abre sem o par; o filme entra na success_url (idempotência)'],
  ['P4d reexportação sem trava (id aleatório)', 'puro', "const h = assinar0712(secret, ['trava', userId, renderId])", "const h = assinar0712(secret, ['trava', userId, renderId, String(Math.random())])", 'H5 ponto 4: reexportação paga uma vez só, mesmo com duas voltas juntas'],
  ['P4e recibo gravado antes do pagamento liquidado', 'webhook', null, null, 'F9 webhook: recibo só depois do pagamento liquidado e antes da entrega do plano; módulo só carrega com o par; a falha do recibo não impede o plano'],
  ['P4f erro na cópia interrompe o pagamento', 'webhook', '.then((m) => m.registrarReciboPago0712(session)).catch(() => false)', '.then((m) => m.registrarReciboPago0712(session))', 'F9 webhook: recibo só depois do pagamento liquidado e antes da entrega do plano; módulo só carrega com o par; a falha do recibo não impede o plano'],
  ['P5d checkout com import que lança (500 em vez de não abrir)', 'checkout', ".catch(() => ({ ok: false as const })) : null", ' : null', 'F8 checkout: 3 linhas depois da volta wm e antes de criar a sessão, import só com video_id e sem lançar (falha = não abre); não abre sem o par; o filme entra na success_url (idempotência)'],
  ['P5a checkout_ready para filme indisponível', 'puro', "  return ativa && estado !== 'unavailable'", '  return ativa', 'G10 ponto 5: checkout_ready só com a chave e filme entregável'],
  ['P5b checkout abre mesmo sem o par', 'checkout', "  if (copiaLimpa0712 && !copiaLimpa0712.ok) return isGet ? redirectError('This film is not available without the watermark.') : jsonError('This film is not available without the watermark.', 409)", '  if (false) return null', 'F8 checkout: 3 linhas depois da volta wm e antes de criar a sessão, import só com video_id e sem lançar (falha = não abre); não abre sem o par; o filme entra na success_url (idempotência)'],
  ['P5c checkout não revalida o filme na hora da compra', 'serv', '    if (!estado.checkout_ready || !admin) return { ok: false }\n', '', 'H1 ponto 5: checkout revalida dono/filme: outra conta, indisponível e leitura que falha = não abre'],
]
for (const [nome, chave, de, para, alvo] of MUTANTES) {
  const f = { ...ORIGINAIS }
  if (chave === 'compose' && de === null) {
    const linha = f.compose.split('\n').find((l) => l.includes('await pedirCopiaLimpaNoCompose('))
    f.compose = f.compose.replace(linha + '\n', '').replace('    await guardarFonteDoFilme(', linha + '\n    await guardarFonteDoFilme(')
  } else if (chave === 'webhook' && de === null) {
    const linha = f.webhook.split('\n').find((l) => l.includes('registrarReciboPago0712(session)'))
    f.webhook = f.webhook.replace(linha + '\n', '').replace('        const checkoutSettled = checkoutPaymentIsSettled(', linha + '\n        const checkoutSettled = checkoutPaymentIsSettled(')
  } else {
    for (const [d, p] of Array.isArray(de) ? de : [[de, para]]) f[chave] = f[chave].split(d).join(p)
  }
  if (f[chave] === ORIGINAIS[chave]) { falhas.push(nome + ' (não aplicou)'); console.log('  FAIL ' + nome + ' — o mutante não mudou o texto'); continue }
  let vermelho = false
  try {
    const res = await verificar(f)
    vermelho = res.some(([n, passou]) => n === alvo && !passou)
  } catch {
    vermelho = true
  }
  if (vermelho) { ok++; console.log('  ok  ' + nome + ' → vermelho em "' + alvo + '"') } else { falhas.push(nome); console.log('  FAIL ' + nome + ' — sobreviveu') }
}

console.log(`\n${ok} ok, ${falhas.length} falha(s)`)
if (falhas.length) { console.log('falhas: ' + falhas.join(' | ')); process.exit(1) }
