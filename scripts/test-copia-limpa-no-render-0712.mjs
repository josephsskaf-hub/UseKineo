// KINEO-COPIA-LIMPA-0712 — guardião da cópia limpa do filme grátis guardada no render (missão
// docs/semana-3/MISSAO-COPIA-LIMPA-NO-RENDER-0712.md). EXECUTA o código real (transpilado em memória, imports trocados
// por falsos; sem rede, sem banco, sem Creatomate, sem custo) e prova:
//   A  chave: entregue em 'off'; 'off' não liga para ninguém, 'internal' só conta da casa, 'public' todas.
//   B  RenderScript: só a plaqueta 'usekineo.com/free' da trilha 9 sai (também dentro de composição); legenda com o
//      mesmo texto em outra trilha fica; o original não muda; sem marca = null. O texto e a trilha batem com lib/compose.ts.
//   C  vínculo assinado: linha forjada (outra conta, outro filme, sem assinatura, assinatura trocada) não vale; caminho
//      privado depende do segredo, fica na pasta do dono e recusa id que não é UUID.
//   D  compose e status, executados: chave 'off' (e a chave como está no arquivo) = volta na hora, ZERO chamadas ao
//      Creatomate, ao banco e ao waitUntil; ligada = 2º render só do filme marcado, sem a plaqueta, depois da resposta,
//      com evento assinado; filme sem marca = nada.
//   E  rota /api/compose/copia-limpa, executada: sem login 401; desligada 404 sem abrir o banco; filme de outra conta
//      404; conta não paga 402 + pedido gravado (a volta do Stripe em outro navegador acha o filme); paga = cópia ao
//      bucket PRIVADO (createBucket public:false) e URL assinada de 300 s; GET sem render_id devolve o último pedido.
//   F  fiação e travas de dinheiro: 1 import + 1 chamada no compose (depois de todas as escritas de recuperação, antes
//      do medidor de cota) e no status; nada de débito, preço, Stripe ou plano nos arquivos novos; bucket nunca público.
//   M  mutantes: cada um é aplicado (provado por diferença de texto) e deixa a verificação-alvo VERMELHA.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rd = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8').replace(/\r\n/g, '\n')
const P_PURO = 'lib/copiaLimpa0712.ts'
const P_SERV = 'lib/copiaLimpa0712Server.ts'
const P_ROTA = 'app/api/compose/copia-limpa/route.ts'
const P_COMPOSE = 'app/api/compose/route.ts'
const P_STATUS = 'app/api/compose/status/[renderId]/route.ts'
const P_LIB_COMPOSE = 'lib/compose.ts'

let ok = 0
const falhas = []
const SEGREDO = 'segredo-de-teste'
const DONO = '11111111-2222-3333-4444-555555555555'
const OUTRO = '99999999-8888-7777-6666-555555555555'
const MARCADO = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const LIMPO = 'bbbbbbbb-cccc-4ddd-8eee-ffffffffffff'

function carregar(codigo, imports, extras = {}) {
  const js = ts.transpileModule(codigo, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  const ctx = vm.createContext({ exports, module: { exports }, console: { log() {}, warn() {}, error() {} }, Buffer, URL, URLSearchParams, Date, Error, Promise, Math, JSON, Symbol, Map, Set, Number, String, Array, Object, setTimeout, clearTimeout,
    process: { env: { SUPABASE_SERVICE_ROLE_KEY: SEGREDO, NEXT_PUBLIC_SUPABASE_URL: 'https://falso.supabase.co' } }, ...extras,
    require: (n) => { if (n === 'node:crypto') return crypto; if (!(n in imports)) throw new Error('import inesperado: ' + n); return imports[n] } })
  vm.runInContext(js, ctx, { timeout: 10_000 })
  return exports
}

// ── banco falso: events/profiles + storage, com filtros de verdade ─────────────────────────────────────────────────
function bancoFalso({ profiles = {} } = {}) {
  const log = { chamadas: 0, eventos: [], buckets: [], uploads: [], assinadas: [], selects: [] }
  const tabelas = { events: [], profiles: Object.entries(profiles).map(([id, p]) => ({ id, ...p })) }
  const consulta = (tabela) => {
    const filtros = []
    let lim = Infinity
    let desc = false
    const q = {
      select() { return q },
      eq(c, v) { filtros.push([c, v]); return q },
      order(_c, o) { desc = o?.ascending === false; return q },
      limit(n) { lim = n; return q },
      _rodar() {
        log.chamadas++
        log.selects.push({ tabela, filtros: filtros.map((f) => f[0]).sort().join(',') })
        let rows = tabelas[tabela].filter((r) => filtros.every(([c, v]) => r[c] === v))
        rows = rows.slice().sort((a, b) => (desc ? b._t - a._t : a._t - b._t)).slice(0, lim)
        return { data: rows, error: null }
      },
      maybeSingle() { const r = q._rodar(); return Promise.resolve({ data: r.data[0] ?? null, error: null }) },
      then(res, rej) { return Promise.resolve(q._rodar()).then(res, rej) },
    }
    return q
  }
  const objetos = new Set()
  let t = 0
  const admin = {
    from: (tabela) => consulta(tabela),
    storage: {
      createBucket: async (nome, op) => { log.chamadas++; log.buckets.push({ nome, publico: op?.public }); return { error: null } },
      from: (bucket) => ({
        list: async (pasta, op) => { log.chamadas++; const nome = op?.search; return { data: objetos.has(`${bucket}/${pasta}/${nome}`) ? [{ name: nome }] : [], error: null } },
        upload: async (caminho, buf) => { log.chamadas++; log.uploads.push({ bucket, caminho, bytes: buf.length }); objetos.add(`${bucket}/${caminho}`); return { error: null } },
        createSignedUrl: async (caminho, s, op) => { log.chamadas++; log.assinadas.push({ bucket, caminho, s, op }); return { data: { signedUrl: `https://falso/assinada/${caminho}?exp=${s}` }, error: null } },
      }),
    },
  }
  const inserirEvento = (e) => { tabelas.events.push({ name: e.name, user_id: e.userId ?? null, session_id: e.sessionId ?? null, metadata: e.metadata ?? null, _t: ++t }); log.eventos.push(e) }
  return { admin, log, tabelas, inserirEvento }
}

function montarServidor(srcPuro, srcServ, { banco, waitUntil = true, creatomate = {} } = {}) {
  const puro = carregar(srcPuro, {})
  const cre = { submetidos: [], polls: 0, ...creatomate }
  const adiados = []
  const fetchFalso = async () => ({ ok: true, arrayBuffer: async () => new Uint8Array(1234).buffer })
  const serv = carregar(srcServ, {
    '@supabase/supabase-js': { createClient: () => { banco.log.chamadas++; return banco.admin } },
    '@/lib/compose': {
      submitCreatomateRender: async (source) => { cre.submetidos.push(source); return LIMPO },
      pollCreatomateRender: async () => { cre.polls++; return { status: 'succeeded', url: 'https://cdn.creatomate.com/limpo.mp4' } },
    },
    '@/lib/posResposta': { depoisDaResposta: (_r, tarefa) => { if (!waitUntil) return false; adiados.push(tarefa()); return true } },
    '@/lib/serverEvents': { writeServerEvent: async (e) => { banco.inserirEvento(e); return true } },
    '@/lib/internalAccounts': { isInternalEmail: (e) => /@usekineo\.com$/i.test(String(e ?? '')) },
    '@/lib/reverseTrial': { isPayingProfile: (r) => !!r && (r.has_paid === true || (typeof r.plan === 'string' && r.plan.trim().toLowerCase() !== '' && r.plan.trim().toLowerCase() !== 'free')) },
    '@/lib/copiaLimpa0712': puro,
  }, { fetch: fetchFalso })
  return { puro, serv, cre, adiados }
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

// ── verificações (cada uma devolve [nome, passou]) ─────────────────────────────────────────────────────────────────
async function verificar(fontes) {
  const r = []
  const checa = (nome, cond) => r.push([nome, !!cond])
  const { puro: srcPuro, serv: srcServ, rota: srcRota, compose: srcCompose, status: srcStatus, libCompose } = fontes
  const puro = carregar(srcPuro, {})

  // A — chave
  checa('A1 chave entregue em off', /export const COPIA_LIMPA_NO_RENDER_0712: ModoCopiaLimpa0712 = 'off'/.test(srcPuro) && puro.COPIA_LIMPA_NO_RENDER_0712 === 'off')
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

  // C — vínculo e caminho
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

  // D — compose e status executados
  {
    const banco = bancoFalso()
    const { serv, cre, adiados } = montarServidor(srcPuro, srcServ, { banco })
    const a = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'dono@usekineo.com', renderMarcado: MARCADO, watermark: true, source: FONTE() })
    const b = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: FONTE(), modo: 'off' })
    const g = serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'dono@usekineo.com', renderMarcado: MARCADO })
    checa('D1 chave do arquivo e off: compose volta na hora sem Creatomate, banco nem waitUntil', a === 'desligada' && b === 'desligada' && cre.submetidos.length === 0 && adiados.length === 0 && banco.log.chamadas === 0)
    checa('D2 chave do arquivo: gancho do status não agenda nada', g === false && adiados.length === 0 && banco.log.chamadas === 0)
  }
  {
    const banco = bancoFalso()
    const { serv, cre, adiados } = montarServidor(srcPuro, srcServ, { banco })
    const fonte = FONTE()
    const a = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: fonte, modo: 'public' })
    await Promise.all(adiados)
    const ev = banco.log.eventos.find((e) => e.name === 'copia_limpa_0712_render')
    checa('D3 ligada: 2º render depois da resposta, sem a plaqueta', a === 'agendada' && cre.submetidos.length === 1 && !/"track":9/.test(JSON.stringify(cre.submetidos[0])) && /cena1\.mp4/.test(JSON.stringify(cre.submetidos[0])))
    checa('D4 ligada: evento assinado liga o marcado ao limpo', ev && ev.sessionId === MARCADO && ev.userId === DONO && puro.lerVinculo0712(SEGREDO, DONO, MARCADO, ev.metadata)?.renderLimpo === LIMPO)
    const semMarca = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: false, source: fonte, modo: 'public' })
    const interna = await serv.pedirCopiaLimpaNoCompose({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, watermark: true, source: fonte, modo: 'internal' })
    checa('D5 filme sem marca, ou conta de fora no modo internal = nenhum render a mais', semMarca === 'sem_marca' && interna === 'desligada' && cre.submetidos.length === 1)
    const g = serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, modo: 'public' })
    await Promise.all(adiados)
    const up = banco.log.uploads[0]
    checa('D6 status ligado: guarda no bucket PRIVADO depois da resposta', g === true && up?.bucket === 'copias-limpas' && up.caminho === puro.caminhoPrivado0712(SEGREDO, DONO, MARCADO) && banco.log.buckets.every((b) => b.publico === false) && banco.log.buckets.length === 1)
    const antesUp = banco.log.uploads.length
    serv.agendarGuardaDaCopiaLimpa0712({ userId: DONO, email: 'x@gmail.com', renderMarcado: MARCADO, modo: 'public' })
    await Promise.all(adiados)
    checa('D7 guarda idempotente (já guardado = não baixa de novo)', banco.log.uploads.length === antesUp)
  }

  // E — rota executada
  const rota = async ({ modo = null, profiles = {}, eventosAntes = [], logado = DONO, email = 'x@gmail.com' } = {}) => {
    const banco = bancoFalso({ profiles })
    const { puro: p2, serv } = montarServidor(srcPuro, srcServ, { banco })
    for (const e of eventosAntes) banco.inserirEvento(e)
    const puroRota = modo ? { ...p2, COPIA_LIMPA_NO_RENDER_0712: modo } : p2
    const servRota = modo ? { ...serv, chaveValePara: (em) => serv.chaveValePara(em, modo) } : serv
    const r = carregar(srcRota, {
      'next/server': { NextResponse: { json: (body, init) => ({ body, status: init?.status ?? 200, headers: init?.headers }) } },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: logado ? { id: logado, email } : null } }) } }) },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { banco.inserirEvento(e); return true } },
      '@/lib/copiaLimpa0712': puroRota,
      '@/lib/copiaLimpa0712Server': servRota,
    })
    const GET = (q) => r.GET({ nextUrl: { searchParams: new URLSearchParams(q) } })
    const POST = (body) => r.POST({ json: async () => body })
    return { GET, POST, banco }
  }
  const vinc = { name: 'copia_limpa_0712_render', userId: DONO, sessionId: MARCADO, metadata: meta }
  {
    const x = await rota({ logado: null })
    checa('E1 sem login = 401', (await x.GET('render_id=' + MARCADO)).status === 401 && (await x.POST({ render_id: MARCADO })).status === 401)
  }
  {
    const x = await rota({ eventosAntes: [vinc], profiles: { [DONO]: { plan: 'basic', has_paid: true } } })
    const g = await x.GET('render_id=' + MARCADO)
    const p = await x.POST({ render_id: MARCADO })
    checa('E2 chave do arquivo: GET diz desligada, POST 404, sem abrir o banco', g.status === 200 && g.body.ativa === false && g.body.existe === false && p.status === 404 && p.body.erro === 'desligada' && x.banco.log.chamadas === 0)
  }
  {
    const x = await rota({ modo: 'public', eventosAntes: [vinc], profiles: { [OUTRO]: { plan: 'pro', has_paid: true } }, logado: OUTRO })
    const p = await x.POST({ render_id: MARCADO })
    checa('E3 filme de outra conta = 404 sem_copia, nada guardado', p.status === 404 && p.body.erro === 'sem_copia' && x.banco.log.uploads.length === 0)
  }
  {
    const x = await rota({ modo: 'public', eventosAntes: [vinc], profiles: { [DONO]: { plan: 'free', has_paid: false } } })
    const p = await x.POST({ render_id: MARCADO })
    const g = await x.GET('')
    checa('E4 conta não paga = 402, nada baixado nem assinado', p.status === 402 && p.body.pago === false && x.banco.log.uploads.length === 0 && x.banco.log.assinadas.length === 0)
    checa('E5 pedido gravado: a volta (GET sem render_id) acha o filme', g.body.render_id === MARCADO && g.body.pedida === true && g.body.pago === false)
  }
  {
    const x = await rota({ modo: 'public', eventosAntes: [vinc], profiles: { [DONO]: { plan: 'free', has_paid: true } } })
    const p = await x.POST({ render_id: MARCADO })
    const a = x.banco.log.assinadas[0]
    const g = await x.GET('render_id=' + MARCADO)
    checa('E6 conta paga pelo webhook = cópia no bucket privado e URL assinada de 300 s', p.status === 200 && /assinada/.test(p.body.url) && p.body.expira_em_s === 300 && a?.bucket === 'copias-limpas' && a.s === 300 && x.banco.log.buckets.every((b) => b.publico === false))
    checa('E7 GET diz existe/pago depois de guardada', g.body.existe === true && g.body.pago === true && g.body.pedida === true)
  }
  {
    const x = await rota({ modo: 'public', profiles: { [DONO]: { plan: 'pro' } } })
    const p = await x.POST({ render_id: '../../renders/x' })
    checa('E8 id inválido = 404 sem consulta', p.status === 404 && x.banco.log.selects.length === 0)
  }

  // F — fiação e travas
  const linhasMarcadas = (s) => s.split('\n').filter((l) => l.includes('KINEO-COPIA-LIMPA-0712'))
  const mc = linhasMarcadas(srcCompose)
  const ms = linhasMarcadas(srcStatus)
  checa('F1 compose: 1 import + 1 chamada, nada mais', mc.length === 2 && /^import \{ pedirCopiaLimpaNoCompose \} from '@\/lib\/copiaLimpa0712Server'/.test(mc[0]) && /^\s+await pedirCopiaLimpaNoCompose\(\{ userId: authenticatedUserId, email: user\.email, renderMarcado: renderId, watermark: watermarkApplied, source \}\)/.test(mc[1]))
  const iChamada = srcCompose.indexOf('await pedirCopiaLimpaNoCompose(')
  checa('F2 compose: chamada depois do 503 de recuperação e antes do medidor de cota', iChamada > srcCompose.indexOf("{ error: 'Your render was accepted and is being recovered safely.'") && iChamada > srcCompose.indexOf('await guardarFonteDoFilme(') && iChamada < srcCompose.indexOf('await checkCreatomateQuota(composeAdmin)') && srcCompose.indexOf('await checkCreatomateQuota(composeAdmin)') < srcCompose.indexOf('return NextResponse.json({\n      render_id: renderId,'))
  checa('F3 status: 1 import + 1 gancho fora do modo serviço, depois da cópia ao bucket público', ms.length === 2 && /^\s+if \(!isServiceFinish\) agendarGuardaDaCopiaLimpa0712\(\{ userId: user\.id, email: user\.email, renderMarcado: renderId \}\)/.test(ms[1]) && srcStatus.indexOf(ms[1]) > srcStatus.indexOf('if (!adiarEntrega) await copiarParaOBucket()'))
  const novos = srcPuro + srcServ + srcRota
  checa('F4 nada de débito, preço, Stripe ou plano nos arquivos novos', !/debitVideoCredits|video_credits|checkoutPricing|stripe|\.from\([^)]*\)\s*\.(update|insert|upsert|delete)\(|\.rpc\(/i.test(novos.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')))
  checa('F5 bucket da cópia limpa nunca público nem URL pública', /createBucket\(BUCKET_COPIA_LIMPA_0712, \{ public: false/.test(srcServ) && !/getPublicUrl|public: true/.test(srcServ + srcRota))
  checa('F6 usuário só de auth.getUser na rota', /supabase\.auth\.getUser\(\)/.test(srcRota) && !/body\?\.user_id|searchParams\.get\('user/.test(srcRota))
  checa('F7 pago = perfil do webhook (isPayingProfile), nunca sessão de checkout', /import \{ isPayingProfile \} from '@\/lib\/reverseTrial'/.test(srcServ) && /select\('plan, has_paid'\)\.eq\('id', userId\)/.test(srcServ) && !/session_id|checkout/.test(srcRota.replace(/\/\/.*$/gm, '')))
  return r
}

const ORIGINAIS = { puro: rd(P_PURO), serv: rd(P_SERV), rota: rd(P_ROTA), compose: rd(P_COMPOSE), status: rd(P_STATUS), libCompose: rd(P_LIB_COMPOSE) }
const base = await verificar(ORIGINAIS)
for (const [nome, passou] of base) { if (passou) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FAIL ' + nome) } }

// ── mutantes ─────────────────────────────────────────────────────────────────────────────────────────────────────
const MUTANTES = [
  ['M1 chave virada para public', 'puro', "ModoCopiaLimpa0712 = 'off'", "ModoCopiaLimpa0712 = 'public'", 'A1 chave entregue em off'],
  ['M2 off passa a ligar para conta da casa', 'puro', "if (modo === 'internal') return contaInterna === true", "if (modo !== 'public') return contaInterna === true", 'A2 off não liga para conta da casa nem de fora'],
  ['M3 compose ignora a chave', 'serv', "  if (!chaveValePara(a.email, modo)) return 'desligada'\n", '', 'D1 chave do arquivo e off: compose volta na hora sem Creatomate, banco nem waitUntil'],
  ['M4 compose manda render limpo também de filme sem marca', 'serv', "  if (!a.watermark) return 'sem_marca'\n", '', 'D5 filme sem marca, ou conta de fora no modo internal = nenhum render a mais'],
  ['M5 vínculo sem conferir a assinatura (elo)', 'puro', "  if (!conferirAssinatura0712(secret, ['render', userId, renderMarcado, m.render_limpo], m.assinatura)) return null\n", '', 'C4 linha forjada (sem assinatura ou trocada) não vale'],
  ['M6 assinatura do vínculo sem a conta (elo)', 'puro', "assinar0712(a.secret, ['render', a.userId, a.renderMarcado, a.renderLimpo])", "assinar0712(a.secret, ['render', a.renderMarcado, a.renderLimpo])", 'C1 vínculo do dono vale'],
  ['M7 vínculo confia no dono da linha, sem filtrar pela conta (elo)', 'serv', [["    .eq('user_id', userId)\n    .eq('session_id', renderMarcado)", "    .eq('session_id', renderMarcado)"], ['lerVinculo0712(segredo(), userId, renderMarcado,', 'lerVinculo0712(segredo(), (row as { user_id?: string }).user_id ?? userId, renderMarcado,']], null, 'E3 filme de outra conta = 404 sem_copia, nada guardado'],
  ['M8 POST entrega sem a conta paga', 'puro', "  if (!f.pago) return 'pagar'\n", '', 'C9 ordem das travas do POST'],
  ['M9 bucket público', 'serv', '{ public: false, fileSizeLimit', '{ public: true, fileSizeLimit', 'F5 bucket da cópia limpa nunca público nem URL pública'],
  ['M10 tira também a legenda com o mesmo texto', 'puro', "el.type === 'text' && Number(el.track) === TRILHA_DA_MARCA_0712 && el.text === TEXTO_DA_MARCA_0712", "el.type === 'text' && el.text === TEXTO_DA_MARCA_0712", 'B2 legenda com o mesmo texto em outra trilha fica'],
  ['M11 rota sem conferir login', 'rota', "  if (!user) return NextResponse.json({ erro: 'login' }, { status: 401, headers: semCache })\n  const ativa", '  const ativa', 'E1 sem login = 401'],
  ['M12 gancho do compose antes do 503 de recuperação', 'compose', null, null, 'F2 compose: chamada depois do 503 de recuperação e antes do medidor de cota'],
  ['M13 URL assinada de 1 hora', 'serv', 'createSignedUrl(caminho, URL_ASSINADA_SEGUNDOS_0712,', 'createSignedUrl(caminho, 3600,', 'E6 conta paga pelo webhook = cópia no bucket privado e URL assinada de 300 s'],
  ['M14 rota não grava o pedido antes do 402 (volta do Stripe perde o filme)', 'rota', '    await registrarPedido0712(user.id, renderId)\n', '', 'E5 pedido gravado: a volta (GET sem render_id) acha o filme'],
]
for (const [nome, chave, de, para, alvo] of MUTANTES) {
  const f = { ...ORIGINAIS }
  if (chave === 'compose') {
    const linha = f.compose.split('\n').find((l) => l.includes('await pedirCopiaLimpaNoCompose('))
    const semLinha = f.compose.replace(linha + '\n', '')
    const ancora = '    await guardarFonteDoFilme('
    f.compose = semLinha.replace(ancora, linha + '\n' + ancora)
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
