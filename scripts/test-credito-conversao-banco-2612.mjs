// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito num Postgres de verdade, com conexões ao mesmo tempo: a cobrança que espera a troca e a troca que espera a cobrança, o estorno
// inteiro e o parcial com a troca antes, no meio e depois, duas compras em qualquer ordem, avisos repetidos, a migração e o desfazer com gente no meio, e um sorteio de tudo junto em que
// ninguém pode terminar com mais nem com menos do que tinha direito. Roda com PG_DUAS_CONEXOES (banco vazio, de teste) e o pacote pg; sem eles avisa e sai. O que cabe numa conexão só
// está em scripts/test-credito-por-segundo-2612.mjs (parte "banco").
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { CONFERIR, DESFAZER, EU, MIGRACAO, OUTRA, bancoDoCredito, numaTransacao, precos } from './test-support/credito-banco-2612.mjs'
import { chamadaPorNome, convertido } from './test-support/regra-no-banco-2612.mjs'
const endereco = process.env.PG_DUAS_CONEXOES
if (!endereco) { console.log('PULADO: sem PG_DUAS_CONEXOES; roda no GitHub com um Postgres de teste'); process.exit(0) }
assert.match(new URL(endereco).hostname, /^(?:localhost|127\.0\.0\.1)$/, 'só banco de teste local')
const pg = (await import(process.env.PG_PACOTE ? pathToFileURL(process.env.PG_PACOTE).href : 'pg')).default
const abre = async () => { const c = new pg.Client({ connectionString: endereco }); await c.connect(); await c.query("set lock_timeout = '9s'"); return c }
const ler = (a) => fs.readFileSync(a, 'utf8').replace(/\r\n/g, '\n'), x = await abre(), y = await abre(), z = await abre(), olho = await abre(), q = async (s, v) => (await olho.query(s, v)).rows
const base = async () => { await olho.query('drop schema if exists public cascade; create schema public; drop schema if exists auth cascade'); for (const s of bancoDoCredito({ papeis: false })) await olho.query(s) }
const zera = async (sql) => { await base(); await olho.query(numaTransacao(sql)); await olho.query(numaTransacao(sql)) /* aplicar duas vezes não quebra */ }

const conta = async (id = EU) => (await q('select video_credits v, credit_rule r from public.profiles where id = $1', [id]))[0], saldo = async (id = EU) => (await conta(id)).v
const troca = (c, regra = 'segundo', id = EU) => c.query("select public.set_credit_rule_2612($1, $2, '{\"source\":\"stripe\"}') n", [id, regra]).then((r) => r.rows[0].n), debita = (c, ref, custo, id = EU) => c.query('select public.debit_video_credits_service($1, $2, $3) n', [ref, custo, id]).then((r) => r.rows[0].n)
const estorna = (c, ref) => c.query('select public.refund_render_credits($1) n', [ref]).then((r) => r.rows[0].n), encurta = (c, ref, entregue, id = EU) => c.query('select public.adjust_cinematic_price_2512($1, $2, $3) n', [ref, id, entregue]).then((r) => r.rows[0].n)
const unidade = async (ref) => (await q('select credit_rule r from public.credit_debits where render_id = $1', [ref]))[0]?.r, registros = async (nome = 'credit_rule_changed') => (await q('select metadata m from public.events where name = $1 order by created_at', [nome])).map((l) => [l.m.before ?? l.m.refunded, l.m.after ?? l.m.added])
/** Conta nova para cada caso, com o saldo dito. */
const nova = async (sql, v) => { await zera(sql); await q('update public.profiles set video_credits = $1 where id = $2', [v, EU]) }
/** A mesma conta de novo no começo, sem refazer o banco. */
const zeraConta = async (v) => { await q('delete from public.credit_debits'); await q('delete from public.events'); await q('update public.profiles set video_credits = $1, credit_rule = null where id = $2', [v, EU]) }
/** Espera a conexão parar numa trava: só então as duas estão mesmo ao mesmo tempo. */
const parou = async (c, nome) => { for (let i = 0; i < 150; i++) { if ((await q("select 1 from pg_stat_activity where pid = $1 and wait_event_type = 'Lock'", [c.processID])).length) return; await new Promise((r) => setTimeout(r, 20)) } throw new Error('não esperou a trava: ' + nome) }
/** Roda `depois` numa conexão enquanto a outra segura a linha com `antes`. */
const juntos = async (antes, depois, nome, cAntes = x, cDepois = y) => { await cAntes.query('begin'); const a = await antes(cAntes); const p = depois(cDepois).then((v) => ({ v }), (e) => ({ e })); await parou(cDepois, nome); await cAntes.query('commit'); const r = await p; if (r.e) throw r.e; return [a, r.v] }

/** As duas compras da Stripe de um teste, e o que o aviso de cada uma faz no banco (app/api/stripe/webhook/route.ts): lê a conta, marca a outra que já entrou, e chama a
 *  função. O webhook de verdade, com as mesmas ordens, está em scripts/test-support/caixa-credito-2612.mjs. */
const S = { sessao: 'cs_s', assinatura: 'sub_s', regra: 'segundo', plano: 'starter', cota: 60 }, F = { sessao: 'cs_f', assinatura: 'sub_f', regra: 'filme', plano: 'basic', cota: 40 }
const aviso = async (c, k, { id = EU, noMeio = async () => {}, sufixo = '' } = {}) => {
  const sessao = k.sessao + sufixo, sub = k.assinatura + sufixo, tem = async (marca) => (await c.query('select 1 from public.stripe_events where id = $1', [marca])).rows.length > 0, marca = (m) => c.query('insert into public.stripe_events (id) values ($1) on conflict do nothing', [m])
  if (await tem('checkout_fulfilled:' + sessao)) return 'já tinha'
  for (let volta = 1; volta <= 5; volta++) {
    const l = (await c.query('select video_credits, stripe_subscription_id, plan, is_pro, credit_rule from public.profiles where id = $1', [id])).rows[0], entrou = (s, plano) => l.stripe_subscription_id === s && l.is_pro && l.plan === plano
    if (entrou(sub, k.plano)) { await marca('checkout_fulfilled:' + sessao); return 'já tinha' }
    const naConta = l.credit_rule ?? 'filme', cota = k.regra === 'filme' && naConta === 'segundo' ? convertido(k.cota) : k.cota; await noMeio(volta)
    const n = (await c.query(...chamadaPorNome('grant_purchase_2612', { p_user: id, p_seen: l, p_rule: k.regra, p_session: sessao, p_subscription: sub, p_customer: 'cus', p_plan: k.plano, p_credits: cota, p_tokens: 0 }))).rows[0].n; if (n.state === 'changed') continue; assert.ok(['granted', 'already'].includes(n.state), n.state); return n.state === 'granted' ? 'somou' : 'já tinha'
  }
  throw new Error('a conta não parou de mudar')
}
/** O aviso com o reenvio da Stripe: quem desiste porque a conta não parava de mudar vem de novo. */
const entrega = async (...a) => { for (;;) { try { return await aviso(...a) } catch (e) { if (!/não parou de mudar/.test(e.message)) throw e } } }
const rejeita = (p, re, nome) => assert.rejects(p, (e) => re.test(e.message), nome)
const custo = createOfflineLoader()('lib/credits/engineCost.ts').creditCostForDuration, TAMANHOS = precos(custo)
assert.deepEqual(TAMANHOS, [[15, 10, 15], [30, 18, 30], [35, 21, 35], [45, 27, 45], [60, 35, 60], [90, 53, 90]])
let n = 0

async function tudo(sql, desfazer, soUm) {
  const partes = {
    // qualquer saldo de 0 a 500 faz pelo menos tantos filmes quanto fazia, em cada tamanho; repetir não muda nada
    async saldos() {
      await zera(sql); await q(`insert into auth.users (id) select ('00000000-0000-4000-9000-' || lpad(g::text, 12, '0'))::uuid from generate_series(0, 500) g`); await q("update public.profiles set video_credits = right(id::text, 12)::integer where id::text like '%-9000-%'")
      for (let volta = 1; volta <= 2; volta++) { const r = await q("select right(id::text, 12)::integer s, public.set_credit_rule_2612(id, 'segundo') n from public.profiles where id::text like '%-9000-%' order by 1"); assert.equal(r.length, 501); for (const { s, n: f } of r) { assert.equal(f.changed, volta === 1); assert.equal(f.after, convertido(s)) } }
      let filmes = 0; for (const { s, v } of await q("select right(id::text, 12)::integer s, video_credits v from public.profiles where id::text like '%-9000-%'")) for (const [seg, hoje, novo] of TAMANHOS) { filmes++; assert.ok(Math.floor(v / novo) >= Math.floor(s / hoje), `${s} créditos, ${seg} s`) } assert.equal(filmes, 501 * 6)
    },
    // a cobrança que espera a troca: começa antes, espera, e sai do saldo já convertido. Guarda a unidade dele e volta igual, nunca multiplicada, qualquer que seja a hora do início dela
    async cobrancaEspera() {
      for (const [custoVisto, fica] of [[60, 0], [35, 25], [18, 42]]) { await nova(sql, 35); await y.query('begin'); await y.query('select now()'); await new Promise((r) => setTimeout(r, 30)); await x.query('begin'); await troca(x); const p = debita(y, 'cinematic-1', custoVisto); await parou(y, 'o débito espera a compra'); await x.query('commit'); assert.equal(await p, fica); await y.query('commit'); assert.equal(await unidade('cinematic-1'), 'segundo'); assert.equal(await estorna(x, 'cinematic-1'), custoVisto); assert.deepEqual([await saldo(), await registros('credit_rule_refund_converted')], [60, []], `${custoVisto} de volta`) }
    },
    // a troca que espera a cobrança: a cobrança é da unidade de antes, mesmo que a compra tenha começado primeiro, e volta convertida
    async trocaEspera() {
      await nova(sql, 100); await x.query('begin'); await x.query('select now()'); await new Promise((r) => setTimeout(r, 30)); await y.query('begin'); await debita(y, 'cinematic-1', 35); await debita(y, 'image-1', 2); const p = troca(x); await parou(x, 'a compra espera o débito'); await y.query('commit'); await p; await x.query('commit'); assert.deepEqual([await unidade('cinematic-1'), await saldo()], [null, convertido(63)]); assert.deepEqual(await registros(), [[63, convertido(63)]], 'o registro diz o saldo que foi mesmo convertido')
      await estorna(x, 'cinematic-1'); await estorna(y, 'image-1'); assert.equal(await saldo(), convertido(63) + 60 + 4)
    },
    // compra e estorno ao mesmo tempo, nas duas ordens; e dois estornos do mesmo filme
    async estorno() {
      await nova(sql, 100); await debita(x, 'cinematic-1', 35); await juntos((c) => estorna(c, 'cinematic-1'), (c) => aviso(c, S), 'estorno antes'); assert.equal(await saldo(), 172 + 60); assert.deepEqual(await registros('credit_rule_refund_converted'), [])
      await nova(sql, 100); await debita(x, 'cinematic-1', 35); await juntos(troca, (c) => estorna(c, 'cinematic-1'), 'troca antes do estorno'); assert.equal(await saldo(), convertido(65) + 60); assert.deepEqual(await registros('credit_rule_refund_converted'), [[35, 25]])
      await nova(sql, 100); await debita(x, 'cinematic-1', 35); await troca(x); const [a, b] = await juntos((c) => estorna(c, 'cinematic-1'), (c) => estorna(c, 'cinematic-1'), 'dois estornos'); assert.deepEqual([a, b, await saldo()], [35, 0, convertido(65) + 60])
    },
    // filme encurtado: a troca antes, no meio (esperando, ou esperada) e depois do parcial. 35 em 17 + 18 dá sempre 60, e o estorno que chega junto espera
    async parcial() {
      const comeca = async (v = 35) => { await nova(sql, v); await debita(x, 'cinematic-1', 35) }, fecha = async (nome) => { assert.equal(await encurta(y, 'cinematic-1', 18), 0, nome + ': o parcial de novo'); assert.equal(await estorna(y, 'cinematic-1'), 18, nome); assert.equal(await estorna(y, 'cinematic-1'), 0); assert.deepEqual([await saldo(), (await q('select count(*)::int c from public.credit_debits where refunded_at is null'))[0].c], [60, 0], nome) }
      await comeca(); await troca(x); assert.equal(await encurta(x, 'cinematic-1', 18), 17); assert.equal(await saldo(), 30); await fecha('troca antes')
      await comeca(); await juntos(troca, (c) => encurta(c, 'cinematic-1', 18), 'o parcial espera a troca'); assert.equal(await saldo(), 30); await fecha('o parcial espera a troca')
      await comeca(); await juntos((c) => encurta(c, 'cinematic-1', 18), troca, 'a troca espera o parcial'); assert.equal(await saldo(), 30); assert.deepEqual(await registros(), [[17, 30]]); await fecha('a troca espera o parcial')
      for (let v = 36; v < 71; v++) { await zeraConta(v); await debita(x, 'cinematic-1', 35); await encurta(x, 'cinematic-1', 18); await troca(x); await estorna(y, 'cinematic-1'); assert.equal(await saldo(), convertido(v), 'o parcial antes da troca, sobre ' + v) }
      await comeca(); await encurta(x, 'cinematic-1', 18); await juntos((c) => estorna(c, 'cinematic-1'), troca, 'a troca espera o fim'); assert.deepEqual([await saldo(), await registros()], [60, [[35, 60]]]); 
      await comeca(); await troca(x); await juntos((c) => encurta(c, 'cinematic-1', 18), (c) => estorna(c, 'cinematic-1'), 'o estorno espera o parcial'); assert.equal(await saldo(), 60)
      await comeca(); await troca(x); await juntos((c) => estorna(c, 'cinematic-1'), (c) => encurta(c, 'cinematic-1', 18), 'o parcial espera o estorno'); assert.equal(await saldo(), 60, 'o estorno levou tudo, e o parcial não acha o que ajustar')
      await comeca(); await troca(x); const [a, b] = await juntos((c) => encurta(c, 'cinematic-1', 18), (c) => encurta(c, 'cinematic-1', 18), 'dois parciais'); assert.deepEqual([a, b], [17, 0]); await fecha('dois parciais')
    },
    // uma falha no que falta desfaz a volta inteira, com a outra conexão vendo tudo como estava, e pedir de novo termina
    async falha() {
      await nova(sql, 35); await debita(x, 'cinematic-1', 35); await troca(x); await q("create function public.quebra() returns trigger language plpgsql as $q$ begin if new.name = 'credit_rule_refund_converted' then raise exception 'sem registro'; end if; return new; end $q$; create trigger quebra before insert on public.events for each row execute function public.quebra()")
      await rejeita(encurta(x, 'cinematic-1', 18), /sem registro/); await rejeita(estorna(y, 'cinematic-1'), /sem registro/); assert.deepEqual([await saldo(), (await q('select refunded_at r from public.credit_debits'))[0].r, (await q("select count(*)::int c from public.events where name <> 'credit_rule_changed'"))[0].c], [0, null, 0]); await q('drop trigger quebra on public.events'); await encurta(x, 'cinematic-1', 18); await estorna(y, 'cinematic-1'); assert.equal(await saldo(), 60)
    },
    // duas compras, uma por regra, e avisos repetidos, em toda ordem e uma no meio da outra: cada uma entra uma vez, a conta termina por segundo, e as ordens só diferem no arredondamento
    async duasCompras() {
      const filmeAntes = convertido(43) + 60, segundoAntes = convertido(3) + 60 + 69
      const ordens = { 'filme, segundo': [filmeAntes, async () => { await aviso(x, F); await aviso(y, S) }], 'segundo, filme': [segundoAntes, async () => { await aviso(x, S); await aviso(y, F) }],
        'filme no meio': [filmeAntes, () => aviso(x, S, { noMeio: async (v) => { if (v === 1) await aviso(y, F) } })], 'segundo no meio': [segundoAntes, () => aviso(x, F, { noMeio: async (v) => { if (v === 1) await aviso(y, S) } })],
        'as duas ao mesmo tempo': [null, async () => { let leram = 0, solta; const osDois = new Promise((r) => { solta = r }), junta = async (v) => { if (v > 1) return; if (++leram === 2) solta(); await osDois }; await Promise.all([aviso(x, S, { noMeio: junta }), aviso(y, F, { noMeio: junta })]) }] }
      for (const [nome, [fica, faz]] of Object.entries(ordens)) { await nova(sql, 3); await faz(); const c = await conta(); assert.equal(c.r, 'segundo', nome); assert.ok(fica === null ? [filmeAntes, segundoAntes].includes(c.v) : c.v === fica, `${nome}: ${c.v}`); for (const k of [S, F, F, S]) assert.equal(await aviso(z, k), 'já tinha', nome); assert.deepEqual([await conta(), (await registros()).length], [c, 1], nome + ': de novo') }
      // o mesmo aviso em duas conexões ao mesmo tempo, nas duas regras
      for (const [k, fica] of [[S, convertido(100) + 60], [F, 140]]) { await nova(sql, 100); let leram = 0, solta; const osDois = new Promise((r) => { solta = r }), junta = async (v) => { if (v > 1) return; if (++leram === 2) solta(); await osDois }; assert.deepEqual((await Promise.all([aviso(x, k, { noMeio: junta }), aviso(y, k, { noMeio: junta })])).sort(), ['já tinha', 'somou']); assert.equal(await saldo(), fica) }
      // a compra na regra da conta grava e o processo cai ali: a marca foi junto. Outro caixa põe outro plano na mesma conta, e o aviso que volta não soma
      await nova(sql, 3); await aviso(x, F); await q("update public.profiles set plan = 'pro', video_credits = 363 where id = $1", [EU]); assert.equal(await aviso(y, F), 'já tinha'); assert.deepEqual([await saldo(), (await q("select id from public.stripe_events where id like 'checkout_%'")).map((l) => l.id)], [363, ['checkout_fulfilled:cs_f']])
      // a mesma sessão dita duas vezes à função, a segunda já com a conta exatamente como a primeira vai deixar: ela espera e não soma. Vale a marca da sessão e a da assinatura
      await nova(sql, 3); const lida = (await q('select video_credits, stripe_subscription_id, plan, is_pro, credit_rule from public.profiles where id = $1', [EU]))[0], depois = { video_credits: convertido(3) + 60, stripe_subscription_id: 'sub_s', plan: 'starter', is_pro: true, credit_rule: 'segundo' }, pede = (c, visto) => c.query("select public.grant_purchase_2612($1, $2, 'segundo', 'cs_s', 'sub_s', 'cus', 'starter', 60, 0) n", [EU, JSON.stringify(visto)]).then((r) => r.rows[0].n.state)
      assert.deepEqual(await juntos((c) => pede(c, lida), (c) => pede(c, depois), 'a mesma sessão espera'), ['granted', 'already']); await q("update public.stripe_events set id = 'checkout_granted:sub_s' where id = 'checkout_fulfilled:cs_s'"); assert.equal(await pede(y, depois), 'already', 'pela assinatura'); assert.equal(await saldo(), convertido(3) + 60)
      // dentro da função a linha fica travada: o débito que chega no meio espera e sai do saldo novo, inteiro
      await nova(sql, 100); await x.query('begin'); await aviso(x, S); const p = debita(y, 'cinematic-1', 60); await parou(y, 'o débito espera a compra'); await x.query('commit'); await p; assert.deepEqual([await saldo(), await unidade('cinematic-1')], [convertido(100), 'segundo'])
      // um débito entre a leitura e a gravação: a compra lê de novo, e nada se perde
      for (const k of [S, F]) { await nova(sql, 100); await aviso(x, k, { noMeio: async (v) => { if (v === 1) await debita(y, 'cinematic-1', 35) } }); assert.equal(await saldo(), k === S ? convertido(65) + 60 : 105); await estorna(y, 'cinematic-1'); assert.equal(await saldo(), k === S ? convertido(65) + 120 : 140) }
    },
    // a cobrança repetida e o estorno do mesmo filme ao mesmo tempo: a ordem das travas é a de sempre (cobrança, depois conta), e um não prende o outro
    async semNo() {
      await nova(sql, 100); await debita(x, 'cinematic-1', 35); await x.query('begin'); await x.query("update public.credit_debits set kind = kind where render_id = 'cinematic-1'"); const p = debita(y, 'cinematic-1', 35).then((v) => ({ v }), (e) => ({ e })); await parou(y, 'a cobrança repetida espera'); const e = await estorna(x, 'cinematic-1').then(() => null, (erro) => erro); await x.query(e ? 'rollback' : 'commit'); const r = await p; assert.deepEqual([e?.message, r.e?.message], [undefined, undefined], 'um esperou o outro para sempre'); assert.equal(await saldo(), 100)
      // o episódio de temporada volta para a reserva dele sem esperar a conta, que outra operação está segurando
      await nova(sql, 50); await debita(x, 'cinematic-t', 18); await q("insert into public.season_charges values ('cinematic-t')"); await x.query('begin'); await x.query('select 1 from public.profiles where id = $1 for update', [EU]); await y.query("set lock_timeout = '700ms'"); const volta = await estorna(y, 'cinematic-t').then((v) => v, (erro) => erro.message); await x.query('commit'); await y.query("set lock_timeout = '9s'"); assert.equal(volta, 18, 'o estorno do episódio esperou a conta')
    },
    // tudo junto, sorteado, em três conexões: no fim o saldo é o valor exato do que entrou e saiu, arredondado para cima em menos de 1 crédito por conversão, e cada compra entrou uma vez
    async sorteio() {
      await zera(sql); let semente = 2612; const dado = (m) => { semente = (semente * 1103515245 + 12345) % 2147483648; return Math.floor(semente / 65536) % m }, CONTAS = soUm ? 40 : 120, k = 60 / 35; let mudaram = 0, voltas = 0, noMeio = 0, partes = 0
      for (let i = 0; i < CONTAS; i++) {
        const id = `00000000-0000-4000-b000-${String(i).padStart(12, '0')}`, sufixo = '_' + i, inicio = 900 + dado(50), compras = [[S], [F], [S, F], [F, S], [S, S, F], []][dado(6)], filas = [[], [], []]; await q('insert into auth.users (id) values ($1)', [id]); await q('update public.profiles set video_credits = $1 where id = $2', [inicio, id])
        const cobra = 3 + dado(4); for (let j = 0; j < cobra; j++) { const ref = `cinematic-${i}-${j}`, preco = TAMANHOS[dado(6)], fixo = dado(4) === 0, fila = filas[dado(3)], fim = dado(4); fila.push(async (c) => { const regra = (await c.query('select credit_rule r from public.profiles where id = $1', [id])).rows[0].r; if (dado(2)) await new Promise((r) => setTimeout(r, dado(4))); await debita(c, ref, fixo ? 7 : preco[regra === 'segundo' ? 2 : 1], id) }); if (fim === 1 || fim === 3) fila.push((c) => encurta(c, ref, 5, id)); if (fim >= 2) for (let v = 0; v <= dado(2); v++) filas[dado(3)].push((c) => estorna(c, ref)) }
        for (const compra of compras) for (let v = 0; v <= dado(2); v++) { const fila = filas[dado(3)]; fila.splice(dado(fila.length + 1), 0, (c) => entrega(c, compra, { id, sufixo })) }
        await Promise.all(filas.map(async (fila, c) => { for (const faz of fila) await faz([x, y, z][c]) }))
        for (const compra of new Set(compras)) assert.equal(await aviso(z, compra, { id, sufixo }), 'já tinha')
        const { v, r } = await conta(id), quais = new Set(compras), porFilme = (quais.has(F) ? 40 : 0) + inicio, cobrancas = await q("select d.amount a, d.credit_rule u, d.refunded_at is not null f, (select (e.metadata->>'refunded')::int from public.events e where e.name = 'cinematic_duration_price_adjusted' and e.metadata->>'billing_reference' = d.render_id) p from public.credit_debits d where d.user_id = $1", [id]), gasto = (u) => cobrancas.filter((d) => (d.u === 'segundo') === u).reduce((t, d) => t + (d.f ? 0 : d.a - (d.p ?? 0)), 0)
        assert.equal(r, quais.has(S) ? 'segundo' : null); assert.equal((await q("select count(*)::int c from public.stripe_events where id like 'checkout_fulfilled:%' || $1", [sufixo]))[0].c, quais.size); partes += cobrancas.filter((d) => d.p).length
        if (r === null) { assert.equal(v, porFilme - gasto(false), `conta ${i}`); continue }
        const [{ c: sozinhas, m: comSaldo }] = await q("select count(distinct metadata->>'billing_reference') filter (where metadata->>'with_balance' = 'false')::int c, count(*) filter (where metadata->>'with_balance' = 'true')::int m from public.events where name = 'credit_rule_refund_converted' and user_id = $1", [id]), conversoes = 2 + sozinhas, exato = (porFilme - gasto(false)) * k + 60 - gasto(true); mudaram++; voltas += sozinhas; noMeio += comSaldo; assert.ok(v >= exato - 1e-9 && v < exato + conversoes, `conta ${i}: tem ${v}, valor exato ${exato.toFixed(3)}, ${conversoes} conversões`)
      }
      assert.ok(mudaram > CONTAS / 4 && voltas > CONTAS / 20 && noMeio > CONTAS / 20 && partes > CONTAS / 8, `o sorteio passou pouco pelos casos: ${mudaram}, ${voltas}, ${noMeio}, ${partes}`); if (!soUm) console.log(`sorteio: ${CONTAS} contas, ${mudaram} mudaram de regra, ${voltas} estornos convertidos sozinhos e ${noMeio} continuados do saldo, ${partes} parciais`); assert.deepEqual((await q(ler(CONFERIR))).map((l) => l.estado).slice(12), Array(5).fill('0'), 'a conferência depois do sorteio')
    },
    // quem chama: só o servidor
    async quemChama() {
      await zera(sql); const como = async (papel, s) => { await x.query('begin'); try { await x.query('set local role ' + papel); return (await x.query(s)).rows } finally { await x.query('rollback') } }, dentro = ['select public.credit_rule_refund_2612()', 'select public.credit_rule_charge_2612()', "select public.credit_rule_back_2612('x', null, null, 0, 1)"]
      for (const papel of ['anon', 'authenticated']) for (const s of [`select public.set_credit_rule_2612('${EU}', 'segundo')`, 'select public.grant_purchase_2612(null, null, null, null, null, null, null, null, null)', 'select public.grant_apple_purchase_2612(null, null, null, null, null, null, null, null, null, null, null, null, null)', ...dentro]) await rejeita(como(papel, s), /permission denied/, papel + ': ' + s)
      for (const s of dentro) await rejeita(como('service_role', s), /permission denied|trigger functions can only be called as triggers/, s); assert.equal((await como('service_role', `select public.set_credit_rule_2612('${OUTRA}', 'segundo') n`))[0].n.changed, true); assert.equal((await conta(OUTRA)).r, null, 'a prova não deixa rastro')
      const f = await q("select prosecdef d, proconfig c, pg_get_userbyid(proowner) = current_user o from pg_proc where proname in ('set_credit_rule_2612', 'grant_purchase_2612', 'grant_apple_purchase_2612', 'credit_rule_charge_2612', 'credit_rule_back_2612', 'credit_rule_refund_2612')"); assert.equal(f.length, 6); for (const l of f) assert.deepEqual([l.d, l.c, l.o], [true, ['search_path=public, pg_temp'], true])
    },
    // a compra da Apple ao mesmo tempo que a troca, nas duas ordens: o reembolso que espera a troca tira a unidade nova, a troca que espera o reembolso converte o que ainda pode voltar, e a
    // compra ou o gasto que entrou antes é convertido inteiro. Ninguém fica esperando o outro
    async apple() {
      const compraApple = (c, creditos = 40, unidade = 'filme') => c.query("select public.grant_apple_purchase_2612($1, 'Production', 't1', 'o', 'p', 'starter', false, 'PURCHASE', $2, now() - interval '1 minute', now() + interval '30 days', now(), $3, 'filme') n", [EU, creditos, unidade]).then((r) => r.rows[0].n.state), marca = async () => (await q('select credit_rule r from public.apple_subscriptions')).map((l) => l.r)
      const decide = (f, s) => (c) => c.query(`select public.${f}('Production', 't1', 'o', now() + $1 * interval '1 second') n`, [s]).then((r) => r.rows[0].n.credits), reembolsa = decide('apple_revert_transaction', 1), desfaz = decide('apple_restore_transaction', 60), dela = async () => (await q('select remaining r, returnable v from public.apple_grants order by n')).map((l) => [l.r, l.v]), tem = convertido(40), todo = convertido(10) + tem
      const comApple = async (outros) => { await nova(sql, outros); assert.equal(await compraApple(z), 'granted') }
      await comApple(10); assert.equal((await juntos(troca, reembolsa, 'o reembolso espera a troca'))[1], tem); assert.deepEqual([await saldo(), await dela()], [convertido(10), [[0, tem]]]); assert.equal(await desfaz(y), tem); assert.deepEqual([await saldo(), await dela()], [todo, [[tem, 0]]])
      await comApple(10); assert.equal((await juntos(reembolsa, troca, 'a troca espera o reembolso'))[0], 40); assert.deepEqual([await saldo(), await dela()], [convertido(10), [[0, convertido(40)]]]); assert.equal(await desfaz(y), convertido(40)); assert.equal(await saldo(), todo)
      await nova(sql, 10); await juntos(compraApple, troca, 'a troca espera a compra da Apple'); assert.deepEqual([await saldo(), await dela(), await marca()], [todo, [[tem, 0]], ['filme']])
      // a compra que espera a troca foi contada na regra de antes: não entra, e avisada de novo entra na unidade certa, já com a marca
      await nova(sql, 10); assert.equal((await juntos(troca, compraApple, 'a compra da Apple espera a troca'))[1], 'changed'); assert.deepEqual([await saldo(), await dela(), await marca()], [convertido(10), [], []]); assert.equal(await compraApple(y, tem, 'segundo'), 'granted'); assert.deepEqual([await saldo(), await dela(), await marca()], [todo, [[tem, 0]], ['filme']])
      await comApple(0); await juntos((c) => debita(c, 'cinematic-1', 35), troca, 'a troca espera o débito'); assert.deepEqual([await saldo(), await dela()], [convertido(5), [[convertido(5), 0]]]); assert.equal(await reembolsa(x), convertido(5)); assert.equal(await saldo(), 0)
      // um filme que já tinha voltado em parte antes da troca (24 no saldo: 5 da Apple e 19 que não são): o resto dele e o reembolso da Apple, juntos, nas duas ordens, dão o mesmo
      for (const primeiro of ['Apple', 'filme']) { await nova(sql, 37); await debita(z, 'cinematic-1', 35); await encurta(z, 'cinematic-1', 18); assert.equal(await compraApple(z, 5), 'granted'); assert.equal(await saldo(), 24); await troca(x); const resto = (c) => estorna(c, 'cinematic-1'); await (primeiro === 'Apple' ? juntos(reembolsa, resto, 'o estorno espera o reembolso') : juntos(resto, reembolsa, 'o reembolso espera o estorno')); assert.equal(await saldo(), convertido(37), 'primeiro ' + primeiro) }
      // a compra na Stripe trava a conta antes de trocar a regra: um reembolso que chega nesse intervalo espera, e a troca não espera por ele
      await comApple(10); await x.query('begin'); await x.query('select 1 from public.profiles where id = $1 for update', [EU]); const volta = reembolsa(y).then((v) => ({ v }), (e) => ({ e })); await parou(y, 'o reembolso espera a compra'); const erro = await troca(x).then(() => null, (e) => e); await x.query(erro ? 'rollback' : 'commit'); const r = await volta; assert.deepEqual([erro?.message, r.e?.message, r.v, await saldo()], [undefined, undefined, tem, convertido(10)])
    },
    // a migração com um débito no meio: ela espera a cobrança, e o débito termina. Travar a conta primeiro deixaria um esperando o outro
    async migracaoNoMeio() {
      await base(); await q('update public.profiles set video_credits = 100 where id = $1', [EU]); await x.query('begin'); await x.query("insert into public.credit_debits (render_id, user_id, kind, amount) values ('cinematic-1', $1, 'video', 35)", [EU]); const entra = y.query(numaTransacao(sql)).then(() => null, (e) => e); await parou(y, 'a migração espera a cobrança')
      const gasto = await x.query('update public.profiles set video_credits = video_credits - 35 where id = $1', [EU]).then(() => null, (e) => e); await x.query(gasto ? 'rollback' : 'commit'); const erroDaMigracao = await entra; if (erroDaMigracao) await y.query('rollback').catch(() => {}); assert.deepEqual([gasto?.message, erroDaMigracao?.message], [undefined, undefined]); assert.deepEqual([await conta(), await unidade('cinematic-1')], [{ v: 65, r: null }, null])
      await troca(x); await estorna(x, 'cinematic-1'); assert.equal(await saldo(), convertido(65) + 60, 'a cobrança de antes da migração é por filme')
    },
    // desfazer com uma compra no meio: ela termina antes, é vista, e nada é removido. O contrário: a compra que chega espera, não encontra a função e não soma nada
    async desfazerNoMeio() {
      const confere = async () => (await q(ler(CONFERIR))).map((l) => l.estado); await nova(sql, 35); await x.query('begin'); await troca(x); const tira = y.query(desfazer).then(() => null, (e) => e); await parou(y, 'o desfazer espera'); await x.query('commit'); const recusa = await tira; await y.query('rollback').catch(() => {}); assert.match(String(recusa?.message), /accounts on the per-second rule/); assert.deepEqual([(await confere()).slice(0, 12), await conta()], [[...Array(11).fill('certo'), '1'], { v: 60, r: 'segundo' }])
      await nova(sql, 35); await x.query('begin'); await x.query("update public.profiles set credit_rule = 'segundo' where id = $1", [OUTRA]); const tira2 = y.query(desfazer).then(() => null, (e) => e); await parou(y, 'o desfazer espera a conta que nasce'); await x.query('commit'); const recusa2 = await tira2; await y.query('rollback').catch(() => {}); assert.match(String(recusa2?.message), /accounts on the per-second rule/, 'a conta que nasce por segundo'); assert.equal((await conta(OUTRA)).r, 'segundo')
      await nova(sql, 35); await x.query('begin'); await x.query(desfazer); const chega = aviso(y, S).then(() => null, (e) => e); await parou(y, 'a compra espera o desfazer'); await x.query('commit'); assert.match(String((await chega)?.message), /credit_rule|grant_purchase_2612/); assert.deepEqual(await q('select video_credits v, stripe_subscription_id s from public.profiles where id = $1', [EU]), [{ v: 35, s: null }]); assert.equal((await confere())[0], 'falta')
      await debita(x, 'cinematic-1', 35); assert.equal(await encurta(x, 'cinematic-1', 18), 17); assert.equal(await estorna(x, 'cinematic-1'), 18); assert.equal((await q('select video_credits v from public.profiles where id = $1', [EU]))[0].v, 35, 'o débito e os dois estornos seguem como antes')
    },
  }
  for (const [nome, faz] of Object.entries(partes)) if (!soUm || soUm === nome) { try { await faz() } catch (e) { e.message = `"${nome}": ${e.message}`; throw e } n++ }
}
const SQL = ler(MIGRACAO), VOLTA = ler(DESFAZER)
await tudo(SQL, VOLTA)
const certas = n
{ // uma transação esquecida aberta: o desfazer desiste em 5 s, sem tirar nada
  await zera(SQL); await x.query('begin'); await x.query('update public.profiles set name = name'); const i = Date.now(); await rejeita(y.query(VOLTA), /lock timeout/); assert.ok(Date.now() - i < 8000); await x.query('commit'); assert.equal((await conta()).r, null) }

const muda = (texto, de, para) => { assert.equal(texto.split(de).length, 2, 'contraprova sem alvo único: ' + de); return texto.replace(de, () => para) }
const TRAVA_DA_COBRANCA = 'select credit_rule into v_regra from public.profiles where id = new.user_id for update;', TRAVA_DA_VOLTA = 'select credit_rule into v_regra from public.profiles where id = p_user for update;'
/** Quem estraga o próprio ajuste de preço muda o corpo dele: a conferência de que ele é o conhecido sai junto. */
const semGuarda = (sql) => muda(sql, "  if coalesce(v_adjust, '') not in (", "  if false and coalesce(v_adjust, '') not in (")
// [o que estraga, a parte que tem de acusar, a migração, o desfazer]
const DEFEITOS = [
  ['o segundo aviso converte de novo', 'saldos', muda(SQL, "if v_regra = 'segundo' or p_rule = 'filme' then", "if p_rule = 'filme' then"), VOLTA],
  ['a unidade é lida sem esperar a compra', 'cobrancaEspera', muda(SQL, TRAVA_DA_COBRANCA, TRAVA_DA_COBRANCA.replace(' for update', '')), VOLTA],
  ['a unidade sai da hora da cobrança', 'cobrancaEspera', muda(SQL, "  if v_regra = 'segundo' then\n    update public.credit_debits", "  if v_regra = 'segundo' and new.created_at >= (select max(created_at) from public.events where user_id = new.user_id and name = 'credit_rule_changed') then\n    update public.credit_debits"), VOLTA],
  ['o registro diz um saldo que já não era', 'trocaEspera', muda(SQL, "into v_regra, v_antes from public.profiles where id = p_user for update;", 'into v_regra, v_antes from public.profiles where id = p_user;'), VOLTA],
  ['a conversão usa o saldo lido, e não o da linha', 'trocaEspera', muda(muda(SQL, 'then ceil((video_credits - v_da_apple)::numeric * 60 / 35)::integer', 'then ceil((v_antes - v_da_apple)::numeric * 60 / 35)::integer'), "into v_regra, v_antes from public.profiles where id = p_user for update;", 'into v_regra, v_antes from public.profiles where id = p_user;'), VOLTA],
  ['o estorno não espera a compra', 'estorno', muda(SQL, TRAVA_DA_VOLTA, TRAVA_DA_VOLTA.replace(' for update', '')), VOLTA],
  ['o parcial volta sem conversão', 'parcial', semGuarda(muda(SQL, '  perform public.credit_rule_back_2612(p_render, p_user, v_unidade, 0, v_back);\n', '')), VOLTA],
  ['cada parte arredonda sozinha', 'parcial', muda(SQL, 'new.credit_rule, v_ja_voltou, new.amount - v_ja_voltou)', 'new.credit_rule, 0, new.amount - v_ja_voltou)'), VOLTA],
  ['uma falha na volta vira só um aviso', 'falha', muda(SQL, 'new.amount - v_ja_voltou);\n  return null;\n', "new.amount - v_ja_voltou);\n  return null;\nexception when others then\n  raise warning '%', sqlerrm;\n  return null;\n"), VOLTA],
  ['a compra não confere o que foi lido', 'duasCompras', muda(SQL, "  if not p_seen @> to_jsonb(v_conta) then\n    return jsonb_build_object('state', 'changed');\n  end if;\n", ''), VOLTA],
  ['a compra confere sem travar', 'duasCompras', muda(SQL, 'credit_rule into v_conta from public.profiles where id = p_user for update;', 'credit_rule into v_conta from public.profiles where id = p_user;'), VOLTA],
  ['a mesma sessão concede de novo', 'duasCompras', muda(SQL, "  if exists (select 1 from public.stripe_events where id in ('checkout_fulfilled:' || p_session, 'checkout_granted:' || p_subscription)) then\n    return jsonb_build_object('state', 'already', 'before', v_conta.video_credits, 'after', v_conta.video_credits);\n  end if;\n", ''), VOLTA],
  ['a conta é travada antes da cobrança', 'semNo', muda(SQL, 'create trigger credit_rule_charge_2612 after insert', 'create trigger credit_rule_charge_2612 before insert').replace("    update public.credit_debits set credit_rule = 'segundo' where render_id = new.render_id;\n  end if;\n  return null;", "    new.credit_rule := 'segundo';\n  end if;\n  return new;"), VOLTA],
  ['o estorno do episódio trava a conta', 'semNo', muda(muda(SQL, "  if p_unit = 'segundo' or coalesce(p_back, 0) <= 0 or exists", '  select credit_rule into v_regra from public.profiles where id = p_user for update;\n  if coalesce(p_back, 0) <= 0 or exists'), "  select credit_rule into v_regra from public.profiles where id = p_user for update;\n  if v_regra is distinct from 'segundo' then", "  if p_unit = 'segundo' or v_regra is distinct from 'segundo' then"), VOLTA],
  ['o sorteio com a volta arredondada para baixo', 'sorteio', muda(SQL, '(ceil((v_inicio + p_back)::numeric * 60 / 35) - ceil(v_inicio::numeric * 60 / 35))::integer - p_back', '(floor((v_inicio + p_back)::numeric * 60 / 35) - floor(v_inicio::numeric * 60 / 35))::integer - p_back - 1'), VOLTA],
  ['o parcial de antes da troca recomeça do zero', 'parcial', muda(SQL, '    v_inicio := coalesce(\n', '    v_inicio := coalesce(p_already,\n'), VOLTA],
  ['o sorteio com toda volta convertida', 'sorteio', muda(SQL, "if p_unit = 'segundo' or coalesce(p_back, 0) <= 0 or", 'if coalesce(p_back, 0) <= 0 or'), VOLTA],
  ['a migração trava a conta antes da cobrança', 'migracaoNoMeio', muda(SQL, 'lock table public.credit_debits in access exclusive mode;\nlock table public.profiles in access exclusive mode;\n', 'lock table public.profiles in access exclusive mode;\nlock table public.credit_debits in access exclusive mode;\n'), VOLTA],
  ['o desfazer confere antes de travar', 'desfazerNoMeio', SQL, muda(VOLTA, '  lock table public.profiles in access exclusive mode;\n', '')],
  ['o resto do estorno conta com o que era da Apple', 'apple', muda(SQL, "(select (metadata->>'own')::integer from", "(select greatest((metadata->>'before')::integer, 0) from"), VOLTA],
  ['o que é da Apple fica na unidade de antes', 'apple', muda(SQL, 'set remaining = x.fica, returnable = x.volta', 'set returnable = x.volta'), VOLTA],
  ['o que a Apple pode devolver fica na unidade de antes', 'apple', muda(SQL, 'set remaining = x.fica, returnable = x.volta', 'set remaining = x.fica'), VOLTA],
  ['a compra da Apple contada na regra de antes entra', 'apple', muda(SQL, '  if found and v_regra <> p_unit then', '  if false then'), VOLTA],
  ['a compra da Apple lê a regra antes de esperar', 'apple', muda(SQL, "  perform pg_advisory_xact_lock(hashtextextended('apple_original:' || p_environment || ':' || p_original_id, 0));\n  perform public.apple_lock_user(p_user);\n", ''), VOLTA],
  ['a troca espera a trava da Apple com a conta na mão', 'apple', muda(SQL, 'perform public.apple_settle(p_user);', 'perform public.apple_lock_user(p_user);'), VOLTA],
  ['qualquer pessoa troca a regra', 'quemChama', muda(SQL, 'revoke all on function public.set_credit_rule_2612(uuid, text, jsonb) from public, anon, authenticated;', ''), VOLTA],
  ['a função procura tabela em qualquer lugar', 'quemChama', muda(SQL, "p_meta jsonb default '{}'::jsonb)\nreturns jsonb\nlanguage plpgsql\nsecurity definer\nset search_path to 'public', 'pg_temp'\nas", "p_meta jsonb default '{}'::jsonb)\nreturns jsonb\nlanguage plpgsql\nsecurity definer\nas"), VOLTA],
]
const vivos = []
for (const [nome, parte, sql, desfazer] of DEFEITOS) {
  assert.ok(sql !== SQL || desfazer !== VOLTA, 'contraprova igual: ' + nome); let acusou = null
  try { await tudo(sql, desfazer, parte) } catch (e) { acusou = String(e?.message ?? e).replace(/\s+/g, ' ').slice(0, 170) }
  for (const c of [x, y, z, olho]) await c.query('rollback').catch(() => {})
  assert.doesNotMatch(acusou ?? '', /transaction is aborted|changed since this migration|no such|syntax error/, 'acusou pelo motivo errado: ' + nome)
  console.log(acusou ? `acusada: ${nome} → ${acusou}` : `VIVA: ${nome}`); if (!acusou) vivos.push(nome)
}
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
for (const c of [x, y, z, olho]) await c.end()
console.log(`ok: a regra do crédito no banco, ${certas} partes, ${DEFEITOS.length}/${DEFEITOS.length} contraprovas`)
