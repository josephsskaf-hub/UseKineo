// KINEO-NOVA-TENTATIVA-GRATIS-1412 [dono 14/12 17:47: "Sim, opção A"] — guardião da nova tentativa do filme grátis depois de falha nossa.
// Tudo offline: banco falso em memória (com a função reserve_kling4_trial espelhada da migration), nenhuma rede, nenhuma chave.
//   A. regras puras: tabela de vereditos, ordem dos motivos, prova depois da reserva, formato fechado do evento;
//   B. admissão no servidor: o caso de 14/12 (1 reserva estornada → passa), em voo, acima do teto, aparelho, leitura que falha, robô, casa, paga;
//   C. reserva: no razão do grátis com p_cap_24h=false, teto de US$ 60 por dia intacto, devolução, e 2 cliques simultâneos nunca rendem 2 filmes
//      (prova depois da reserva: teto da janela + nenhum outro débito em voo) [revisão independente 14/12, achado 1];
//   D. a história inteira: falha, 2 novas tentativas, a 4ª fica no 422; filme entregue não ganha nova tentativa;
//   E. a rota antes do débito (fatia real): quem passa, quem fica no 422, o que nunca chama a regra nova;
//   F. a ligação no despacho e o orquestrador real: recusa da reserva = nenhum envio; G. a migration; M. mutantes.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(path.join(ROOT, 'node_modules', 'typescript'))
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

const SRC = {
  lib: read('lib/kling4GratisNovaTentativa1412.ts'),
  server: read('lib/kling4GratisNovaTentativa1412Server.ts'),
  route: read('app/api/generate-video-cinematic/route.ts'),
  events: read('app/api/events/route.ts'),
}
const FIXO = { teto: read('lib/kling4GratisTeto.ts'), budget: read('lib/kling4TrialBudget.ts') }
const MIGRATIONS = fs.readdirSync(path.join(ROOT, 'supabase/migrations')).sort().map((f) => [f, read('supabase/migrations/' + f)]).filter(([, s]) => /function public\.reserve_kling4_trial\(/.test(s))

function modulo(code, req = {}) {
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const m = { exports: {} }
  vm.runInNewContext(js, { module: m, exports: m.exports, require: (id) => { if (id in req) return req[id]; throw new Error('import inesperado ' + id) }, console })
  return m.exports
}

const HOUSE = 'casa@kineo.test'
const U = '00000000-0000-4000-8000-0000000000a1'
const V = '00000000-0000-4000-8000-0000000000b2'
const NOW = Date.UTC(2026, 11, 14, 20)
const iso = (msAgo) => new Date(NOW - msAgo).toISOString()
const DIA = '2026-12-14'
const ref = (job) => 'cinematic-claim-' + job

// Banco falso. films: { user_id, job_id, reserved_milliusd, reserved_at, released_at, engine_used, cost_milliusd, request_day }
// debits: { user_id, render_id, refunded_at } · fps: { user_id, fingerprint_hash } · day: milésimos reservados no dia · fail: { tabela: true }
function fakeDb(state, log = { reads: [], rpc: [] }) {
  const tabela = (t) => t === 'kling4_trial_films' ? state.films : t === 'credit_debits' ? state.debits : t === 'trial_signup_fingerprints' ? state.fps : []
  const db = {
    log,
    from(table) {
      log.reads.push(table)
      if (state.throwFrom) throw new Error('boom')
      const f = []
      let head = false
      const b = {
        select(_c, o) { head = !!o?.head; return b },
        eq(k, v) { f.push((r) => r[k] === v); return b },
        neq(k, v) { f.push((r) => r[k] !== v); return b },
        gt(k, v) { f.push((r) => r[k] > v); return b },
        like(k, pat) { if (!/^[^%]+%$/.test(pat)) throw new Error('like inesperado'); f.push((r) => typeof r[k] === 'string' && r[k].startsWith(pat.slice(0, -1))); return b },
        is(k, v) { if (v !== null) throw new Error('is inesperado'); f.push((r) => r[k] === null || r[k] === undefined); return b },
        gte(k, v) { f.push((r) => r[k] >= v); return b },
        in(k, arr) { f.push((r) => arr.includes(r[k])); return b },
        not(k, op, v) { if (op !== 'is' || v !== null) throw new Error('not inesperado'); f.push((r) => r[k] !== null && r[k] !== undefined); return b },
        limit() { return b },
        then(res, rej) {
          if (state.fail?.[table]) return Promise.resolve({ data: null, count: null, error: { message: 'down' } }).then(res, rej)
          const rows = tabela(table).filter((r) => f.every((x) => x(r)))
          return Promise.resolve(head ? { count: rows.length, data: null, error: null } : { data: rows, error: null }).then(res, rej)
        },
      }
      return b
    },
    // Espelho da migration 20261117180000 (reserve_kling4_trial e release_kling4_trial).
    async rpc(name, a) {
      log.rpc.push([name, a])
      if (state.fail?.rpc) return { data: null, error: { message: 'down' } }
      const desde = iso(24 * 3600e3)
      if (name === 'reserve_kling4_trial') {
        const amount = a.p_reserve_milliusd ?? 2355
        if (state.films.some((r) => r.user_id === a.p_user_id && r.job_id === a.p_job_id)) return { data: { code: 'duplicate' }, error: null }
        const linha = (mil) => ({ user_id: a.p_user_id, job_id: a.p_job_id, reserved_milliusd: mil, reserved_at: iso(0), released_at: null, engine_used: null, cost_milliusd: 0, request_day: DIA })
        const outras = state.fps.filter((o) => o.user_id !== a.p_user_id && state.fps.some((m) => m.user_id === a.p_user_id && m.fingerprint_hash === o.fingerprint_hash)).map((o) => o.user_id)
        const viva = (u) => state.films.some((r) => r.user_id === u && r.reserved_milliusd > 0 && r.reserved_at >= desde)
        if ((a.p_cap_24h ?? true) && (viva(a.p_user_id) || outras.some(viva))) { state.films.push(linha(0)); return { data: { code: 'teto_24h' }, error: null } }
        if (state.day + amount > 60000) { state.films.push(linha(0)); return { data: { code: 'cap' }, error: null } }
        state.films.push(linha(amount)); state.day += amount
        return { data: { code: 'ok', reserved_milliusd: amount }, error: null }
      }
      if (name === 'release_kling4_trial') {
        const r = state.films.find((x) => x.user_id === a.p_user_id && x.job_id === a.p_job_id)
        if (!r || r.reserved_milliusd < 2355) return { data: { code: 'unavailable' }, error: null }
        if (r.released_at) return { data: { code: 'unchanged' }, error: null }
        if (r.engine_used === 'kling4' || r.cost_milliusd > 0) return { data: { code: 'unavailable' }, error: null }
        r.released_at = iso(0); state.day = Math.max(state.day - r.reserved_milliusd, 0)
        return { data: { code: 'ok', released_milliusd: r.reserved_milliusd }, error: null }
      }
      return { data: null, error: { message: 'rpc inesperada' } }
    },
  }
  return db
}
const estado = (o = {}) => ({ films: [], debits: [], fps: [], day: 0, chave: null, ...o })
const reserva = (u, job, msAgo, mil = 2355) => ({ user_id: u, job_id: job, reserved_milliusd: mil, reserved_at: iso(msAgo), released_at: null, engine_used: null, cost_milliusd: 0, request_day: DIA })
const debito = (u, job, estornado) => ({ user_id: u, render_id: ref(job), refunded_at: estornado ? iso(1000) : null })

function build(S, st) {
  const lib = modulo(S.lib)
  const eventos = []
  const teto = modulo(FIXO.teto)
  const budget = modulo(FIXO.budget, { './cinematic/motorPadrao0201': createOfflineLoader()('lib/cinematic/motorPadrao0201.ts') })
  const server = modulo(S.server, {
    '@/lib/kling4GratisNovaTentativa1412': lib,
    '@/lib/kling4GratisTeto': teto,
    '@/lib/kling4TrialBudget': budget,
    '@/lib/serverEvents': { writeServerEvent: async (e) => { if (st.eventoLanca) throw new Error('evento'); eventos.push(e); return true } },
    '@/lib/internalAccounts': { contaDaCasaExata: (e) => String(e ?? '').toLowerCase() === HOUSE },
    '@/lib/cinematic/chaveDoMotor2511': { motorDoFilmeGratis2511: async () => st.chave ?? null },
  })
  return { lib, server, eventos }
}

async function suite(S) {
  const out = []
  const t = (c, m) => out.push([!!c, m])
  let lib
  try { lib = modulo(S.lib) } catch (e) { t(false, 'módulo puro carrega: ' + e.message); return out }

  // ── A. regras puras ──
  const P = (o = {}) => ({ robo: false, casa: false, pago: false, reservasConta: 1, estornadas: 1, reservasAparelho: 0, ...o })
  const M = (o, modo) => lib.novaTentativaDoGratisMotivo1412(P(o), modo)
  t(lib.NOVA_TENTATIVA_GRATIS_1412 === 'on', 'A1 a regra nasce ligada para todas as contas (vale para o cliente)')
  t(lib.NOVA_TENTATIVA_GRATIS_TETO_1412 === 2 && lib.NOVA_TENTATIVA_GRATIS_JANELA_HORAS_1412 === 24, 'A2 teto: 2 novas tentativas por conta em 24 h')
  t(M() === null && M({ reservasConta: 2, estornadas: 2 }) === null, 'A3 1 ou 2 reservas, todas estornadas, aparelho limpo → admitida')
  t(M({ reservasConta: 3, estornadas: 3 }) === 'teto_novas_tentativas' && M({ reservasConta: 9, estornadas: 9 }) === 'teto_novas_tentativas', 'A4 3 reservas ou mais → teto_novas_tentativas')
  t(M({ reservasConta: 0, estornadas: 0 }) === 'sem_tentativa_anterior', 'A5 nenhuma reserva própria (foi o aparelho ou a leitura que barrou) → fica como estava')
  t(M({ estornadas: 0 }) === 'tentativa_sem_estorno' && M({ reservasConta: 2, estornadas: 1 }) === 'tentativa_sem_estorno', 'A6 reserva sem estorno (filme em voo ou entregue) → tentativa_sem_estorno')
  t(M({ reservasAparelho: 1 }) === 'outra_conta_no_aparelho', 'A7 outra conta do mesmo aparelho reservou → a regra do aparelho continua')
  t(M({ reservasConta: null }) === 'sem_leitura' && M({ estornadas: null }) === 'sem_leitura' && M({ reservasAparelho: null }) === 'sem_leitura' && M({ reservasConta: 1.5 }) === 'sem_leitura' && M({ reservasConta: -1 }) === 'sem_leitura' && M({ estornadas: NaN }) === 'sem_leitura', 'A8 leitura que falhou ou número torto → sem_leitura (nunca passa sem prova)')
  t(M({ robo: true }) === 'robo' && M({ robo: true, casa: true }) === 'robo', 'A9 o robô nunca ganha a nova tentativa')
  t(M({ casa: true }) === 'fora_do_teto' && M({ pago: true }) === 'fora_do_teto', 'A10 casa e conta paga ficam fora (o teto nunca as barra)')
  t(M({}, 'off') === 'desligada', 'A11 desligada = ninguém passa')
  const prova = lib.novaTentativaMotivoDepoisDaReserva1412
  t(prova(1, 0) === null && prova(2, 0) === null && prova(3, 0) === null && prova(4, 0) === 'corrida_no_teto' && prova(9, 0) === 'corrida_no_teto', 'A12 prova depois da reserva: 1 a 3 linhas na janela passam; 4 ou mais = corrida_no_teto')
  t(prova(2, 1) === 'outro_pedido_em_voo' && prova(1, 3) === 'outro_pedido_em_voo' && prova(4, 1) === 'corrida_no_teto', 'A12b outro débito de filme sem estorno (pedido em voo ou filme entregue) = outro_pedido_em_voo')
  t(prova(null, 0) === 'sem_leitura' && prova(2, null) === 'sem_leitura' && prova(0, 0) === 'sem_leitura' && prova(NaN, 0) === 'sem_leitura' && prova(2.5, 0) === 'sem_leitura' && prova(2, -1) === 'sem_leitura' && prova(2, 0.5) === 'sem_leitura', 'A12c leitura nula, torta ou sem a própria linha = sem_leitura (desiste)')
  const ev = lib.novaTentativaParaEvento1412({ motivo: null, fase: 'admissao', generationId: 'gen-12345678', reservasConta: 1, estornadas: 1, reservasAparelho: 0 })
  const CHAVES = ['admitida', 'destino', 'estornadas', 'fase', 'generation_id', 'janela_horas', 'motivo', 'reservas_aparelho', 'reservas_conta', 'teto_novas', 'versao']
  t(JSON.stringify(Object.keys(ev).sort()) === JSON.stringify(CHAVES) && ev.admitida === true && ev.motivo === null && ev.destino === 'gemini_omni_flash' && ev.teto_novas === 2 && ev.versao === 'nova_tentativa_gratis_1412_v1', 'A13 evento da admissão: 11 campos fixos, destino gemini_omni_flash')
  const evRuim = lib.novaTentativaParaEvento1412({ motivo: 'texto livre do cliente', fase: 'x', generationId: 'cliente@exemplo.com <script>', reservasConta: 'a', estornadas: {}, reservasAparelho: [] })
  t(evRuim.admitida === false && evRuim.motivo === 'sem_leitura' && evRuim.fase === 'admissao' && evRuim.generation_id === null && evRuim.reservas_conta === null && evRuim.estornadas === null && evRuim.reservas_aparelho === null && evRuim.destino === null && !JSON.stringify(evRuim).includes('cliente'), 'A14 evento: motivo fora da lista, id torto e número torto nunca entram (sem texto livre nem dado de cliente)')
  t(lib.novaTentativaDesde1412(NOW) === iso(24 * 3600e3) && lib.novaTentativaDesde1412(5) === new Date(0).toISOString(), 'A15 a janela começa 24 h antes de agora')
  t(lib.NOVA_TENTATIVA_MOTIVOS_1412.length === 10 && new Set(lib.NOVA_TENTATIVA_MOTIVOS_1412).size === 10, 'A16 lista fechada de 10 motivos')

  // ── B. admissão no servidor ──
  const admite = async (st, args = {}) => {
    let b
    try { b = build(S, st) } catch (e) { return { erro: e.message } }
    const db = fakeDb(st)
    const p = await b.server.novaTentativaDoGratis1412(db, { userId: U, email: 'p@x.test', generationId: 'gen-12345678', modoServico: false, pago: false, refDoDebito: ref, now: NOW, ...args })
    return { p, reads: db.log.reads, rpc: db.log.rpc, ev: b.eventos }
  }
  let r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }))
  t(r.p === true && r.ev.length === 1 && r.ev[0].name === 'free_film_retry_1412' && r.ev[0].userId === U && r.ev[0].path === '/api/generate-video-cinematic' && r.ev[0].metadata.admitida === true && r.ev[0].metadata.reservas_conta === 1 && r.ev[0].metadata.estornadas === 1 && r.ev[0].metadata.reservas_aparelho === 0, 'B1 o caso de 14/12: 1 reserva há 10 min com o débito estornado → passa, com UM evento')
  t(r.rpc?.length === 0 && JSON.stringify(r.reads) === JSON.stringify(['kling4_trial_films', 'credit_debits', 'trial_signup_fingerprints']), 'B2 a admissão só lê (razão, estorno, digital); nenhuma reserva, nenhuma escrita')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', false)] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'tentativa_sem_estorno' && !r.reads.includes('trial_signup_fingerprints'), 'B3 débito ainda sem estorno (filme em voo ou entregue) → não passa')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'tentativa_sem_estorno', 'B4 reserva sem débito achado → não passa')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'outro', true), debito(V, 'j1', true)] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'tentativa_sem_estorno', 'B5 estorno de OUTRO pedido ou de OUTRA conta não vale como prova')
  r = await admite(estado({ films: [reserva(U, 'j1', 3600e3), reserva(U, 'j2', 600e3)], debits: [debito(U, 'j1', true), debito(U, 'j2', true)] }))
  t(r.p === true && r.ev[0]?.metadata.reservas_conta === 2, 'B6 2 reservas, as 2 estornadas → passa (é a 2ª nova tentativa)')
  r = await admite(estado({ films: [reserva(U, 'j1', 3600e3), reserva(U, 'j2', 1800e3), reserva(U, 'j3', 600e3)], debits: [debito(U, 'j1', true), debito(U, 'j2', true), debito(U, 'j3', true)] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'teto_novas_tentativas' && !r.reads.includes('credit_debits'), 'B7 3 reservas em 24 h → teto das novas tentativas (sem ler mais nada)')
  r = await admite(estado({ films: [reserva(U, 'j0', 25 * 3600e3)], debits: [debito(U, 'j0', true)] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'sem_tentativa_anterior', 'B8 reserva de mais de 24 h não conta')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3, 0)], debits: [debito(U, 'j1', true)] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'sem_tentativa_anterior', 'B9 linha de reserva 0 (recusa do teto) não conta como tentativa')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3), reserva(V, 'v1', 7200e3)], debits: [debito(U, 'j1', true)], fps: [{ user_id: U, fingerprint_hash: 'h1' }, { user_id: V, fingerprint_hash: 'h1' }] }))
  t(r.p === false && r.ev[0]?.metadata.motivo === 'outra_conta_no_aparelho' && r.ev[0]?.metadata.reservas_aparelho === 1, 'B10 outra conta do mesmo aparelho reservou em 24 h → não passa')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)], fps: [{ user_id: U, fingerprint_hash: 'h1' }, { user_id: V, fingerprint_hash: 'h1' }] }))
  t(r.p === true, 'B11 outra conta no aparelho SEM reserva na janela não barra')
  for (const tabela of ['kling4_trial_films', 'credit_debits', 'trial_signup_fingerprints']) {
    r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)], fail: { [tabela]: true } }))
    t(r.p === false && r.ev[0]?.metadata.motivo === 'sem_leitura', 'B12 leitura de ' + tabela + ' falhou → não passa (sem_leitura)')
  }
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }), { modoServico: true })
  t(r.p === false && r.reads.length === 0 && r.ev[0]?.metadata.motivo === 'robo', 'B13 modo serviço (robô da fila) → não passa, sem leitura')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }), { generationId: 'parked-000000000001' })
  t(r.p === false && r.ev[0]?.metadata.motivo === 'robo', 'B14 pedido "parked-…" → não passa')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }), { email: HOUSE })
  t(r.p === false && r.reads.length === 0 && r.ev[0]?.metadata.motivo === 'fora_do_teto', 'B15 casa → fora (sem leitura)')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }), { pago: true })
  t(r.p === false && r.ev[0]?.metadata.motivo === 'fora_do_teto', 'B16 conta paga → fora')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)], throwFrom: true }))
  t(r.p === false, 'B17 banco que lança → false, sem derrubar o pedido')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)], eventoLanca: true }))
  t(r.p === true, 'B18 evento que lança não muda o veredito')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }), { userId: 'nao-e-uuid' })
  t(r.p === false && r.reads.length === 0, 'B19 conta sem id válido → false, sem leitura')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)] }), { refDoDebito: () => 'x' })
  t(r.p === false && r.ev[0]?.metadata.motivo === 'sem_leitura', 'B20 referência de débito torta → sem_leitura')
  r = await admite(estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)], fps: [{ user_id: U, fingerprint_hash: 'digital-secreta' }] }), { email: 'cliente@exemplo.com' })
  t(r.p === true && !JSON.stringify(r.ev).includes('cliente@') && !JSON.stringify(r.ev).includes('digital-secreta'), 'B21 o evento não leva e-mail nem digital do aparelho')

  // ── C. reserva ──
  // Como na rota: o débito deste pedido já existe (sem estorno) quando a reserva começa. n > 1 = n pedidos ao mesmo tempo, todos já debitados.
  const reservar = async (st, args = {}, n = 1) => {
    const b = build(S, st)
    const db = fakeDb(st)
    for (let k = 0; k < n; k++) if (!st.debits.some((d) => d.render_id === ref('novo-' + k))) st.debits.push(debito(U, 'novo-' + k, false))
    const rs = await Promise.all(Array.from({ length: n }, (_, k) => b.server.reservarNovaTentativaDoGratis1412(db, { jobId: 'novo-' + k, userId: U, country: 'br', clipSeconds: 15, refDoDebito: ref, now: NOW, ...args })))
    return { rs, db, ev: b.eventos }
  }
  const falhou = () => ({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true)], day: 2355 }) // 1 tentativa anterior, estornada
  let st = estado(falhou())
  let c = await reservar(st)
  const chamada = c.db.log.rpc.find(([n]) => n === 'reserve_kling4_trial')?.[1]
  t(c.rs[0].allowed === true && c.rs[0].reservedUsd === 2.355 && st.day === 4710 && st.films.filter((f) => f.reserved_milliusd > 0).length === 2 && c.ev.length === 0, 'C1 a nova tentativa reserva NO razão do grátis: US$ 2,355 a mais no dia (o débito do próprio pedido não conta como "outro em voo")')
  t(chamada?.p_cap_24h === false && chamada?.p_job_id === 'novo-0' && chamada?.p_user_id === U && chamada?.p_country === 'BR' && !('p_reserve_milliusd' in chamada), 'C2 a função do banco é chamada sem a regra das 24 h (p_cap_24h=false) e com os argumentos de sempre')
  t(typeof c.rs[0].release === 'function' && await c.rs[0].release() === true && st.day === 2355 && st.films.find((f) => f.job_id === 'novo-0').released_at !== null, 'C3 a devolução (fal recusou) volta ao dia, como no filme grátis de sempre')
  st = estado({ films: [reserva(U, 'j1', 600e3)], day: 58000 })
  c = await reservar(st)
  t(c.rs[0].allowed === false && c.rs[0].reason === 'cap' && st.day === 58000, 'C4 teto do dia (US$ 60) cheio → recusa "cap": a nova tentativa NÃO fura o teto diário')
  // 2 cliques depois de 1 falha, um logo atrás do outro: A debita, reserva e prova; B debita depois, reserva e vê o débito de A.
  st = estado(falhou())
  {
    const b = build(S, st); const db = fakeDb(st)
    st.debits.push(debito(U, 'clique-a', false))
    const a = await b.server.reservarNovaTentativaDoGratis1412(db, { jobId: 'clique-a', userId: U, country: 'br', clipSeconds: 15, refDoDebito: ref, now: NOW })
    st.debits.push(debito(U, 'clique-b', false))
    const bb = await b.server.reservarNovaTentativaDoGratis1412(db, { jobId: 'clique-b', userId: U, country: 'br', clipSeconds: 15, refDoDebito: ref, now: NOW })
    const vivasAB = st.films.filter((f) => f.reserved_milliusd > 0 && !f.released_at).map((f) => f.job_id)
    t(a.allowed === true && bb.allowed === false && bb.reason === 'teto_24h' && JSON.stringify(vivasAB) === JSON.stringify(['j1', 'clique-a']) && st.day === 2 * 2355 && b.eventos.length === 1 && b.eventos[0].metadata.motivo === 'outro_pedido_em_voo' && b.eventos[0].metadata.fase === 'reserva', 'C5 2 cliques seguidos depois de 1 falha: só o 1º reserva; o 2º vê o débito do outro, devolve e desiste (1 filme, nunca 2)')
  }
  st = estado(falhou())
  c = await reservar(st, {}, 2)
  t(c.rs.filter((x) => x.allowed).length <= 1 && st.films.filter((f) => f.reserved_milliusd > 0 && !f.released_at).length <= 2 && st.day === st.films.filter((f) => f.reserved_milliusd > 0 && !f.released_at).length * 2355, 'C5b 2 cliques no MESMO instante (os 2 já debitados): no máximo 1 reserva viva a mais; quem desiste devolve o dia')
  st = estado(falhou())
  c = await reservar(st, {}, 5)
  const vivas = st.films.filter((f) => f.reserved_milliusd > 0 && !f.released_at).length
  t(c.rs.filter((x) => x.allowed).length <= 1 && vivas <= 2 && st.day === vivas * 2355 && c.rs.filter((x) => !x.allowed).every((x) => x.reason === 'teto_24h'), `C6 5 cliques simultâneos: no máximo 1 passa (ficaram ${vivas} reservas vivas); as que desistem devolvem o dia`)
  t(c.ev.filter((e) => e.metadata.fase === 'reserva' && ['corrida_no_teto', 'outro_pedido_em_voo'].includes(e.metadata.motivo)).length === c.rs.filter((x) => !x.allowed).length && c.rs.filter((x) => !x.allowed).length >= 4, 'C7 cada desistência na corrida grava o motivo (corrida_no_teto ou outro_pedido_em_voo)')
  st = estado({ films: [reserva(U, 'j1', 3600e3), reserva(U, 'j2', 1800e3), reserva(U, 'j3', 600e3)], day: 3 * 2355 })
  c = await reservar(st)
  t(c.rs[0].allowed === false && c.rs[0].reason === 'teto_24h' && st.day === 3 * 2355 && c.ev[0]?.metadata.motivo === 'corrida_no_teto', 'C8 conta já com 3 reservas na janela: a reserva desiste e devolve (mesmo se a rota errasse)')
  st = estado({ films: [reserva(U, 'j1', 600e3)], day: 2355, chave: 'reserva' })
  c = await reservar(st)
  t(c.rs[0].allowed === false && c.rs[0].reason === 'chave_reserva' && c.db.log.rpc.length === 0, 'C9 chave "reserva" do motor → recusa sem tocar o razão')
  st = estado({ films: [reserva(U, 'j1', 600e3)], day: 2355, fail: { rpc: true } })
  c = await reservar(st)
  t(c.rs[0].allowed === false && c.rs[0].reason === 'unavailable', 'C10 função do banco fora do ar → recusa (nunca autoriza envio pago sem reserva)')
  st = estado({ films: [reserva(U, 'j1', 600e3), reserva(U, 'novo-0', 300e3)], day: 4710 })
  c = await reservar(st)
  t(c.rs[0].allowed === false && c.rs[0].reason === 'duplicate' && st.day === 4710, 'C11 mesmo pedido de novo → duplicate, sem 2ª reserva')
  st = estado({ films: [reserva(U, 'j1', 600e3)], day: 2355 })
  c = await reservar(st, { userId: 'x' })
  t(c.rs[0].allowed === false && c.db.log.rpc.length === 0, 'C12 identidade torta → recusa sem chamar o banco')
  st = estado({ films: [reserva(U, 'j1', 600e3)], day: 2355 })
  c = await reservar(st, { clipSeconds: 40 })
  t(c.rs[0].allowed === false && c.rs[0].reason === 'unavailable' && c.db.log.rpc.length === 0, 'C13 clipe fora da faixa → recusa sem chamar o banco')

  st = estado(falhou())
  c = await reservar(st, { refDoDebito: () => { throw new Error('x') } })
  const c14b = await reservar(estado(falhou()), { refDoDebito: () => 'sem-prefixo' })
  t(c.rs[0].allowed === false && c.rs[0].reason === 'unavailable' && c.db.log.rpc.length === 0 && c14b.rs[0].allowed === false && c14b.db.log.rpc.length === 0, 'C14 sem a referência do débito deste pedido a reserva nem começa (não há como provar a corrida)')
  st = estado({ ...falhou(), fail: { credit_debits: true } })
  c = await reservar(st)
  t(c.rs[0].allowed === false && c.rs[0].reason === 'teto_24h' && st.day === 2355 && c.ev[0]?.metadata.motivo === 'sem_leitura', 'C15 leitura dos débitos falhou depois da reserva → devolve e desiste (sem_leitura)')
  st = estado({ films: [reserva(U, 'j1', 600e3)], debits: [debito(U, 'j1', true), debito(U, 'entregue', false)], day: 2355 })
  c = await reservar(st)
  t(c.rs[0].allowed === false && st.day === 2355 && c.ev[0]?.metadata.motivo === 'outro_pedido_em_voo', 'C16 conta com um filme entregue (débito sem estorno) nunca reserva de novo, mesmo se a rota errasse')
  st = estado({ ...falhou(), debits: [debito(U, 'j1', true), debito(V, 'de-outra-conta', false), { user_id: U, render_id: 'clip-abc', refunded_at: null }] })
  c = await reservar(st)
  t(c.rs[0].allowed === true, 'C17 débito de OUTRA conta ou de outro produto (não é filme) não barra')

  // ── D. a história inteira (uma conta, um aparelho, 24 h) ──
  st = estado()
  const hist = []
  const b = build(S, st)
  const db = fakeDb(st)
  // 1º envio: o filme grátis de sempre (regra das 24 h do banco ligada), falha do nosso lado e o crédito volta.
  await db.rpc('reserve_kling4_trial', { p_job_id: 'g1', p_user_id: U, p_country: 'BR' }); st.debits.push(debito(U, 'g1', true))
  for (const g of ['g2', 'g3', 'g4']) {
    const passa = await b.server.novaTentativaDoGratis1412(db, { userId: U, email: 'p@x.test', generationId: 'gen-0000' + g, modoServico: false, pago: false, refDoDebito: ref, now: NOW })
    if (passa) st.debits.push(debito(U, g, false)) // a rota debita antes do despacho
    const res = passa ? await b.server.reservarNovaTentativaDoGratis1412(db, { jobId: g, userId: U, country: 'BR', clipSeconds: 15, refDoDebito: ref, now: NOW }) : null
    if (passa) st.debits.find((d) => d.render_id === ref(g)).refunded_at = iso(500) // falhou de novo e o crédito voltou
    hist.push([passa, res?.allowed ?? null])
  }
  t(JSON.stringify(hist) === JSON.stringify([[true, true], [true, true], [false, null]]) && st.day === 3 * 2355 && st.films.filter((f) => f.reserved_milliusd > 0).length === 3, 'D1 falha → 2 novas tentativas passam → a 4ª fica no 422 antes do débito: pior caso 3 reservas (US$ 7,07) por conta em 24 h')
  st = estado()
  const b2 = build(S, st); const db2 = fakeDb(st)
  await db2.rpc('reserve_kling4_trial', { p_job_id: 'g1', p_user_id: U, p_country: 'BR' }); st.debits.push(debito(U, 'g1', false)) // filme ENTREGUE: o débito fica
  t(await b2.server.novaTentativaDoGratis1412(db2, { userId: U, email: 'p@x.test', generationId: 'gen-0000g2', modoServico: false, pago: false, refDoDebito: ref, now: NOW }) === false, 'D2 quem RECEBEU o filme grátis não ganha nova tentativa')
  const semRegra = await db2.rpc('reserve_kling4_trial', { p_job_id: 'gx', p_user_id: U, p_country: 'BR' })
  t(semRegra.data.code === 'teto_24h', 'D3 (contraprova) sem a reserva nova, a função do banco continua recusando a 2ª reserva em 24 h')

  // ── E. a rota antes do débito (fatia real) ──
  const ini = S.route.indexOf('    const requestedFilmAspect =')
  const fim = S.route.indexOf('    const upfrontDebit = await ensureCinematicDebit(cost)')
  t(ini > 0 && fim > ini, 'E0 a fatia da decisão antes do débito existe')
  if (ini > 0 && fim > ini) {
    const load = createOfflineLoader()
    const mods = { ...load('lib/cinematic/newFilmPolicy.ts'), ...load('lib/cinematic/omniPagante35s0612.ts'), ...load('lib/cinematic/filme15sSemH30212.ts'), ...load('lib/cinematic/fatia16sSemH30612.ts'), ...load('lib/durationByEngine.ts') }
    let script = null
    try { script = new vm.Script(ts.transpile('(async()=>{' + S.route.slice(ini, fim) + 'return { reply: await ensureCinematicDebit(cost), novaTentativa1412, kling4TrialCandidate, aspectRequested, porta0212 }})()', { target: ts.ScriptTarget.ES2022 })) } catch (e) { t(false, 'E0 a fatia compila: ' + e.message) }
    const rota = async (extra = {}) => {
      const k = { debits: 0, released: [], nova: [] }
      const tabela = { from() { return { select() { return this }, eq() { return this }, like() { return this }, is() { return this }, neq() { return this }, count: 0 } } }
      const ctx = {
        tempos2912: { fim() {} }, ...mods, duration: 15, aspectRequested: '9:16', body: { engine: 'seedance' }, wantsKling: false, wantsVeo: false, wantsSora: false,
        user: { id: 'test', email: 'p@x.test' }, generationId: 'gen-12345678', isServiceJob: false, costQuality: 'cinematic_ai', cost: 10,
        isPaidUser: false, currentProfile: { has_paid: false }, PAID_PLANS: new Set(['pro']), currentPlan: 'free', isPayingPlan: () => false, planVal: 'free',
        trialActive: true, regionFreeFilmAdmitted: false, freeWeeklyAdmitted: false, KLING4_TRIAL_LIVE: true, KLING4_TRIAL_MAX_SECONDS: 15,
        kidsPedidoAdmitido: false, desenhoInfantil: { ativo: false }, estrelaAtiva: false, hd1080SobretaxaDe: () => 0, contaDaCasaExata2511: () => false, isDryRunAccount: () => false,
        cinematicAdmin: tabela, billingReference: 'test', motorDoFilmeGratis2511: async () => null, vozPedida2511: () => 'narrador',
        kling4TrialEligible: () => true, kling4GratisPassaNaTrava: async () => true, kling4GratisDentroDoTeto: async () => false,
        retomadaDoGratisSemH3_1012: () => false, kling4TetoEhRobo: () => false, cinematicClaimId: (u, j) => 'claim-' + u + '-' + j,
        novaTentativaDoGratis1412: async (_db, a) => { k.nova.push(a); return true },
        releaseBirthClaim: async (m) => { k.released.push(m) }, ensureCinematicDebit: async () => { k.debits++; return { status: 200 } },
        NextResponse: { json: (body, opts) => ({ ...body, ...opts }) }, ...extra,
      }
      if (extra.semFuncao) delete ctx.novaTentativaDoGratis1412
      let saida
      try { saida = await script.runInNewContext(ctx) } catch (e) { return { erro: e.message, k } }
      return { saida, k }
    }
    if (script) {
      let e = await rota()
      t(!e.erro && e.saida.reply?.status === 200 && e.k.debits === 1 && e.k.released.length === 0 && e.saida.novaTentativa1412 === true && e.saida.kling4TrialCandidate === true && e.saida.aspectRequested === '9:16' && e.saida.porta0212 === null, 'E1 teto barrou + nova tentativa provada → segue como o filme grátis: 1 débito, nenhuma recusa, fora da porta do filme padrão')
      const a = e.k.nova[0]
      t(e.k.nova.length === 1 && a?.userId === 'test' && a?.email === 'p@x.test' && a?.generationId === 'gen-12345678' && a?.modoServico === false && a?.pago === false && a?.refDoDebito('job-x') === 'cinematic-claim-test-job-x', 'E2 a regra é chamada UMA vez, com a conta, o pedido, o modo serviço, o "pago" e a referência do débito de cada tentativa')
      e = await rota({ novaTentativaDoGratis1412: async () => false })
      t(!e.erro && e.saida.status === 422 && e.saida.reason === 'film_engine_unavailable' && e.saida.charged === false && e.k.debits === 0 && e.k.released.length === 1 && e.k.released[0] === 'film_engine_unavailable', 'E3 nova tentativa NÃO provada → o 422 de antes: 0 débito, 1 liberação')
      let chamou = 0
      const conta = () => { chamou = 0; return async () => { chamou++; return true } }
      e = await rota({ kling4GratisPassaNaTrava: async () => false, novaTentativaDoGratis1412: conta() })
      t(!e.erro && chamou === 0 && e.saida.status === 422 && e.k.debits === 0, 'E4 barrado na TRAVA antifraude: a regra nova nem é chamada (antifraude intocada)')
      e = await rota({ kling4GratisDentroDoTeto: async () => true, novaTentativaDoGratis1412: conta() })
      t(!e.erro && chamou === 0 && e.saida.reply?.status === 200 && e.saida.novaTentativa1412 === false && e.k.debits === 1, 'E5 dentro do teto (1º envio): a regra nova não é chamada')
      e = await rota({ retomadaDoGratisSemH3_1012: () => true, kling4TetoEhRobo: () => true, isServiceJob: true, novaTentativaDoGratis1412: conta() })
      t(!e.erro && chamou === 0 && e.saida.novaTentativa1412 === false && e.saida.kling4TrialCandidate === true, 'E6 retomada do robô: segue na esteira própria, sem a regra nova')
      e = await rota({ kling4TrialEligible: () => false, novaTentativaDoGratis1412: conta() })
      t(!e.erro && chamou === 0, 'E7 quem não é elegível ao grátis (já teve filme ou débito) nunca chega à regra nova')
      e = await rota({ isPaidUser: true, currentProfile: { has_paid: true }, currentPlan: 'pro', isPayingPlan: () => true, planVal: 'pro', trialActive: false, novaTentativaDoGratis1412: conta() })
      t(!e.erro && chamou === 0 && e.saida.reply?.status === 200 && e.saida.porta0212 === 'pago', 'E8 pagante: caminho de sempre, sem a regra nova')
      e = await rota({ semFuncao: true })
      t(!e.erro && e.saida.status === 422 && e.k.debits === 0, 'E9 sem a função no contexto (fatias de outros guardiões) = o comportamento de antes')
      e = await rota({ body: { engine: 'seedance', dry_run: true }, novaTentativaDoGratis1412: conta() })
      t(!e.erro && chamou === 0, 'E10 ensaio (dry_run) não entra no ramo do grátis nem chama a regra nova')
    }
  }

  // ── F. a ligação na rota e o orquestrador real ──
  const R = S.route
  const iTrava = R.indexOf('if (kling4TrialCandidate) kling4TrialCandidate = await kling4GratisPassaNaTrava(')
  const iCap = R.indexOf('const passouNaTrava1412 = kling4TrialCandidate')
  const iTeto = R.indexOf('kling4TrialCandidate = await kling4GratisDentroDoTeto(')
  const iNova = R.indexOf("if (!kling4TrialCandidate && passouNaTrava1412 && !retomadaSemH3_1012 && typeof novaTentativaDoGratis1412 === 'function')")
  const i916 = R.indexOf("if (kling4TrialCandidate && !museLargo0201) aspectRequested = '9:16'", iTeto)
  t(iTrava > 0 && iTrava < iCap && iCap < iTeto && iTeto < iNova && iNova < i916, 'F1 ordem na rota: trava → captura → teto → nova tentativa → proporção 9:16')
  t(R.includes("import { novaTentativaDoGratis1412, reservarNovaTentativaDoGratis1412 } from '@/lib/kling4GratisNovaTentativa1412Server'") && (R.match(/novaTentativaDoGratis1412\(/g) || []).length === 1 && (R.match(/reservarNovaTentativaDoGratis1412\(/g) || []).length === 1, 'F2 as duas funções importadas e chamadas uma vez cada')
  t((R.match(/kling4GratisDentroDoTeto/g) || []).length === 2, 'F3 o teto de 24 h continua chamado uma vez (nada foi tirado)')
  const iOrq = R.indexOf('kling4Trial = await orchestrateKling4Trial({')
  const iRet = R.indexOf('...(retomadaSemH3_1012 ? { reserve: reservaDaPorta0212 } : {}),', iOrq)
  const iChamada = R.indexOf('reservarNovaTentativaDoGratis1412(cinematicAdmin', iOrq)
  const iEsp = iChamada > 0 ? R.lastIndexOf('...(', iChamada) : -1
  const iFecha = R.indexOf('} else if (kling4TrialCandidate) {', iOrq)
  t(iOrq > 0 && iRet > iOrq && iEsp > iRet && iEsp < iFecha && R.slice(iRet, iEsp).split('\n').length === 2, 'F4 a reserva nova entra no despacho do filme grátis, depois da reserva de sempre e da retomada do robô')
  if (iEsp > 0) {
    const fimEsp = R.indexOf(' : {}),', iEsp) + ' : {})'.length
    const expr = '({ reserve: base, ' + R.slice(iEsp, fimEsp) + ' })'
    const escolhe = (ctx) => { const pedidos = []; const o = vm.runInNewContext(expr, { base: 'base', porta0212: null, retomadaSemH3_1012: false, cinematicAdmin: 'db', generationId: 'gen-1', user: { id: U }, paisDoRequest: () => 'BR', req: { headers: {} }, kling4Timing: { clipSeconds: 15 }, refDoDebito1412: (j) => 'ref-' + j, reservarNovaTentativaDoGratis1412: (d, a) => { pedidos.push([d, a]); return 'nova' }, ...ctx }); return { o, pedidos } }
    let x
    try {
      x = escolhe({ novaTentativa1412: true }); const v = typeof x.o.reserve === 'function' ? x.o.reserve() : null
      t(v === 'nova' && x.pedidos[0][0] === 'db' && JSON.stringify(x.pedidos[0][1]) === JSON.stringify({ jobId: 'gen-1', userId: U, country: 'BR', clipSeconds: 15 }) && typeof x.pedidos[0][1].refDoDebito === 'function' && x.pedidos[0][1].refDoDebito('z') === 'ref-z', 'F5 nova tentativa: a reserva do despacho é a nova, com o pedido, a conta, o país, o tamanho do clipe e a referência do débito')
      t(escolhe({ novaTentativa1412: false }).o.reserve === 'base' && escolhe({}).o.reserve === 'base', 'F6 sem nova tentativa (ou variável ausente numa fatia): a reserva de sempre')
      t(escolhe({ novaTentativa1412: true, porta0212: 'pago' }).o.reserve === 'base' && escolhe({ novaTentativa1412: true, retomadaSemH3_1012: true }).o.reserve === 'base', 'F7 porta do filme padrão e retomada do robô nunca usam a reserva nova')
    } catch (e) { t(false, 'F5 a expressão do despacho avalia: ' + e.message) }
  }
  const k4 = createOfflineLoader({ env: { FAL_KEY: 'offline' } })('lib/kling4Trial.ts')
  let envios = 0
  let res = await k4.orchestrateKling4Trial({ reserve: async () => ({ allowed: false, reason: 'teto_24h' }), submit: async () => { envios++; return { requestId: 'x', model: 'm' } } })
  t(envios === 0 && !res.job && res.costUsd === 0, 'F8 orquestrador real: reserva recusada = NENHUM envio à fal e custo 0 (a rota estorna uma vez e não há H3)')
  res = await k4.orchestrateKling4Trial({ reserve: async () => ({ allowed: false, reason: 'cap' }), submit: async () => { envios++; return { requestId: 'x', model: 'm' } } })
  t(envios === 0 && !res.job, 'F9 orquestrador real: teto do dia = nenhum envio')
  let devolvidas = 0
  res = await k4.orchestrateKling4Trial({ reserve: async () => ({ allowed: true, release: async () => { devolvidas++; return true } }), submit: async () => { envios++; throw new k4.Kling4TrialRefusedError(403) } })
  t(envios === 1 && devolvidas === 1 && !res.job, 'F10 orquestrador real: fal recusa → 1 envio, 1 devolução da reserva, nenhum reenvio')
  t(/\n  'free_film_retry_1412',\n/.test(S.events) && S.events.indexOf("'free_film_retry_1412'") > S.events.indexOf('SERVER_ONLY_EVENTS'), 'F11 o evento está em SERVER_ONLY_EVENTS (o navegador não forja)')
  t(!/\bfetch\(|FAL_KEY|fal\.run|debitVideoCredits|\.insert\(|\.update\(|\.delete\(|\.upsert\(/.test(S.server), 'F12 o servidor da regra não chama a fal, não debita e não escreve tabela (só a reserva e a devolução pelas funções do banco)')

  // ── G. a migration (a regra das 24 h e o teto do dia são separados no banco) ──
  const [nome, sql] = MIGRATIONS[MIGRATIONS.length - 1] ?? ['', '']
  t(MIGRATIONS.length >= 1 && /p_cap_24h boolean default true/.test(sql), `G1 a função do banco mais nova (${nome}) tem p_cap_24h com padrão TRUE`)
  t(/if coalesce\(p_cap_24h, true\) and \(/.test(sql) && /return jsonb_build_object\('code', 'teto_24h'\);\s*end if;\s*if v_reserved \+ v_amount > 60000 then/.test(sql), 'G2 o teto de US$ 60 por dia é conferido FORA do bloco das 24 h: p_cap_24h=false não o pula')
  return out
}

// ── execução ──
const base = await suite(SRC)
let falhas = 0
for (const [okk, m] of base) { console.log((okk ? '  ok  ' : '  FAIL ') + m); if (!okk) falhas++ }
console.log(`\n${base.length - falhas} ok · ${falhas} falha(s)`)

const MUTANTES = [
  ['regra desligada', 'lib', "export const NOVA_TENTATIVA_GRATIS_1412: 'on' | 'off' = 'on'", "export const NOVA_TENTATIVA_GRATIS_1412: 'on' | 'off' = 'off'"],
  ['teto de 2 vira 9', 'lib', 'export const NOVA_TENTATIVA_GRATIS_TETO_1412 = 2', 'export const NOVA_TENTATIVA_GRATIS_TETO_1412 = 9'],
  ['sem a prova do estorno', 'lib', "if (p.estornadas !== p.reservasConta) return 'tentativa_sem_estorno'", ''],
  ['sem a regra do aparelho', 'lib', "if (p.reservasAparelho > 0) return 'outra_conta_no_aparelho'", ''],
  ['robô passa', 'lib', "if (p.robo === true) return 'robo'", ''],
  ['leitura nula do estorno passa', 'lib', "if (!inteiro(p.estornadas)) return 'sem_leitura'\n  if (p.estornadas !== p.reservasConta) return 'tentativa_sem_estorno'", ''],
  ['leitura nula do aparelho passa', 'lib', "if (!inteiro(p.reservasAparelho)) return 'sem_leitura'", ''],
  ['sem tentativa anterior passa', 'lib', "if (p.reservasConta === 0) return 'sem_tentativa_anterior'", ''],
  ['prova depois da reserva sem teto', 'lib', "if (reservasNaJanela > 1 + teto) return 'corrida_no_teto'", ''],
  ['outro pedido em voo passa', 'lib', "if (outrosEmVoo > 0) return 'outro_pedido_em_voo'", ''],
  ['leitura nula do em voo passa', 'lib', '!inteiro(outrosEmVoo) || ', ''],
  ['evento com motivo livre', 'lib', "NOVA_TENTATIVA_MOTIVOS_1412.includes(i.motivo) ? i.motivo : 'sem_leitura'", 'i.motivo'],
  ['reserva COM a regra das 24 h', 'server', 'p_cap_24h: false, ', ''],
  ['conta linha de reserva 0', 'server', ".eq('user_id', userId).gt('reserved_milliusd', 0).gte('reserved_at', desde).limit(LIMITE_DE_LINHAS)", ".eq('user_id', userId).gte('reserved_at', desde).limit(LIMITE_DE_LINHAS)"],
  ['aceita débito não estornado', 'server', ".not('refunded_at', 'is', null)", ''],
  ['aceita estorno de outra conta', 'server', ".from('credit_debits').select('render_id').eq('user_id', userId)", ".from('credit_debits').select('render_id')"],
  ['não lê o aparelho', 'server', 'const outras = cabe && estornadas === jobs.length ? await outrasContasNoAparelho(db, a.userId) : null', 'const outras: string[] | null = []'],
  ['corrida não devolve a reserva', 'server', 'try { await releaseKling4Trial(db, identidade) } catch { /* fica reservada: o lado seguro */ }', ''],
  ['corrida passa', 'server', 'if (motivo !== null) {', 'if (false) {'],
  ['conta o próprio débito como outro em voo', 'server', ".neq('render_id', proprio)", ''],
  ['em voo conta débito de outra conta', 'server', ".eq('user_id', userId).like('render_id', 'cinematic-%')", ".like('render_id', 'cinematic-%')"],
  ['em voo conta débito já estornado', 'server', ".is('refunded_at', null).neq('render_id', proprio)", ".neq('render_id', proprio)"],
  ['reserva sem conferir a referência', 'server', "if (typeof proprio !== 'string' || !proprio.startsWith('cinematic-')) return { allowed: false, reason: 'unavailable' }", ''],
  ['ignora a chave reserva', 'server', "try { if ((await motorDoFilmeGratis2511(db)) === 'reserva') return { allowed: false, reason: 'chave_reserva' } } catch { /* o código */ }", ''],
  ['robô lê e passa no servidor', 'server', 'const robo = kling4TetoEhRobo({ modoServico: a.modoServico, generationId: a.generationId })', 'const robo = false'],
  ['rota sem exigir a trava', 'route', "if (!kling4TrialCandidate && passouNaTrava1412 && !retomadaSemH3_1012 && typeof novaTentativaDoGratis1412 === 'function')", "if (!kling4TrialCandidate && !retomadaSemH3_1012 && typeof novaTentativaDoGratis1412 === 'function')"],
  ['rota não volta a ser candidata', 'route', 'if (novaTentativa1412) kling4TrialCandidate = true }', '}'],
  ['rota chama para quem está dentro do teto', 'route', "if (!kling4TrialCandidate && passouNaTrava1412 && !retomadaSemH3_1012 && typeof novaTentativaDoGratis1412 === 'function')", "if (passouNaTrava1412 && !retomadaSemH3_1012 && typeof novaTentativaDoGratis1412 === 'function')"],
  ['rota com a referência de débito errada', 'route', 'const refDoDebito1412 = (job: string) => `cinematic-${cinematicClaimId(user.id, job)}`', 'const refDoDebito1412 = (job: string) => `cinematic-${job}`'],
  ['despacho sem a referência do débito', 'route', 'clipSeconds: kling4Timing.clipSeconds, refDoDebito: refDoDebito1412 }) } : {}),', 'clipSeconds: kling4Timing.clipSeconds }) } : {}),'],
  ['despacho sem a reserva nova', 'route', "...(typeof novaTentativa1412 !== 'undefined' && novaTentativa1412 && !porta0212 && !retomadaSemH3_1012 ? { reserve: () => reservarNovaTentativaDoGratis1412(", "...(false ? { reserve: () => reservarNovaTentativaDoGratis1412("],
  ['despacho: a porta paga usa a reserva nova', 'route', "novaTentativa1412 && !porta0212 && !retomadaSemH3_1012 ? { reserve: () => reservarNovaTentativaDoGratis1412(", "novaTentativa1412 && !retomadaSemH3_1012 ? { reserve: () => reservarNovaTentativaDoGratis1412("],
  ['despacho: o robô usa a reserva nova', 'route', "novaTentativa1412 && !porta0212 && !retomadaSemH3_1012 ? { reserve: () => reservarNovaTentativaDoGratis1412(", "novaTentativa1412 && !porta0212 ? { reserve: () => reservarNovaTentativaDoGratis1412("],
  ['evento fora da lista de servidor', 'events', "  'free_film_retry_1412',\n", ''],
]
let mortos = 0
for (const [nome, onde, de, para] of MUTANTES) {
  if (SRC[onde].split(de).length !== 2) { console.log(`  MUTANTE SEM ÂNCORA  ${nome}`); falhas++; continue }
  let res
  try { res = await suite({ ...SRC, [onde]: SRC[onde].replace(de, para) }) } catch (e) { res = [[false, 'lançou: ' + e.message]] }
  const pegou = res.filter(([okk]) => !okk).map(([, m]) => m.slice(0, 3))
  if (pegou.length > 0) { mortos++; console.log(`  morto  ${nome}  ← ${pegou.slice(0, 4).join(' ')}`) } else { console.log(`  MUTANTE VIVO  ${nome}`); falhas++ }
}
console.log(`\nmutantes: ${mortos} de ${MUTANTES.length} mortos`)
if (falhas > 0) { console.log('\nFALHOU'); process.exit(1) }
console.log('\nOK')
