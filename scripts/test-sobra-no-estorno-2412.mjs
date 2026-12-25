// KINEO-SOBRA-NO-ESTORNO-2412 — filme encurtado que falha devolve exatamente o que a pessoa pagou, uma vez. Roda o refund.ts real sobre um banco falso.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const LIB = 'lib/credits/diferencaDevolvida2412.ts', REF = 'lib/credits/refund.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const ler = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

function mundo(muta, { debito, eventos = [], kind = 'video', falha = {} }) {
  const st = { saldo: 100 - debito.amount, debito: { user_id: 'u1', kind, refunded_at: null, ...debito }, rpc: [] }
  const db = {
    rpc: async (nome, a) => {
      st.rpc.push(nome)
      if (nome === 'refund_render_credits') {
        if (st.debito.render_id !== a.p_render || st.debito.refunded_at) return { data: 0, error: null }
        st.debito.refunded_at = 'agora'; st.saldo += st.debito.amount - (st.debito.jaDescontado ?? 0) // jaDescontado: a função nova do banco devolve o líquido
        return { data: st.debito.amount - (st.debito.jaDescontado ?? 0), error: null }
      }
      if (falha.rpc) return { data: null, error: { message: 'fora' } }
      if (a.p_user !== 'u1') throw new Error('outra conta')
      st.saldo += a.p_amount
      return { data: null, error: null }
    },
    from: (tabela) => {
      if (falha.lanca) throw new Error('caiu')
      const filtros = [], q = {
        select: () => q, eq: (k, v) => { filtros.push([k, v]); return q },
        limit: async (n) => falha.eventos ? { data: null, error: { message: 'fora' } } : { data: eventos.filter((e) => filtros.every(([k, v]) => (k === 'metadata->>billing_reference' ? e.metadata.billing_reference : e[k]) === v)).slice(0, n), error: null },
        maybeSingle: async () => ({ data: tabela === 'credit_debits' && filtros.every(([k, v]) => st.debito[k] === v) ? st.debito : null, error: null }),
      }
      return q
    },
  }
  const load = createOfflineLoader({
    env: { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y' },
    mocks: {
      '@supabase/supabase-js': { createClient: () => db }, '@/lib/composeClaim': {}, '@/lib/cinematic/claim': {}, '@/lib/avatar/reservation': {},
      '@/lib/reverseTrial': { recordReverseTrialRefundForRender: async () => {} },
    },
    source: (r, t) => (muta && r === muta.em ? muta.fn(t.replace(/\r\n/g, '\n')) : t),
  })
  return { st, estorna: load(REF).refundRenderCredits }
}
const REFC = 'cinematic-abc'
const ev = (m = {}, e = {}) => ({ name: 'cinematic_duration_price_adjusted', user_id: 'u1', ...e, metadata: { billing_reference: REFC, charged: 70, delivered_price: 42, refunded: 28, ...m } })
// Saldo de partida 100: o débito sai, a diferença volta, o estorno fecha. O certo é terminar em 100.
async function caso(muta, { cobrado = 70, voltou = 28, eventos = [ev()], vezes = 1, ...o } = {}) {
  const w = mundo(muta, { debito: { render_id: REFC, amount: cobrado }, eventos, ...o })
  w.st.saldo += voltou
  const pagos = await Promise.all(Array.from({ length: vezes }, () => w.estorna(w.st.debito.render_id)))
  return { saldo: w.st.saldo, pagos, rpc: w.st.rpc }
}
async function prova(muta) {
  const f = [], c = (n, v) => { if (!v) f.push(n) }
  for (const [cobrado, entregue] of [[70, 42], [54, 42], [36, 10], [70, 10], [35, 21], [27, 21]]) {
    const r = await caso(muta, { cobrado, voltou: cobrado - entregue, eventos: [ev({ charged: cobrado, delivered_price: entregue, refunded: cobrado - entregue })] })
    c(`${cobrado}→${entregue}: volta ao saldo de antes`, r.saldo === 100 && r.pagos[0] === entregue)
  }
  const tres = await caso(muta, { vezes: 3 })
  c('três estornos juntos: só um desconta', tres.saldo === 100 && tres.pagos.filter((x) => x > 0).length === 1)
  const estranho = ev({ charged: 42, delivered_price: 14, refunded: 28 })
  for (const [n, eventos] of Object.entries({ 'o bom primeiro': [ev(), estranho], 'o bom depois': [estranho, ev()], repetido: [ev(), ev()] })) {
    const r = await caso(muta, { eventos }); c(`dois registros, ${n}: desconta uma vez, pelo débito original`, r.saldo === 100 && r.pagos[0] === 42)
    const w = mundo(muta, { debito: { render_id: REFC, amount: 70, jaDescontado: 28 }, eventos }); w.st.saldo += 28; const p = await w.estorna(REFC)
    c(`o banco já descontou, ${n}: aqui não se desconta de novo`, w.st.saldo === 100 && p === 42 && w.st.rpc.join() === 'refund_render_credits')
  }
  const discordam = await caso(muta, { voltou: 0, eventos: [ev(), ev({ delivered_price: 49, refunded: 21 })] }); c('dois registros que fecham e discordam: o menor', discordam.pagos[0] === 49)
  const sem = await caso(muta, { voltou: 0, eventos: [] })
  c('filme inteiro: estorno inteiro', sem.saldo === 100 && sem.pagos[0] === 70)
  for (const [n, e] of Object.entries({ 'de outro filme': ev({ billing_reference: 'cinematic-zzz' }), 'de outra conta': ev({}, { user_id: 'u2' }), 'com outro cobrado': ev({ charged: 60, delivered_price: 32 }), 'com conta que não fecha': ev({ refunded: 40 }), 'maior que o débito': ev({ delivered_price: -30, refunded: 100 }), 'entregue zero': ev({ delivered_price: 0, refunded: 70 }), 'em texto': ev({ refunded: '28' }) })) {
    const r = await caso(muta, { voltou: 0, eventos: [e] })
    c(`registro ${n} não tira nada`, r.saldo === 100 && r.pagos[0] === 70)
  }
  for (const falha of [{ eventos: true }, { rpc: true }, { lanca: true }]) {
    const r = await caso(muta, { falha })
    c(`falha ${Object.keys(falha)[0]}: o crédito fica com a pessoa`, r.saldo === 128 && r.pagos[0] === 70)
  }
  const w = mundo(muta, { debito: { render_id: 'animate-1', amount: 70 }, eventos: [ev({ billing_reference: 'animate-1' })] })
  c('outro produto não muda', (await w.estorna('animate-1')) === 70 && w.st.saldo === 100)
  const rota = muta?.em === ROTA ? muta.fn(ler(ROTA)) : ler(ROTA)
  const i = rota.indexOf("rpc('add_video_credits', { p_user: user.id, p_amount: diferenca })"), j = rota.indexOf("await writeServerEvent({ name: 'cinematic_duration_price_adjusted'")
  c('a rota espera o registro, com os três números', i > 0 && j > i && j - i < 400 && /charged: cost, delivered_price: precoEntregue, refunded: diferenca/.test(rota.slice(j, j + 500)))
  c('o navegador não grava o registro', /const SERVER_ONLY_EVENTS = new Set\(\[[\s\S]*?'cinematic_duration_price_adjusted'/.test(ler('app/api/events/route.ts')))
  return f
}
const troca = (em, a, b) => ({ em, fn: (t) => { if (t.split(a).length !== 2) throw new Error('mutante sem alvo: ' + a); return t.replace(a, () => b) } })
const mut = {
  'desconta o que o banco já descontou': troca(LIB, ' || debito !== estornado) return 0', ') return 0'),
  'olha um registro só': troca(LIB, '.limit(20)', '.limit(1)'),
  'o maior em vez do menor': troca(LIB, 'Math.min(...provadas)', 'Math.max(...provadas)'),
  'não desconta': troca(REF, 'return amount - await descontarDiferencaDevolvida(db, id, amount)', 'return amount'),
  'credita de novo': troca(LIB, 'p_amount: -diferenca', 'p_amount: diferenca'),
  'aceita outro débito': troca(LIB, 'cobrado !== debito || ', ''),
  'aceita conta que não fecha': troca(LIB, '(cobrado as number) - (entregue as number) === voltou ?', 'true ?'),
  'aceita entregue zero': troca(LIB, '(entregue as number) <= 0', '(entregue as number) < -999'),
  'não olha a conta': troca(LIB, ".eq('user_id', userId)", ''),
  'não olha o filme': troca(LIB, "\n      .eq('metadata->>billing_reference', referencia)", ''),
  'vale para todo produto': troca(LIB, "!referencia.startsWith('cinematic-') || ", ''),
  'erro lança': troca(LIB, "  } catch (e) {", '  } catch (e) { throw e'),
  'registro sem espera': troca(ROTA, "await writeServerEvent({ name: 'cinematic_duration_price_adjusted'", "void writeServerEvent({ name: 'cinematic_duration_price_adjusted'"),
}
const v = await prova()
for (const n of v) console.log('FALHA ' + n)
let vivos = 0
for (const [n, m] of Object.entries(mut)) { let f; try { f = await prova(m) } catch (e) { if (/sem alvo/.test(e.message)) throw e; f = ['quebrou'] } if (!f.length) { vivos++; console.log('VIVO ' + n) } }
console.log(`${v.length ? 'FALHOU' : 'ok'} · ${Object.keys(mut).length - vivos}/${Object.keys(mut).length} mutantes mortos`)
process.exit(v.length || vivos ? 1 : 0)
