// O prêmio da indicação (30 créditos de cada lado) sai quando a pessoa convidada compra. Quem foi convidado até 28/12/2026 mantém a promessa de antes, o primeiro filme pronto. A rota de verdade, com um banco de memória. Sem rede.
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
    b: { id: 'b', video_credits: 0, referred_by: 'a', referral_reward_granted: false, has_paid: true, created_at: ha(0.1), referral_code: 'JKLMNPQR', ...convidado },
  }
  const prontos = { a: 1, b: 1, ...filmes }, resta = { ...falhas }
  const tabela = (nome) => {
    const f = {}; let muda = null, um = false, vazio = null, ou = null
    const casa = (p) => Object.entries(f).every(([c, v]) => p[c] === v) && (!vazio || p[vazio] == null) && (!ou || p.has_paid === true || Date.parse(p.created_at) < Date.parse(/^has_paid\.eq\.true,created_at\.lt\.(.+)$/.exec(ou)[1]))
    const fim = () => {
      if (nome === 'videos') return erroNosFilmes === f.user_id ? { count: null, error: { code: 'x', message: 'fora' } } : { count: f.status === 'completed' ? prontos[f.user_id] : prontos[f.user_id] + 1, error: null }
      const achou = Object.values(perfis).filter(casa)
      if (muda) for (const p of achou) Object.assign(p, muda)
      return { data: um ? (achou[0] ? { ...achou[0] } : null) : achou.map((p) => ({ ...p })), error: null }
    }
    const q = { select: () => q, update: (v) => { muda = v; return q }, eq: (c, v) => { f[c] = v; return q }, is: (c) => { vazio = c; return q }, limit: () => q, or: (x) => { ou = x; return q }, single: async () => { um = true; return fim() }, maybeSingle: async () => { um = true; return fim() }, then: (ok, nao) => Promise.resolve().then(fim).then(ok, nao) }
    return q
  }
  const cliente = {
    from: tabela, auth: { admin: { getUserById: async (id) => ({ data: { user: { id, email_confirmed_at: semEmail ? null : ha(0) } } }) } },
    rpc: async (nome, { p_user, p_amount }) => { assert.equal(nome, 'add_video_credits'); if (resta[p_user] > 0) { resta[p_user]--; return { error: { code: 'x', message: 'fora' } } } perfis[p_user].video_credits += p_amount; return { error: null } },
  }
  return { perfis, cliente, avisos: [] }
}
function rota(db, quem, trocas = [], arquivo = ROTA, email = true) {
  return createOfflineLoader({
    mocks: { '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: quem, email_confirmed_at: email ? ha(0) : null } } }) } }) }, '@supabase/supabase-js': { createClient: () => db.cliente }, '@/lib/serverEvents': { writeServerEvent: async (e) => { db.avisos.push(e.name); return true } }, 'next/server': { NextResponse: { json: (corpo, o) => ({ corpo, status: o?.status ?? 200 }) } } },
    source: (rel, t) => trocas.filter(([f]) => f === rel).reduce((s, [, de, para]) => { assert.equal(s.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 60)); return s.replace(de, () => para) }, t.replace(/\r\n/g, '\n')),
  })(arquivo)
}
const estado = (db) => [db.perfis.a.video_credits, db.perfis.b.video_credits, db.perfis.b.referral_reward_granted, db.perfis.a.referral_count]
const PAGO = [40, 30, true, 1], NADA = [10, 0, false, 0]
// [nome, o caso, o motivo quando o convidado navega, o que fica]
const ANTIGA = '2026-12-20T10:00:00Z', CASOS = [
  ['a conta nova que comprou', {}, undefined, PAGO],
  ['a conta nova que só fez o filme grátis', { convidado: { has_paid: false } }, 'friend_no_purchase', NADA],
  ['convidada antes da mudança, com filme pronto', { convidado: { has_paid: false, created_at: ANTIGA } }, undefined, PAGO],
  ['convidada antes da mudança, e o filme falhou', { convidado: { has_paid: false, created_at: ANTIGA }, filmes: { b: 0 } }, 'no_video', NADA],
  ['sem a data da conta, vale a regra nova', { convidado: { has_paid: false, created_at: null } }, 'friend_no_purchase', NADA],
  ['o banco não respondeu quantos filmes', { convidado: { has_paid: false, created_at: ANTIGA }, erroNosFilmes: 'b' }, 'video_check_failed', NADA],
  ['já pago não paga de novo', { convidado: { referral_reward_granted: true } }, 'already_granted', [10, 0, true, 0]],
  ['um indicou o outro', { convidou: { referred_by: 'b' } }, 'mutual_referral', NADA],
  ['no teto, só o convidado recebe', { convidou: { referral_count: 20 } }, undefined, [10, 30, true, 20]],
  ['a soma do convidado falha: nada fica marcado', { falhas: { b: 1 } }, 'grant_failed', NADA],
  ['a soma de quem convidou falha: uma tentativa só, e a casa é avisada', { falhas: { a: 1 } }, undefined, [10, 30, true, 0], ['referral_referrer_credit_failed']],
]
async function tudo(trocas = []) {
  const erros = [], confere = (nome, tem, quer) => { if (JSON.stringify(tem) !== JSON.stringify(quer)) erros.push(`${nome}: ${JSON.stringify(tem)}, e não ${JSON.stringify(quer)}`) }
  for (const [nome, caso, motivo, fica, avisos = []] of CASOS) { const db = banco(caso), r = await rota(db, 'b', trocas).POST(); confere(nome, [r.corpo.reason, ...estado(db), db.avisos], [motivo, ...fica, avisos]) }
  // quem convidou volta, e o amigo não: o prêmio sai do mesmo jeito
  { const db = banco(), r = await rota(db, 'a', trocas).POST(); confere('a visita de quem convidou paga o amigo', [r.corpo.friends, ...estado(db)], [1, ...PAGO]) }
  { const db = banco({ convidado: { has_paid: false } }); await rota(db, 'a', trocas).POST(); confere('sem compra, a visita de quem convidou não paga', estado(db), NADA); db.perfis.b.has_paid = true; await rota(db, 'a', trocas).POST(); confere('comprou depois, a mesma indicação recebe', estado(db), PAGO) }
  { const db = banco({ semEmail: true }); await rota(db, 'a', trocas).POST(); confere('amigo sem e-mail confirmado', estado(db), NADA) }
  { const db = banco(); await rota(db, 'b', trocas, ROTA, false).POST(); confere('convidado sem e-mail confirmado', estado(db), NADA) }
  // as duas abas ao mesmo tempo, dos dois lados: paga uma vez, e o que foi gasto no meio não volta
  { const db = banco(), x = rota(db, 'b', trocas), y = rota(db, 'a', trocas); const gasto = Promise.resolve().then(() => { db.perfis.a.video_credits -= 4 }); await Promise.all([x.POST(), y.POST(), x.POST(), gasto]); confere('três pedidos ao mesmo tempo e um gasto no meio', estado(db), [36, 30, true, 1]) }
  // ligar as duas contas uma à outra
  { const db = banco({ convidou: { created_at: ha(0) }, convidado: { referred_by: 'a' } }), r = await rota(db, 'a', trocas, LIGA).POST({ json: async () => ({ ref: 'JKLMNPQR' }) }); confere('a segunda ligação não acontece', [r.corpo.ok, r.corpo.ignored, db.perfis.a.referred_by], [true, 'mutual_referral', null]) }
  // só conta nova vira amigo de alguém: a conta velha, indicada hoje, não entra na promessa antiga
  for (const [nome, data, fica] of [['conta velha indicada hoje', ANTIGA, null], ['sem a data da conta', null, null], ['conta nova indicada hoje', ha(0), 'a']]) { const db = banco({ convidado: { referred_by: null, has_paid: false, created_at: data } }), r = await rota(db, 'b', trocas, LIGA).POST({ json: async () => ({ ref: 'ABCDEFGH' }) }); confere(nome, [r.corpo.ok, r.corpo.ignored, db.perfis.b.referred_by], [true, fica ? undefined : 'not_new', fica]) }
  return erros
}
assert.deepEqual(await tudo(), [])

// o cartão, a faixa, a tela do filme, a Biblioteca e a página para robôs prometem a mesma coisa: a compra do amigo
{
  const le = (f) => fs.readFileSync(f, 'utf8'), copia = JSON.parse(le('lib/ui/contaCopy.json')), frase = 'When your friend buys a plan or credits, each of you receives {n} credits. You can earn on up to 20 friends.'
  assert.ok(le('components/ReferralCard.tsx').includes(frase)); assert.deepEqual(Object.keys(copia).filter((l) => !copia[l][frase]?.includes('{n}')), [])
  assert.ok(le('app/llms.txt/route.ts').includes('makes a first purchase, a plan or credits')); assert.ok(le('components/ReferralPromoBanner.tsx').includes('buy a plan or credits.')); assert.ok(le('app/(dashboard)/generate/GenerateClient.tsx').includes('When they buy a plan or credits, you each get 30 credits'))
  for (const f of ['components/ReferralCard.tsx', 'components/ReferralPromoBanner.tsx', 'lib/historyReferralMission.ts', 'lib/ui/contaCopy.json']) assert.doesNotMatch(le(f), /(?:creates the|make their|finishes their|your|their) first video/, f)
}
const CONTRAPROVAS = [
  ['a rota esquece a regra', [[ROTA, "if (prize !== 'ok') return prize", 'if (false) return prize']]],
  ['o filme grátis basta', [[REGRA, "return 'friend_no_purchase'", "return 'ok'"]]],
  ['a promessa antiga se perde', [[REGRA, "return i.filmesDoConvidado >= 1 ? 'ok' : 'no_video'", "return 'no_video'"]]],
  ['data que falta conta como antiga', [[REGRA, 'if (!(Date.parse(String(i.convidado.created_at ?? \'\')) < Date.parse(REFERRAL_PURCHASE_SINCE)))', 'if (Date.parse(String(i.convidado.created_at ?? \'\')) >= Date.parse(REFERRAL_PURCHASE_SINCE))']]],
  ['quem comprou também espera', [[REGRA, "if (i.convidado.has_paid === true) return 'ok'\n", '']]],
  ['filme que falhou conta', [[ROTA, ".eq('user_id', me.id).eq('status', 'completed')", ".eq('user_id', me.id)"]]],
  ['um indica o outro', [[ROTA, "if (referrer.referred_by === me.id) return 'mutual_referral'", '']]],
  ['a ligação de volta acontece', [[LIGA, 'if (referrer.referred_by === user.id) return', 'if (false) return']]],
  ['conta velha vira amigo', [[LIGA, "if (!(Date.parse(String(me.created_at ?? '')) >= Date.parse(REFERRAL_PURCHASE_SINCE))) return", 'if (false) return']]],
  ['duas abas pagam duas vezes', [[ROTA, "    .eq('referral_reward_granted', false)\n    .select('id')\n", "    .select('id')\n"]]],
  ['a soma que falhou fica marcada como paga', [[ROTA, "await admin.from('profiles').update({ referral_reward_granted: false }).eq('id', me.id)\n", '\n']]],
  ['ninguém sabe do crédito que não entrou', [[ROTA, "await writeServerEvent({ name: 'referral_referrer_credit_failed', userId: referrer.id, path: '/api/referral/qualify', metadata: { credits: REFERRAL_REWARD_CREDITS } }).catch(() => false)\n", '\n']]],
  ['só o convidado dispara', [[ROTA, 'for (const friend of waiting ?? [])', 'for (const friend of [] as { id: string }[])']]],
  ['amigo sem e-mail confirmado recebe', [[ROTA, 'if (data?.user?.email_confirmed_at && ', 'if (']]],
  ['o teto não vale', [[ROTA, 'if (count >= MAX_REFERRALS_PER_USER)', 'if (false)']]],
]
for (const [nome, trocas] of CONTRAPROVAS) assert.ok((await tudo(trocas)).length > 0, `contraprova viva: ${nome}`)
console.log(`ok: ${CASOS.length + 7} casos, ${CONTRAPROVAS.length} contraprovas reprovadas`)
