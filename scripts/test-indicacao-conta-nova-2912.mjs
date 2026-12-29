// O prêmio da indicação (30 créditos de cada lado) espera quando quem convidou é conta nova, ou sem filme pronto, e ninguém dos dois comprou. A rota de verdade, com um banco de memória. Sem rede.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROTA = 'app/api/referral/qualify/route.ts', LIGA = 'app/api/referral/attribute/route.ts', REGRA = 'lib/referralPrize2912.ts', DIA = 86_400_000
const ha = (dias) => new Date(Date.now() - dias * DIA).toISOString()
process.env.NEXT_PUBLIC_SUPABASE_URL ||= 'https://exemplo.invalid'; process.env.SUPABASE_SERVICE_ROLE_KEY ||= 'teste'

/** a convidou b. `filmes` = prontos de cada um; `falhas` = quantas somas o banco recusa, por pessoa. */
function banco({ convidou = {}, convidado = {}, filmes = {}, erroNosFilmes = null, falhas = {}, semEmail = false } = {}) {
  const perfis = {
    a: { id: 'a', video_credits: 10, referral_count: 0, created_at: ha(30), has_paid: false, referred_by: null, referral_code: 'ABCDEFGH', ...convidou },
    b: { id: 'b', video_credits: 0, referred_by: 'a', referral_reward_granted: false, has_paid: false, referral_code: 'JKLMNPQR', ...convidado },
  }
  const prontos = { a: 1, b: 1, ...filmes }, resta = { ...falhas }
  const tabela = (nome) => {
    const f = {}; let muda = null, um = false, vazio = null
    const casa = (p) => Object.entries(f).every(([c, v]) => p[c] === v) && (!vazio || p[vazio] == null)
    const fim = () => {
      if (nome === 'videos') return erroNosFilmes === f.user_id ? { count: null, error: { code: 'x', message: 'fora' } } : { count: f.status === 'completed' ? prontos[f.user_id] : prontos[f.user_id] + 1, error: null }
      const achou = Object.values(perfis).filter(casa)
      if (muda) for (const p of achou) Object.assign(p, muda)
      return { data: um ? (achou[0] ? { ...achou[0] } : null) : achou.map((p) => ({ ...p })), error: null }
    }
    const q = { select: () => q, update: (v) => { muda = v; return q }, eq: (c, v) => { f[c] = v; return q }, is: (c) => { vazio = c; return q }, limit: () => q, single: async () => { um = true; return fim() }, maybeSingle: async () => { um = true; return fim() }, then: (ok, nao) => Promise.resolve().then(fim).then(ok, nao) }
    return q
  }
  const cliente = {
    from: tabela, auth: { admin: { getUserById: async (id) => ({ data: { user: { id, email_confirmed_at: semEmail ? null : ha(0) } } }) } },
    rpc: async (nome, { p_user, p_amount }) => { assert.equal(nome, 'add_video_credits'); if (resta[p_user] > 0) { resta[p_user]--; return { error: { code: 'x', message: 'fora' } } } perfis[p_user].video_credits += p_amount; return { error: null } },
  }
  return { perfis, cliente }
}
function rota(db, quem, trocas = [], arquivo = ROTA, email = true) {
  return createOfflineLoader({
    mocks: { '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: quem, email_confirmed_at: email ? ha(0) : null } } }) } }) }, '@supabase/supabase-js': { createClient: () => db.cliente }, 'next/server': { NextResponse: { json: (corpo, o) => ({ corpo, status: o?.status ?? 200 }) } } },
    source: (rel, t) => trocas.filter(([f]) => f === rel).reduce((s, [, de, para]) => { assert.equal(s.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return s.replace(de, () => para) }, t.replace(/\r\n/g, '\n')),
  })(arquivo)
}
const estado = (db) => [db.perfis.a.video_credits, db.perfis.b.video_credits, db.perfis.b.referral_reward_granted, db.perfis.a.referral_count]
const PAGO = [40, 30, true, 1], NADA = [10, 0, false, 0]
// [nome, o caso, o motivo quando o convidado navega, o que fica]
const CASOS = [
  ['conta de hoje convida outra de hoje', { convidou: { created_at: ha(0.05) } }, 'referrer_new_account', NADA],
  ['quem convidou não tem filme pronto', { filmes: { a: 0 } }, 'referrer_no_video', NADA],
  ['o filme do convidado falhou', { filmes: { b: 0 } }, 'no_video', NADA],
  ['seis dias ainda não', { convidou: { created_at: ha(6.9) } }, 'referrer_new_account', NADA],
  ['sete dias e um filme pronto', { convidou: { created_at: ha(7.01) } }, undefined, PAGO],
  ['conta de hoje, mas já comprou', { convidou: { created_at: ha(0.05), has_paid: true }, filmes: { a: 0 } }, undefined, PAGO],
  ['o convidado comprou', { convidou: { created_at: ha(0.05) }, convidado: { has_paid: true } }, undefined, PAGO],
  ['sem a data da conta, espera', { convidou: { created_at: null } }, 'referrer_new_account', NADA],
  ['o banco não respondeu quantos filmes', { erroNosFilmes: 'a' }, 'video_check_failed', NADA],
  ['já pago não paga de novo', { convidado: { referral_reward_granted: true } }, 'already_granted', [10, 0, true, 0]],
  ['um indicou o outro', { convidou: { referred_by: 'b' } }, 'mutual_referral', NADA],
  ['no teto, só o convidado recebe', { convidou: { referral_count: 20 } }, undefined, [10, 30, true, 20]],
  ['a soma do convidado falha: nada fica marcado', { falhas: { b: 1 } }, 'grant_failed', NADA],
  ['a soma de quem convidou falha duas vezes e entra na terceira', { falhas: { a: 2 } }, undefined, PAGO],
]
async function tudo(trocas = []) {
  const erros = [], confere = (nome, tem, quer) => { if (JSON.stringify(tem) !== JSON.stringify(quer)) erros.push(`${nome}: ${JSON.stringify(tem)}, e não ${JSON.stringify(quer)}`) }
  for (const [nome, caso, motivo, fica] of CASOS) { const db = banco(caso), r = await rota(db, 'b', trocas).POST(); confere(nome, [r.corpo.reason, ...estado(db)], [motivo, ...fica]) }
  // quem convidou volta, e o amigo não: o prêmio sai do mesmo jeito
  { const db = banco(), r = await rota(db, 'a', trocas).POST(); confere('a visita de quem convidou paga o amigo', [r.corpo.friends, ...estado(db)], [1, ...PAGO]) }
  { const db = banco({ convidou: { created_at: ha(1) } }); await rota(db, 'a', trocas).POST(); confere('a visita de quem convidou também espera', estado(db), NADA); db.perfis.a.created_at = ha(8); await rota(db, 'a', trocas).POST(); confere('sete dias depois, a mesma indicação recebe', estado(db), PAGO) }
  { const db = banco({ semEmail: true }); await rota(db, 'a', trocas).POST(); confere('amigo sem e-mail confirmado', estado(db), NADA) }
  { const db = banco(); await rota(db, 'b', trocas, ROTA, false).POST(); confere('convidado sem e-mail confirmado', estado(db), NADA) }
  // as duas abas ao mesmo tempo, dos dois lados: paga uma vez, e o que foi gasto no meio não volta
  { const db = banco(), x = rota(db, 'b', trocas), y = rota(db, 'a', trocas); const gasto = Promise.resolve().then(() => { db.perfis.a.video_credits -= 4 }); await Promise.all([x.POST(), y.POST(), x.POST(), gasto]); confere('três pedidos ao mesmo tempo e um gasto no meio', estado(db), [36, 30, true, 1]) }
  // ligar as duas contas uma à outra
  { const db = banco({ convidado: { referred_by: 'a' } }), r = await rota(db, 'a', trocas, LIGA).POST({ json: async () => ({ ref: 'JKLMNPQR' }) }); confere('a segunda ligação não acontece', [r.corpo.ok, r.corpo.ignored, db.perfis.a.referred_by], [true, 'mutual_referral', null]) }
  return erros
}
assert.deepEqual(await tudo(), [])

// o cartão, a faixa, a tela do filme e a página para robôs dizem a regra, com o número do código
{
  const le = (f) => fs.readFileSync(f, 'utf8'), copia = JSON.parse(le('lib/ui/contaCopy.json')), frase = 'If your account is less than {d} days old or has no finished video yet, the credits wait until then. A purchase on either side ends the wait.'
  assert.ok(le('components/ReferralCard.tsx').includes(frase) && le('components/ReferralCard.tsx').includes('d: REFERRAL_ACCOUNT_AGE_DAYS'))
  assert.ok(le('app/llms.txt/route.ts').includes('at least ${REFERRAL_ACCOUNT_AGE_DAYS} days old')); assert.ok(le('components/ReferralPromoBanner.tsx').includes('{REFERRAL_ACCOUNT_AGE_DAYS} days old')); assert.ok(le('app/(dashboard)/generate/GenerateClient.tsx').includes('${REFERRAL_ACCOUNT_AGE_DAYS} days old'))
  assert.deepEqual(Object.keys(copia).filter((l) => !copia[l][frase]?.includes('{d}')), [])
}
const CONTRAPROVAS = [
  ['a rota esquece a regra', [[ROTA, "if (prize !== 'ok') return prize", 'if (false) return prize']]],
  ['basta ter filme', [[REGRA, 'idade >= REFERRAL_ACCOUNT_AGE_DAYS', 'idade >= 0']]],
  ['basta a idade', [[REGRA, "if (!(i.filmesDeQuemConvidou >= 1)) return 'referrer_no_video'\n", '']]],
  ['quem comprou também espera', [[REGRA, "if (i.convidou.has_paid === true || i.convidado.has_paid === true) return 'ok'\n", '']]],
  ['data que falta conta como velha', [[REGRA, 'Number.isFinite(idade) && idade >= REFERRAL_ACCOUNT_AGE_DAYS', '!(idade < REFERRAL_ACCOUNT_AGE_DAYS)']]],
  ['filme que falhou conta', [[ROTA, ".eq('user_id', id).eq('status', 'completed')", ".eq('user_id', id)"]]],
  ['um indica o outro', [[ROTA, "if (referrer.referred_by === me.id) return 'mutual_referral'", '']]],
  ['a ligação de volta acontece', [[LIGA, 'if (referrer.referred_by === user.id) return', 'if (false) return']]],
  ['duas abas pagam duas vezes', [[ROTA, "    .eq('referral_reward_granted', false)\n    .select('id')\n", "    .select('id')\n"]]],
  ['a soma que falhou fica marcada como paga', [[ROTA, "await admin.from('profiles').update({ referral_reward_granted: false }).eq('id', me.id)\n", '\n']]],
  ['quem convidou perde na primeira falha', [[ROTA, 'i < 3 && !paid', 'i < 1 && !paid']]],
  ['só o convidado dispara', [[ROTA, 'for (const friend of waiting ?? [])', 'for (const friend of [] as { id: string }[])']]],
  ['amigo sem e-mail confirmado recebe', [[ROTA, 'if (data?.user?.email_confirmed_at && ', 'if (']]],
  ['o teto não vale', [[ROTA, 'if (count >= MAX_REFERRALS_PER_USER)', 'if (false)']]],
]
for (const [nome, trocas] of CONTRAPROVAS) assert.ok((await tudo(trocas)).length > 0, `contraprova viva: ${nome}`)
console.log(`ok: ${CASOS.length + 7} casos, ${CONTRAPROVAS.length} contraprovas reprovadas`)
