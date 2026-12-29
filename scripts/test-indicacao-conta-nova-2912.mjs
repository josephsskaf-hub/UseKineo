// O prêmio da indicação (30 créditos de cada lado) espera quando quem convidou é conta nova, sem filme, e ninguém dos dois pagou. A rota de verdade, com um banco de memória. Sem rede.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/referral/qualify/route.ts', REGRA = 'lib/referralPrize2912.ts', DIA = 86_400_000
const ha = (dias) => new Date(Date.now() - dias * DIA).toISOString()
process.env.NEXT_PUBLIC_SUPABASE_URL ||= 'https://exemplo.invalid'; process.env.SUPABASE_SERVICE_ROLE_KEY ||= 'teste'

function banco({ convidou = {}, convidado = {}, filmes = 1, erroNosFilmes = false }) {
  const perfis = {
    a: { id: 'a', video_credits: 10, referral_count: 0, created_at: ha(30), has_paid: false, ...convidou },
    b: { id: 'b', video_credits: 0, referred_by: 'a', referral_reward_granted: false, has_paid: false, ...convidado },
  }
  const gravou = []
  const tabela = (nome) => {
    const filtros = {}; let muda = null, conta = false
    const q = {
      select: (_c, o) => { conta ||= o?.count === 'exact'; return q }, update: (v) => { muda = v; return q },
      eq: (c, v) => { filtros[c] = v; return q },
      single: async () => ({ data: perfis[filtros.id] ?? null, error: null }),
      then: (ok, nao) => Promise.resolve(fim()).then(ok, nao),
    }
    const fim = () => {
      if (nome === 'videos') { const dele = filtros.user_id === 'a'; return dele && erroNosFilmes ? { count: null, error: { code: 'x', message: 'fora' } } : { count: dele ? filmes : 1, error: null } }
      const p = perfis[filtros.id]; if (!p || !muda || ('referral_reward_granted' in filtros && p.referral_reward_granted !== filtros.referral_reward_granted)) return { data: [], error: null }
      Object.assign(p, muda); gravou.push(p.id); return { data: [{ id: p.id }], error: null }
    }
    return q
  }
  return { perfis, gravou, cliente: { from: tabela } }
}
async function qualifica(caso, trocas = []) {
  const db = banco(caso)
  const load = createOfflineLoader({
    mocks: { '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'b', email_confirmed_at: ha(0) } } }) } }) }, '@supabase/supabase-js': { createClient: () => db.cliente }, 'next/server': { NextResponse: { json: (corpo, o) => ({ corpo, status: o?.status ?? 200 }) } } },
    source: (rel, t) => trocas.filter(([f]) => f === rel).reduce((s, [, de, para]) => { assert.equal(s.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return s.replace(de, () => para) }, t.replace(/\r\n/g, '\n')),
  })
  const r = await load(ROTA).POST()
  return { motivo: r.corpo.reason ?? (r.corpo.granted ? 'pago' : '?'), a: db.perfis.a.video_credits, b: db.perfis.b.video_credits, gravou: db.gravou.join(''), db }
}
const PAGO = ['pago', 40, 30, 'ba'], CASOS = [
  ['conta de hoje convida outra de hoje', { convidou: { created_at: ha(0.05) } }, ['referrer_new_account', 10, 0, '']],
  ['quem convidou nunca fez um filme', { filmes: 0 }, ['referrer_no_video', 10, 0, '']],
  ['seis dias ainda não', { convidou: { created_at: ha(6.9) } }, ['referrer_new_account', 10, 0, '']],
  ['sete dias e um filme pronto', { convidou: { created_at: ha(7.01) } }, PAGO],
  ['conta de hoje, mas já pagou', { convidou: { created_at: ha(0.05), has_paid: true }, filmes: 0 }, PAGO],
  ['quem foi convidado pagou', { convidou: { created_at: ha(0.05) }, convidado: { has_paid: true } }, PAGO],
  ['sem a data da conta, espera', { convidou: { created_at: null } }, ['referrer_new_account', 10, 0, '']],
  ['o banco não respondeu quantos filmes', { erroNosFilmes: true }, ['video_check_failed', 10, 0, '']],
  ['já pago não paga de novo', { convidado: { referral_reward_granted: true } }, ['already_granted', 10, 0, '']],
]
const tudo = async (trocas) => { const erros = []; for (const [nome, caso, quer] of CASOS) { const r = await qualifica(caso, trocas), tem = [r.motivo, r.a, r.b, r.gravou]; if (JSON.stringify(tem) !== JSON.stringify(quer)) erros.push(`${nome}: ${JSON.stringify(tem)}, e não ${JSON.stringify(quer)}`) } return erros }
assert.deepEqual(await tudo(), [])

// a espera não gasta o prêmio: a mesma conta, sete dias depois, recebe
{ const r = await qualifica({ convidou: { created_at: ha(1) } }); assert.equal(r.db.perfis.b.referral_reward_granted, false) }
// o cartão e a página para robôs dizem a regra, com o número do código
{
  const fs = await import('node:fs'), cartao = fs.readFileSync('components/ReferralCard.tsx', 'utf8'), robos = fs.readFileSync('app/llms.txt/route.ts', 'utf8'), copia = JSON.parse(fs.readFileSync('lib/ui/contaCopy.json', 'utf8'))
  const frase = 'Credits arrive once you have a finished video and your account is {d} days old. With a paid plan, they arrive right away.'
  assert.ok(cartao.includes(frase) && cartao.includes('d: REFERRAL_ACCOUNT_AGE_DAYS')); assert.ok(robos.includes('at least ${REFERRAL_ACCOUNT_AGE_DAYS} days old'))
  assert.deepEqual(Object.keys(copia).filter((l) => !copia[l][frase]?.includes('{d}')), [])
}
const CONTRAPROVAS = [
  ['a rota esquece a regra', [[ROTA, "if (prize !== 'ok') return", "if (false) return"]]],
  ['basta ter filme', [[REGRA, 'idade >= REFERRAL_ACCOUNT_AGE_DAYS', 'idade >= 0']]],
  ['basta a idade', [[REGRA, "if (!(i.filmesDeQuemConvidou >= 1)) return 'referrer_no_video'\n", '']]],
  ['quem paga também espera', [[REGRA, "if (i.convidou.has_paid === true || i.convidado.has_paid === true) return 'ok'\n", '']]],
  ['data que falta conta como velha', [[REGRA, 'Number.isFinite(idade) && idade >= REFERRAL_ACCOUNT_AGE_DAYS', '!(idade < REFERRAL_ACCOUNT_AGE_DAYS)']]],
  ['erro do banco vira zero filmes de graça', [[ROTA, "    if (rvErr) {\n", "    if (false) {\n"]]],
]
for (const [nome, trocas] of CONTRAPROVAS) assert.ok((await tudo(trocas)).length > 0, `contraprova viva: ${nome}`)
console.log(`ok: ${CASOS.length} casos, ${CONTRAPROVAS.length} contraprovas reprovadas`)
