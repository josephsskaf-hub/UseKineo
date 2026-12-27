// PRESENTEAR-FILME-2612 — o filme refeito pela casa entra na Library da pessoa, limpo, uma vez só, sem mexer em crédito.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => t.replace(/\r\n/g, '\n'), MOD = 'lib/admin/presentearFilme2612.ts', ROTA = 'app/api/admin/presentear-filme/route.ts'
const DONO = '11111111-1111-4111-8111-111111111111', PESSOA = '22222222-2222-4222-8222-222222222222', FILME = '33333333-3333-4333-8333-333333333333', RENDER = '44444444-4444-4444-8444-444444444444', NOVO = '55555555-5555-4555-8555-555555555555'
const FILME_BOM = { id: FILME, user_id: DONO, status: 'completed', render_id: RENDER, thumbnail_url: 'https://casa.example/capa.jpg', title: 'Nilo y la luna', topic: 'zorro', script: 'Había una vez un zorro.', duration: 59, quality_mode: 'cinematic_ai', engine_used: 'omni', platform: 'YouTube Shorts' }

/** A rota inteira com banco, arquivos e login falsos. */
function mundo({ source, email = 'josephsskaf@gmail.com', logado = true, filme = FILME_BOM, conta = true, antes = [], limpa = 'pasta/limpo.mp4', capaAbre = true } = {}) {
  const m = { linhas: [], arquivos: [], eventos: [], leituras: [] }
  const consulta = (t) => { const f = {}; const api = { select: () => api, eq: (k, v) => { f[k] = v; return api }, contains: (k, v) => { f[k] = v; return api }, limit: () => { m.leituras.push([t, f]); return Promise.resolve({ data: t === 'events' ? antes.filter((e) => e.user_id === f.user_id && e.de === f.metadata?.de && e.name === f.name) : [], error: null }) },
    maybeSingle: async () => ({ data: t === 'videos' ? (filme && filme.id === f.id ? filme : null) : t === 'profiles' ? (conta ? { id: f.id } : null) : null, error: null }), insert: (l) => { m.linhas.push([t, l]); return { select: () => ({ single: async () => ({ data: { id: NOVO }, error: null }) }) } } }; return api }
  const db = { from: consulta, storage: { from: (b) => ({ download: async (c) => { m.arquivos.push(['abre', b, c]); return { data: new Blob([new Uint8Array([1, 2, 3])]), error: null } }, upload: async (n, d, o) => { m.arquivos.push(['poe', b, n, o.contentType, d.length]); return { error: null } }, getPublicUrl: (n) => ({ data: { publicUrl: `https://banco.example/${b}/${n}` } }) }) } }
  const L = createOfflineLoader({ ...(source ? { source } : {}), globals: { Response, Request, Headers, Blob, AbortSignal, fetch: async () => new Response(capaAbre ? new Uint8Array([9]) : null, { status: capaAbre ? 200 : 404 }), console: { log() {}, warn() {}, error() {} } },
    mocks: { 'next/server': { NextResponse: { json: (b, i = {}) => new Response(JSON.stringify(b), { status: i.status ?? 200, headers: i.headers }) } }, 'node:crypto': { randomUUID: () => NOVO },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: logado ? { id: DONO, email } : null } }) } }) }, '../_shared/db': { isAdminEmail: (e) => e === 'josephsskaf@gmail.com', serviceClient: () => db },
      '@/lib/serverEvents': { writeServerEvent: async (e) => { m.eventos.push(e); return true } }, '@/lib/copiaLimpa0712': { BUCKET_COPIA_LIMPA_0712: 'copias-limpas' }, '@/lib/copiaLimpa0712Server': { guardarCopiaLimpa0712: async (_db, dono, render) => (limpa && dono === DONO && render === RENDER ? { status: 'guardada', caminho: limpa, bytes: 3 } : { status: 'pendente' }) } } })
  const { POST } = L('@/' + ROTA)
  return { m, pede: async (corpo) => { const r = await POST(new Request('https://casa.example/x', { method: 'POST', body: JSON.stringify(corpo) })); return { status: r.status, ...(await r.json()) } } }
}
const PEDIDO = { video_id: FILME, para: PESSOA, titulo: '  Nilo y   la luna perdida ' }

async function suite(source) {
  // o ensaio não grava nada
  { const w = mundo({ source }), r = await w.pede(PEDIDO); assert.equal(r.status, 200); assert.equal(r.ensaio, true); assert.equal(r.creditos, 0); assert.deepEqual([w.m.linhas, w.m.arquivos, w.m.eventos], [[], [], []], 'ensaio gravou') }
  // confirmado: arquivo limpo na pasta da pessoa, linha dela, zero crédito, evento com a origem
  { const w = mundo({ source }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 200); assert.equal(r.video_id, NOVO)
    assert.deepEqual(w.m.arquivos.map((a) => a.slice(0, 3)), [['abre', 'copias-limpas', 'pasta/limpo.mp4'], ['poe', 'renders', `${PESSOA}/${NOVO}.mp4`], ['poe', 'renders', `${PESSOA}/${NOVO}.jpg`]])
    assert.equal(w.m.linhas.length, 1); const [t, l] = w.m.linhas[0]; assert.equal(t, 'videos')
    assert.deepEqual({ ...l }, { user_id: PESSOA, status: 'completed', platform: 'YouTube Shorts', title: 'Nilo y la luna perdida', topic: 'zorro', script: 'Había una vez un zorro.', duration: 59, quality_mode: 'cinematic_ai', engine_used: 'omni', credits_used: 0, video_url: `https://banco.example/renders/${PESSOA}/${NOVO}.mp4`, thumbnail_url: `https://banco.example/renders/${PESSOA}/${NOVO}.jpg` })
    assert.equal(w.m.eventos.length, 1); assert.equal(w.m.eventos[0].userId, PESSOA); assert.equal(w.m.eventos[0].metadata.de, FILME) }
  // sem capa o filme vai do mesmo jeito
  { const w = mundo({ source, capaAbre: false }), r = await w.pede({ ...PEDIDO, confirmar: true }); assert.equal(r.status, 200); assert.equal(w.m.linhas[0][1].thumbnail_url, null) }
  // o que não pode
  const nao = [[{ logado: false }, PEDIDO, 403], [{ email: 'a@example.org' }, PEDIDO, 403], [{ filme: { ...FILME_BOM, user_id: PESSOA } }, PEDIDO, 404], [{ filme: null }, PEDIDO, 404], [{ filme: { ...FILME_BOM, status: 'rendering' } }, PEDIDO, 409], [{ filme: { ...FILME_BOM, render_id: null } }, PEDIDO, 409], [{ conta: false }, PEDIDO, 404], [{ limpa: null }, PEDIDO, 409],
    [{ antes: [{ name: 'film_gifted_2612', user_id: PESSOA, de: FILME }] }, PEDIDO, 409], [{}, { ...PEDIDO, para: DONO }, 400], [{}, { ...PEDIDO, para: 'x' }, 400], [{}, { ...PEDIDO, video_id: `${FILME}' or 1=1` }, 400], [{}, {}, 400]]
  for (const [i, [o, p, s]] of nao.entries()) { const w = mundo({ source, ...o }), r = await w.pede({ ...p, confirmar: true }); assert.equal(r.status, s, 'recusa ' + (i + 1) + ': ' + JSON.stringify(r)); assert.deepEqual([w.m.linhas, w.m.arquivos, w.m.eventos], [[], [], []], 'recusa ' + (i + 1) + ' gravou') }
  // já presenteado a OUTRA pessoa não impede esta
  { const w = mundo({ source, antes: [{ name: 'film_gifted_2612', user_id: DONO, de: FILME }] }); assert.equal((await w.pede({ ...PEDIDO, confirmar: true })).status, 200) }
}
await suite()
const muda = (rel, de, para) => (r, x) => { const t = lf(x); if (r !== rel) return t; assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return t.replace(de, () => para) }
const M = [muda(ROTA, '!user || !isAdminEmail(user.email)', '!user'), muda(MOD, 'if (!f || f.user_id !== dono)', 'if (!f)'), muda(MOD, 'p.confirmar !== true', 'p.confirmar === false'), muda(MOD, "if (await x.entregue(f.id, p.para)) return erro(409, 'ja_entregue')\n", ''), muda(MOD, "if (!limpa) return erro(409, 'sem_copia_limpa')\n", ''), muda(MOD, 'credits_used: 0 }', 'credits_used: 35 }'), muda(MOD, "f.status !== 'completed' || ", ''), muda(MOD, "if (p.para === dono) return erro(400, 'a_propria_conta')\n", ''), muda(ROTA, ".eq('user_id', para)", ''), muda(ROTA, '`${para}/${novo}.mp4`', '`${user.id}/${novo}.mp4`')]
const vivos = []
for (const [i, m] of M.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: presentear filme (13 recusas, ${M.length} contraprovas reprovadas)`)
