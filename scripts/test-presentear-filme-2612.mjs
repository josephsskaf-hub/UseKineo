// PRESENTEAR-FILME-2612 — o filme refeito pela casa entra na Library da pessoa, uma vez só, sem mexer em crédito: limpo para quem paga, com a marca na conta grátis que já fez um filme.
import assert from 'node:assert/strict'
import nodeCrypto from 'node:crypto'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), MOD = 'lib/admin/presentearFilme2612.ts', ROTA = 'app/api/admin/presentear-filme/route.ts'
const DONO = 'aaaaaaaa-1111-4111-8111-111111111111', PESSOA = 'bbbbbbbb-2222-4222-8222-222222222222', FILME = 'cccccccc-3333-4333-8333-333333333333', RENDER = '44444444-4444-4444-8444-444444444444', NOVO = '55555555-5555-4555-8555-555555555555'
const FILME_BOM = { id: FILME, user_id: DONO, status: 'completed', render_id: RENDER, thumbnail_url: 'https://casa.example/capa.jpg', title: 'Nilo y la luna', topic: 'zorro', script: 'Había una vez un zorro.', duration: 59, quality_mode: 'cinematic_ai', engine_used: 'omni', platform: 'YouTube Shorts', video_url: null, final_video_url: 'https://banco.example/renders/casa/marcado.mp4' }

/** A rota inteira com banco, arquivos e login falsos. */
function mundo({ source, email = 'dono@example.org', confirmada = true, logado = true, filme = FILME_BOM, conta = { has_paid: true, plan: 'starter' }, antes = [], corrida = false, limpa = 'pasta/limpo.mp4', capaAbre = true, jaSubiu = false, temFilme = false, marcadoAbre = true, cofreAbre = true } = {}) {
  const m = { linhas: [], arquivos: [], eventos: [], guardou: 0 }
  const consulta = (t) => { const f = {}; const api = { select: () => api, limit: () => { f.um = true; return api }, eq: (k, v) => { f[k] = v; return api }, contains: (k, v) => { f[k] = v; return api }, 
    maybeSingle: async () => ({ data: t === 'videos' && f.um ? (temFilme && f.user_id === PESSOA && f.status === 'completed' ? { id: NOVO } : null) : t === 'videos' ? ('render_id' in f ? (antes.includes(f.render_id) ? { id: NOVO } : null) : filme && filme.id === f.id && filme.user_id === f.user_id ? filme : null) : t === 'profiles' && conta ? { id: f.id, ...conta } : null, error: null }),
    insert: (l) => { if (!corrida) m.linhas.push([t, l]); return { select: () => ({ single: async () => (corrida ? { data: null, error: { code: '23505', message: 'duplicate key' } } : { data: { id: NOVO }, error: null }) }) } } }; return api }
  const db = { from: consulta, storage: { from: (b) => ({ download: async (c) => { m.arquivos.push(['abre', b, c]); return { data: new Blob([new Uint8Array([1, 2, 3])]), error: null } }, upload: async (n, d, o) => { m.arquivos.push(['poe', b, n, o.contentType, d.length]); return { error: jaSubiu ? { message: 'The resource already exists' } : null } }, copy: async (de, para) => { m.arquivos.push(['copia', b, de, para]); if (!cofreAbre) throw new Error('cofre'); return { error: null } }, getPublicUrl: (n) => ({ data: { publicUrl: `https://banco.example/${b}/${n}` } }) }) } }
  const L = createOfflineLoader({ ...(source ? { source } : {}), globals: { Response, Request, Headers, Blob, AbortSignal, fetch: async (u) => { const abre = String(u).endsWith('marcado.mp4') ? marcadoAbre : capaAbre; m.arquivos.push(['busca', String(u)]); return new Response(abre ? new Uint8Array(String(u).endsWith('marcado.mp4') ? [7, 7, 7, 7] : [9]) : null, { status: abre ? 200 : 404 }) }, console: { log() {}, warn() {}, error() {} } },
    mocks: { 'next/server': { NextResponse: { json: (b, i = {}) => new Response(JSON.stringify(b), { status: i.status ?? 200, headers: i.headers }) } }, 'node:crypto': nodeCrypto, '../_shared/mrr': { isPayingPlan: (x) => ['starter', 'basic', 'pro'].includes(x) },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: logado ? { id: DONO, email, email_confirmed_at: confirmada ? '2026-01-01' : null } : null } }) } }) }, '../_shared/db': { serviceClient: () => db }, '@/lib/internalAccounts': { isConfirmedFounder: (u) => u.email === 'dono@example.org' && u.email_confirmed_at !== null },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { m.eventos.push(e); return true } }, '@/lib/copiaLimpa0712': { BUCKET_COPIA_LIMPA_0712: 'copias-limpas', caminhoPrivado0712: (_s, dono, render) => (dono === DONO && render === RENDER ? limpa : dono === PESSOA && render === PRESENTE ? 'pessoa/cofre.mp4' : null) },
      '@/lib/copiaLimpa0712Server': { existeNoBucket: async (_db, c) => c === limpa, guardarCopiaLimpa0712: async (_db, dono, render) => { m.guardou++; return limpa && dono === DONO && render === RENDER ? { status: 'guardada', caminho: limpa, bytes: 3 } : { status: 'pendente' } } } } })
  const { POST } = L('@/' + ROTA)
  return { m, pede: async (corpo) => { const r = await POST(new Request('https://casa.example/x', { method: 'POST', body: JSON.stringify(corpo) })); return { status: r.status, ...(await r.json()) } } }
}
const { idDoPresente2612 } = createOfflineLoader({ mocks: { 'node:crypto': nodeCrypto } })('@/' + MOD), PRESENTE = idDoPresente2612(FILME, PESSOA)
assert.match(PRESENTE, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/); assert.notEqual(PRESENTE, idDoPresente2612(PESSOA, FILME))
const PEDIDO = { video_id: FILME, para: PESSOA, titulo: '  Nilo y   la luna perdida ' }

async function suite(source) {
  // o ensaio não grava nada
  { const w = mundo({ source }), r = await w.pede(PEDIDO); assert.equal(r.status, 200); assert.equal(r.ensaio, true); assert.equal(r.creditos, 0); assert.deepEqual([w.m.linhas, w.m.arquivos, w.m.eventos, w.m.guardou], [[], [], [], 0], 'ensaio gravou') }
  // sem a cópia guardada, o ensaio só avisa: não vai buscar nada
  { const w = mundo({ source, limpa: null }), r = await w.pede(PEDIDO); assert.equal(r.status, 409); assert.equal(w.m.guardou, 0) }
  // confirmado: arquivo limpo na pasta da pessoa, linha dela, zero crédito, evento com a origem
  { const w = mundo({ source }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 200); assert.equal(r.video_id, NOVO)
    assert.equal(w.m.eventos[0].metadata.marca, false); assert.deepEqual(w.m.arquivos.filter((a) => a[0] !== 'busca').map((a) => a.slice(0, 3)), [['abre', 'copias-limpas', 'pasta/limpo.mp4'], ['poe', 'renders', `${PESSOA}/${PRESENTE}.mp4`], ['poe', 'renders', `${PESSOA}/${PRESENTE}.jpg`]])
    assert.equal(w.m.linhas.length, 1); const [t, l] = w.m.linhas[0]; assert.equal(t, 'videos')
    assert.deepEqual({ ...l }, { user_id: PESSOA, render_id: PRESENTE, status: 'completed', platform: 'YouTube Shorts', title: 'Nilo y la luna perdida', topic: 'zorro', script: 'Había una vez un zorro.', duration: 59, quality_mode: 'cinematic_ai', engine_used: 'omni', credits_used: 0, video_url: `https://banco.example/renders/${PESSOA}/${PRESENTE}.mp4`, thumbnail_url: `https://banco.example/renders/${PESSOA}/${PRESENTE}.jpg` })
    assert.equal(w.m.eventos.length, 1); assert.equal(w.m.eventos[0].userId, PESSOA); assert.equal(w.m.eventos[0].metadata.de, FILME) }
  // conta grátis que já fez um filme: vai o arquivo com a marca, e a limpa fica no cofre dela, no lugar em que o site procura quando ela assina
  const GRATIS = { conta: { has_paid: false, plan: 'free' }, temFilme: true }
  { const e = mundo({ source, ...GRATIS }), r0 = await e.pede(PEDIDO); assert.deepEqual([r0.status, r0.ensaio, r0.marca, e.m.arquivos.length], [200, true, true, 0])
    for (const cofreAbre of [true, false]) { const w = mundo({ source, ...GRATIS, cofreAbre }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 200); const a = w.m.arquivos
      assert.ok(!a.some((x) => x[0] === 'abre'), 'a limpa não sai para a pasta pública'); assert.deepEqual(a.find((x) => x[0] === 'copia'), ['copia', 'copias-limpas', 'pasta/limpo.mp4', 'pessoa/cofre.mp4']); assert.equal(a.find((x) => x[0] === 'poe')[4], 4, 'o arquivo com a marca'); assert.equal(w.m.linhas[0][1].credits_used, 0); assert.equal(w.m.eventos[0].metadata.marca, true) } }
  // sem capa o filme vai do mesmo jeito
  { const w = mundo({ source, capaAbre: false }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 200); assert.equal(w.m.linhas[0][1].thumbnail_url, null) }
  // maiúsculas no endereço não mudam a pessoa nem o presente; a tentativa que parou no meio termina sem duplicar
  { const w = mundo({ source, jaSubiu: true }), r = await w.pede({ ...PEDIDO, video_id: FILME.toUpperCase(), para: PESSOA.toUpperCase(), confirmar: true }); assert.equal(r.status, 200); assert.equal(w.m.linhas[0][1].render_id, PRESENTE); assert.equal(w.m.linhas[0][1].user_id, PESSOA) }
  // duas confirmações ao mesmo tempo: a segunda não vira filme nem evento
  { const w = mundo({ source, corrida: true }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 409); assert.deepEqual(w.m.eventos, []) }
  // o que não pode
  const nao = [[{ logado: false }, PEDIDO, 403], [{ email: 'a@example.org' }, PEDIDO, 403], [{ confirmada: false }, PEDIDO, 403], [{ filme: { ...FILME_BOM, quality_mode: 'fast' } }, PEDIDO, 409], [{ filme: { ...FILME_BOM, user_id: PESSOA } }, PEDIDO, 404], [{ filme: null }, PEDIDO, 404], [{ filme: { ...FILME_BOM, status: 'rendering' } }, PEDIDO, 409], [{ filme: { ...FILME_BOM, render_id: null } }, PEDIDO, 409], [{ conta: null }, PEDIDO, 404], [{ conta: { has_paid: false, plan: 'free' } }, PEDIDO, 409], [{ conta: { has_paid: true, plan: 'free' } }, PEDIDO, 409], [{ ...GRATIS, filme: { ...FILME_BOM, final_video_url: null } }, PEDIDO, 409], [{ ...GRATIS, limpa: null }, PEDIDO, 409], [{ limpa: null }, PEDIDO, 409],
    [{ antes: [PRESENTE] }, PEDIDO, 409], [{}, { ...PEDIDO, para: DONO }, 400], [{}, { ...PEDIDO, para: DONO.toUpperCase() }, 400], [{}, { ...PEDIDO, para: 'x' }, 400], [{}, { ...PEDIDO, video_id: `${FILME}' or 1=1` }, 400], [{}, {}, 400]]
  { const w = mundo({ source, ...GRATIS, marcadoAbre: false }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 500); assert.deepEqual([w.m.linhas, w.m.eventos], [[], []], 'sem o arquivo com a marca, nada é gravado') }
  for (const [i, [o, p, s]] of nao.entries()) { const w = mundo({ source, ...o }), r = await w.pede({ ...p, confirmar: true }); assert.equal(r.status, s, 'recusa ' + (i + 1) + ': ' + JSON.stringify(r)); assert.deepEqual([w.m.linhas, w.m.arquivos, w.m.eventos], [[], [], []], 'recusa ' + (i + 1) + ' gravou') }
}
await suite()
const muda = (rel, de, para) => (r, x) => { const t = lf(x); if (r !== rel) return t; assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return t.replace(de, () => para) }
const M = [muda(ROTA, '!user || !isConfirmedFounder(user)', '!user'), muda(MOD, "f.quality_mode !== 'cinematic_ai'", 'false'), muda(ROTA, ".eq('id', id).eq('user_id', dono)", ".eq('id', id)"), muda(MOD, "const f = await x.filme(de, dono)\n  if (!f || f.user_id !== dono)", "const f = await x.filme(de, para)\n  if (!f)"), muda(MOD, 'confirmado = p.confirmar === true', 'confirmado = p.confirmar !== false'), muda(MOD, "  if (await x.entregue(presente)) return erro(409, 'ja_entregue')\n", ''),
  muda(MOD, "if (!limpa) return erro(409, 'sem_copia_limpa')\n", ''), muda(MOD, 'credits_used: 0 }', 'credits_used: 35 }'), muda(MOD, "f.status !== 'completed' || ", ''), muda(MOD, 'if (para === dono.toLowerCase())', 'if (p.para === dono)'), muda(MOD, "  if (conta === 'gratis_sem_filme') return erro(409, 'gratis_sem_nenhum_filme')\n", ''), muda(MOD, "conta === 'gratis' ? f.final_video_url || f.video_url || null : null", 'null'), muda(MOD, "  if (conta === 'gratis' && !marcado) return erro(409, 'sem_copia_com_marca')\n", ''), muda(MOD, "  if (conta === 'nao_existe') return erro(404, 'conta_nao_existe')\n", ''), muda(ROTA, 'if (!marcado) {', 'if (true) {'), muda(ROTA, ".eq('status', 'completed').limit(1)", '.limit(1)'), muda(ROTA, "if (!r.ok) throw new Error('filme_com_marca_nao_abriu')", ''), muda(ROTA, '.then(() => null, () => null)', ''), muda(MOD, 'render_id: presente, ', ''), muda(MOD, "  if (!id) return erro(409, 'ja_entregue')\n", ''),
  muda(ROTA, "if (error?.code === '23505') return null; ", ''), muda(ROTA, 'if (soOlhar)', 'if (false)'), muda(ROTA, " && !/already exists|duplicate/i.test(up.error.message)", ''), muda(ROTA, '`${para}/${novo}.mp4`', '`${user.id}/${novo}.mp4`')]
const vivos = []
for (const [i, m] of M.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: presentear filme (${M.length} contraprovas reprovadas)`)
