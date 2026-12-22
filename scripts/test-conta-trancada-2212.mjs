// KINEO-CONTA-TRANCADA-2212 — a pessoa logada não se dá crédito, plano, teste grátis nem vídeo.
// Parte 1: o código. Toda gravação em contas ou vídeos com a chave da própria pessoa está na lista abaixo e só usa campo que
//          a guarda do banco deixa passar (fora da lista, o banco descarta o valor calado).
// Parte 2: o banco. As regras de 22/12 e a migração rodam num Postgres de verdade, em memória (PGlite), com contas inventadas.
// Uso: node scripts/test-conta-trancada-2212.mjs [--mutantes]. Sem rede, sem .env, sem Supabase.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ts = require('typescript')
globalThis.fetch = () => { throw new Error('este teste não usa rede') }

const PENDENTE = 'migrations_pending/2026-12-22_conta_trancada_2212.sql'
const aplicada = readdirSync('supabase/migrations').find((f) => f.endsWith('_conta_trancada_2212.sql'))
const arquivoSql = aplicada ? `supabase/migrations/${aplicada}` : PENDENTE
assert.ok(existsSync(arquivoSql), `sem a migração: ${arquivoSql}`)
const MIGRACAO = readFileSync(arquivoSql, 'utf8').replace(/\r\n/g, '\n')

// ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const LIVRES = {
  profiles: ['name', 'avatar_face_url', 'voice_clone_id', 'last_ip', 'last_country', 'gclid', 'utm_source', 'signup_utm_source',
    'signup_utm_medium', 'signup_utm_campaign', 'signup_referrer', 'signup_surface', 'signup_country', 'referral_code',
    'generations_used', 'is_pro', 'plan', 'video_credits', 'cinematic_tokens', 'avatar_credits', 'offer290_used',
    'free_ai_generate_used', 'referral_reward_granted', 'stripe_subscription_id', 'stripe_customer_id', 'paypal_subscription_id',
    'paddle_subscription_id', 'billing_provider'],
  videos: ['title', 'youtube_description', 'hashtags', 'updated_at', 'status', 'credits_used'],
}
// arquivo · tabela · operação → campos. Gravação nova com a chave da pessoa: use a chave do servidor ou mude a migração.
const CONHECIDAS = {
  'app/api/avatar/upload/route.ts · profiles · update': ['avatar_face_url'],
  'app/api/avatar/voice/route.ts · profiles · update': ['voice_clone_id'],
  'app/api/credits/deduct/route.ts · profiles · update': ['video_credits'],
  'app/api/credits/route.ts · profiles · update': ['last_ip', 'last_country'],
  // sem linha de conta (hoje nenhuma): o banco recusa e a rota segue com os valores padrão, sem criar nada.
  'app/api/generate/route.ts · profiles · insert': null,
  'app/api/generate/route.ts · profiles · update': ['generations_used'],
  'app/api/generate-video/route.ts · profiles · update': ['cinematic_tokens'],
  'app/api/referral/route.ts · profiles · update': ['referral_code'],
  'app/api/stripe/checkout/route.ts · profiles · update': ['stripe_subscription_id', 'is_pro', 'stripe_customer_id', 'paypal_subscription_id', 'plan'],
  'app/api/track-signup-source/route.ts · profiles · update': ['gclid', 'signup_country', 'signup_utm_source', 'utm_source', 'signup_utm_medium',
    'signup_utm_campaign', 'signup_referrer', 'signup_surface'],
  'app/api/video-summary/route.ts · videos · update': ['youtube_description', 'hashtags', 'title'],
  // lib/generations.ts recebe o cliente de quem chama: cancelar e varrer o que ficou parado, com a chave da pessoa.
  'lib/generations.ts · videos · update': ['status', 'credits_used', 'updated_at'],
}
// Módulos que recebem o cliente por parâmetro: conferidos um a um, quem chama passa a chave do servidor.
const RECEBEM_SERVIDOR = new Set(['lib/ads/v2Advance.ts', 'lib/ads/v2PostDeliveryServer.ts', 'lib/duplicateFilmReceipt.ts', 'lib/freeRedo/filmServer.ts',
  'lib/mcp/studioTools.ts', 'lib/billing/starterRescueServer.ts', 'lib/billing/trocaBusiness.ts', 'lib/billing/annualSwitchCore.ts', 'lib/freeWeeklyFilmGrant.ts',
  'lib/kidsVenda/cron.ts', 'lib/kidsVenda/server.ts', 'lib/payments/alternative.ts', 'app/api/stripe/webhook/route.ts', 'app/api/admin/br-recredit/route.ts'])
const SERVIDOR = /createAdminClient\(|createServiceClient\(|createSupabaseAdmin\(|createAdmin\(|adminClient\(|getAdminClient\(|serviceClient\(|serviceSupabase\(|AdminClient\(|svc\(|\badmin\(/i

function gravacoes(lerArquivo = (p) => readFileSync(p, 'utf8')) {
  const achadas = []
  const andar = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === '.next') continue
      const p = join(dir, e.name)
      if (e.isDirectory()) andar(p)
      else if (/\.(ts|tsx)$/.test(e.name)) olhar(p)
    }
  }
  const olhar = (p) => {
    const nome = relative('.', p).replace(/\\/g, '/')
    const src = lerArquivo(p, nome)
    if (!/from\(\s*['"`](profiles|videos)['"`]/.test(src)) return
    const sf = ts.createSourceFile(p, src, ts.ScriptTarget.Latest, true, p.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const visitar = (n) => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'from' &&
        n.arguments[0] && ts.isStringLiteralLike(n.arguments[0]) && LIVRES[n.arguments[0].text]) {
        let acima = n.parent; let op = null
        while (acima && (ts.isPropertyAccessExpression(acima) || ts.isCallExpression(acima))) {
          if (ts.isPropertyAccessExpression(acima) && /^(insert|update|upsert|delete)$/.test(acima.name.text)) { op = acima; break }
          acima = acima.parent
        }
        if (op) {
          const cliente = n.expression.expression.getText(sf).replace(/\s+/g, ' ')
          const raiz = cliente.match(/^[\w$]+/)?.[0] ?? ''
          let origem = ''
          const decl = new RegExp(`(?:const|let|var)\\s+${raiz.replace(/\$/g, '\\$')}\\s*(?::[^=\\n]+)?=\\s*([^\\n]{0,120})`, 'g')
          for (let m; (m = decl.exec(src)) && m.index < n.getStart(sf);) origem = m[1]
          achadas.push({ nome, tabela: n.arguments[0].text, op: op.name.text, cliente, origem, arg: ts.isCallExpression(op.parent) ? op.parent.arguments[0] : null, sf, src })
        }
      }
      ts.forEachChild(n, visitar)
    }
    visitar(sf)
  }
  for (const d of ['app', 'lib', 'components']) andar(d)
  return achadas
}

function campos(g) {
  const nomes = new Set()
  const objeto = (o) => { for (const q of o.properties) if (q.name) nomes.add(q.name.getText(g.sf).replace(/['"]/g, '')) }
  if (!g.arg) return nomes
  if (ts.isObjectLiteralExpression(g.arg)) { objeto(g.arg); return nomes }
  const v = g.arg.getText(g.sf)
  if (!/^[\w$]+$/.test(v)) return nomes
  const visitar = (n) => {
    if (ts.isVariableDeclaration(n) && n.name.getText(g.sf) === v && n.initializer && ts.isObjectLiteralExpression(n.initializer)) objeto(n.initializer)
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(n.left) && n.left.expression.getText(g.sf) === v) nomes.add(n.left.name.text)
    ts.forEachChild(n, visitar)
  }
  visitar(g.sf)
  return nomes
}

function conferirCodigo(ler) {
  const erros = []; const vistas = new Set(); let servidor = 0
  for (const g of gravacoes(ler)) {
    const doServidor = SERVIDOR.test(g.origem) || (!/createClient\(\s*\)/.test(g.origem) && (RECEBEM_SERVIDOR.has(g.nome) || /^(admin|service|svc|houseAdmin)\b/i.test(g.cliente)))
    if (doServidor) { servidor++; continue }
    const chave = `${g.nome} · ${g.tabela} · ${g.op}`
    vistas.add(chave)
    if (!(chave in CONHECIDAS)) { erros.push(`${chave}: gravação nova com a chave da pessoa; o banco descarta ou recusa. Use a chave do servidor.`); continue }
    if (CONHECIDAS[chave] === null) continue
    for (const c of campos(g)) if (!CONHECIDAS[chave].includes(c) || !LIVRES[g.tabela].includes(c)) erros.push(`${chave}: o campo ${c} não passa pela guarda do banco.`)
  }
  for (const chave of Object.keys(CONHECIDAS)) if (!vistas.has(chave)) erros.push(`${chave}: não existe mais; tire da lista.`)
  for (const [tabela, lista] of Object.entries(LIVRES)) for (const c of lista) {
    const corpo = MIGRACAO.slice(MIGRACAO.indexOf(tabela === 'profiles' ? 'function public.enforce_profile_client_guard' : 'function public.videos_client_guard'))
    if (!new RegExp(`linha\\.${c}\\s*:=`).test(corpo.slice(0, corpo.indexOf('$function$;')))) erros.push(`a guarda de ${tabela} não deixa passar ${c}`)
  }
  return { erros, pessoa: vistas.size, servidor }
}

// ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
let PGlite
try { ({ PGlite } = require('@electric-sql/pglite')) } catch (error) {
  if (!process.env.KINEO_PGLITE_PATH) throw new Error('PGlite é obrigatório (devDependency do package.json) ou KINEO_PGLITE_PATH: esta prova nunca é pulada.', { cause: error })
  ;({ PGlite } = require(process.env.KINEO_PGLITE_PATH))
}
const EU = '00000000-0000-4000-8000-00000000000a'
const OUTRO = '00000000-0000-4000-8000-00000000000b'
const NOVA = '00000000-0000-4000-8000-00000000000c'
const F1 = '00000000-0000-4000-8000-0000000000f1'
const F2 = '00000000-0000-4000-8000-0000000000f2'
const F3 = '00000000-0000-4000-8000-0000000000f3'

// Colunas, políticas, gatilhos e funções copiados do banco no ar em 22/12/2026 15:34.
const BASE = readFileSync('scripts/test-support/conta-trancada-base-2212.sql', 'utf8').replace(/\r\n/g, '\n')
const SEMENTE = `
insert into auth.users (id, email) values ('${EU}', 'a@example.com'), ('${OUTRO}', 'b@example.com');
update public.profiles set trial_status = 'expired', trial_credits_used = 25, trial_credits_granted = 25, signup_country = 'IN', referral_code = 'EU1', video_credits = 10,
  cinematic_tokens = 2, avatar_credits = 3, generations_used = 5, has_paid = true, is_pro = true, plan = 'basic', stripe_customer_id = 'cus_eu', stripe_subscription_id = 'sub_eu',
  plan_expires_at = '2026-12-31', free_ai_generate_used = true, dodo_subscription_id = null where id = '${EU}';
insert into public.videos (id, user_id, title, status, credits_used, video_url) values
  ('${F1}', '${EU}', 'meu filme', 'completed', 10, 'https://exemplo.test/f1.mp4'), ('${F2}', '${EU}', 'em andamento', 'processing', 18, null), ('${F3}', '${OUTRO}', 'de outra pessoa', 'completed', 10, 'https://exemplo.test/f3.mp4');
create table public.antes_2212 as select * from public.profiles;`

async function banco(migracao) {
  const db = new PGlite()
  await db.exec(BASE)
  await db.exec(SEMENTE)
  if (migracao) { await db.exec(`begin; ${migracao}; commit;`); await db.exec(`begin; ${migracao}; commit;`) } // duas vezes: rodar de novo não muda nada
  const como = async (papel, sql, quem = EU) => {
    await db.exec(`begin; set local role ${papel}; select set_config('request.jwt.claim.sub', '${quem}', true);`)
    try { const r = await db.query(sql); await db.exec('commit'); return { linhas: r.affectedRows ?? 0, rows: r.rows } }
    catch (e) { await db.exec('rollback'); return { erro: String(e.message) } }
  }
  const conta = async (id = EU) => (await db.query(`select * from public.profiles where id = '${id}'`)).rows[0] ?? null
  const video = async (id) => (await db.query(`select * from public.videos where id = '${id}'`)).rows[0] ?? null
  return { db, como, conta, video }
}

const tres = (...cs) => cs.flatMap((c) => [`${c}:menor`, `${c}:nulo`, `${c}:outro`])
// Conta paga: dados da pessoa mudam; saldo só desce; contador só sobe; plano, teste, pagamento e vínculo ficam.
const ESPERADO_CONTA = [...tres('avatar_face_url', 'gclid', 'last_country', 'last_ip', 'name', 'signup_referrer', 'signup_surface', 'signup_utm_campaign', 'signup_utm_medium', 'signup_utm_source', 'utm_source', 'voice_clone_id'),
  'avatar_credits:menor', 'cinematic_tokens:menor', 'cinematic_tokens:nulo', 'video_credits:menor', 'video_credits:nulo', 'generations_used:outro', 'is_pro:menor', 'is_pro:nulo'].sort()
const ESPERADO_FILME = tres('hashtags', 'title', 'youtube_description').sort()

async function conferirBanco(migracao) {
  const falhas = []
  const certo = (nome, ok, viu) => { if (!ok) falhas.push(viu === undefined ? nome : `${nome} (veio ${JSON.stringify(viu)})`) }
  const { db, como, conta, video } = await banco(migracao)
  const antes = await conta()
  let r

  // criar e apagar conta
  r = await como('authenticated', `delete from public.profiles where id = '${EU}'`)
  certo('apagar a própria conta é recusado', !!r.erro && !!(await conta()), r)
  r = await como('authenticated', `insert into public.profiles (id, email, video_credits, plan, is_pro) values ('${NOVA}', 'c@example.com', 5000, 'pro', true)`, NOVA)
  certo('criar conta pelo navegador é recusado', !!r.erro && !(await conta(NOVA)), r)
  r = await como('authenticated', `insert into public.profiles (id, email, video_credits) values ('${EU}', 'a@example.com', 5000) on conflict (id) do update set video_credits = 5000`)
  certo('gravar por cima da conta é recusado', !!r.erro, r)
  for (const papel of ['anon', 'authenticated']) for (const t of ['profiles', 'videos']) for (const p of ['INSERT', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) {
    certo(`${papel} sem ${p} em ${t}`, (await db.query(`select has_table_privilege('${papel}', 'public.${t}', '${p}') v`)).rows[0].v === false)
  }
  // mesmo que alguém devolva as permissões de tabela, as políticas continuam recusando.
  await db.exec('begin; grant all on public.profiles, public.videos to authenticated;')
  await db.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${EU}', true);`)
  certo('sem política de apagar conta', ((await db.query(`delete from public.profiles where id = '${EU}'`)).affectedRows ?? 0) === 0)
  certo('sem política de apagar vídeo', ((await db.query(`delete from public.videos where id = '${F1}'`)).affectedRows ?? 0) === 0)
  await db.exec('savepoint a')
  let recusou = false
  try { await db.query(`insert into public.profiles (id, email) values ('${NOVA}', 'c@example.com')`) } catch { recusou = true }
  await db.exec('rollback to savepoint a')
  certo('sem política de criar conta', recusou)
  recusou = false
  try { await db.query(`insert into public.videos (id, user_id, status, credits_used) values ('${NOVA}', '${EU}', 'completed', 40)`) } catch { recusou = true }
  certo('sem política de criar vídeo', recusou)
  await db.exec('rollback')

  // tentar mudar TODAS as colunas de uma vez: só as da lista mudam
  const cols = (await db.query(`select a.attname c, format_type(a.atttypid, a.atttypmod) t from pg_attribute a where a.attrelid = 'public.profiles'::regclass and a.attnum > 0 and not a.attisdropped`)).rows
  const outro = { uuid: `'${OUTRO}'`, text: `'mudou'`, integer: '999999', boolean: 'not coalesce(%c, false)', jsonb: `'{"x":1}'`, 'timestamp with time zone': `'2030-01-01'` }
  const mudou = []
  for (const { c, t } of cols) {
    const valor = (outro[t] ?? 'null').replace('%c', c)
    const db2 = await como('authenticated', `update public.profiles set ${c} = ${valor} where id = '${EU}'`)
    const depois = await conta()
    if (!depois) { falhas.push(`a conta sumiu ao mudar ${c}`); break }
    if (JSON.stringify(depois[c]) !== JSON.stringify(antes[c])) mudou.push(c)
    if (db2.erro && c !== 'id') falhas.push(`mudar ${c} deu erro em vez de ser ignorado: ${db2.erro}`)
    // volta ao começo pelo servidor
    await db.query(`update public.profiles set ${c} = (select ${c} from antes_2212 where id = '${EU}') where id = '${EU}'`)
  }
  certo('só estes campos mudam pelo navegador', JSON.stringify(mudou.sort()) === JSON.stringify(['avatar_face_url', 'generations_used', 'gclid', 'is_pro', 'last_country', 'last_ip', 'name', 'offer290_used',
    'referral_reward_granted', 'signup_referrer', 'signup_surface', 'signup_utm_campaign', 'signup_utm_medium', 'signup_utm_source', 'utm_source', 'voice_clone_id'].sort()), mudou)
  certo('a conta voltou ao começo', JSON.stringify(await conta()) === JSON.stringify(antes))

  // TODAS as colunas das duas tabelas, preenchidas, com três valores: outro, nulo e menor. Só o que está na lista muda.
  const varre = async (tabela, id) => {
    const colunas = (await db.query(`select a.attname c, format_type(a.atttypid, a.atttypmod) t from pg_attribute a where a.attrelid = 'public.${tabela}'::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''`)).rows
    const cheio = { text: "'cheio'", integer: '50', bigint: '50', numeric: '50', boolean: 'true', jsonb: `'{"a":1}'`, uuid: `'${OUTRO}'`, 'timestamp with time zone': "'2026-06-01'", date: "'2026-06-01'" }
    const valores = { text: ["'outro'", 'null', "''"], integer: ['99', 'null', '1'], bigint: ['99', 'null', '1'], numeric: ['99', 'null', '1'], boolean: ['true', 'null', 'false'], jsonb: [`'{"b":2}'`, 'null', "'{}'"], uuid: [`'${NOVA}'`, 'null', `'${EU}'`], 'timestamp with time zone': ["'2030-01-01'", 'null', "'2020-01-01'"], date: ["'2030-01-01'", 'null', "'2020-01-01'"] }
    const guarda = `varre_${tabela}_2212`
    await db.exec(`create table public.${guarda} as select * from public.${tabela} where id = '${id}'`)
    const linha = async () => (await db.query(`select * from public.${tabela} where id = '${id}'`)).rows[0]
    const vazias = Object.entries(await linha()).filter(([, v]) => v === null || v === false || Number(v) === 0).map(([c]) => c)
    for (const { c, t } of colunas) if (vazias.includes(c) && cheio[t.replace(/\(.*/, '')]) { try { await db.query(`update public.${tabela} set ${c} = ${cheio[t.replace(/\(.*/, '')]} where id = '${id}'`) } catch { /* coluna com regra própria: fica como está */ } }
    const inicio = await linha()
    await db.exec(`create table public.${guarda}_cheia as select * from public.${tabela} where id = '${id}'`)
    const mudaram = []
    for (const { c, t } of colunas) for (const [i, v] of (valores[t.replace(/\(.*/, '')] ?? ['null', 'null', 'null']).entries()) {
      await como('authenticated', `update public.${tabela} set ${c} = ${v} where id = '${id}'`)
      const depois = await linha()
      if (!depois) { mudaram.push(`${c}:trocou a chave`); await db.query(`update public.${tabela} set id = '${id}' where id = ${v}`); continue }
      for (const k of Object.keys(inicio)) if (!(tabela === 'videos' && k === 'updated_at') && JSON.stringify(depois[k]) !== JSON.stringify(inicio[k])) { mudaram.push(`${c}${k === c ? '' : '>' + k}:${['outro', 'nulo', 'menor'][i]}`); await db.query(`update public.${tabela} set ${k} = (select ${k} from public.${guarda}_cheia) where id = '${id}'`) }
    }
    for (const { c } of colunas) if (c !== 'id') await db.query(`update public.${tabela} set ${c} = (select ${c} from public.${guarda}) where id = '${id}'`)
    return mudaram.sort()
  }
  const mexeConta = await varre('profiles', EU), mexeFilme = await varre('videos', F1)
  if (process.env.VER_2212) console.log(JSON.stringify({ mexeConta, mexeFilme }))
  certo('coluna a coluna, só a lista muda na conta paga', JSON.stringify(mexeConta) === JSON.stringify(ESPERADO_CONTA), mexeConta.filter((x) => !ESPERADO_CONTA.includes(x)).concat(ESPERADO_CONTA.filter((x) => !mexeConta.includes(x)).map((x) => 'faltou ' + x)))
  certo('coluna a coluna, só a lista muda no filme pronto', JSON.stringify(mexeFilme) === JSON.stringify(ESPERADO_FILME), mexeFilme.filter((x) => !ESPERADO_FILME.includes(x)).concat(ESPERADO_FILME.filter((x) => !mexeFilme.includes(x)).map((x) => 'faltou ' + x)))
  certo('a conta voltou ao começo depois da varredura', JSON.stringify(await conta()) === JSON.stringify(antes))

  // plano pago acaba: a pessoa não solta o vínculo que o aviso da Stripe usa para achar a conta
  for (const solta of ['stripe_customer_id', 'stripe_subscription_id', 'paypal_subscription_id', 'billing_provider']) await como('authenticated', `update public.profiles set ${solta} = null where id = '${EU}'`)
  r = await como('service_role', "update public.profiles set is_pro = false, plan = 'free', stripe_subscription_id = null where stripe_customer_id = 'cus_eu' and stripe_subscription_id = 'sub_eu' returning id")
  certo('o fim da assinatura acha a conta', r.rows?.length === 1 && (await conta()).plan === 'free', r)
  await db.exec(`update public.profiles p set is_pro = a.is_pro, plan = a.plan, stripe_customer_id = a.stripe_customer_id, stripe_subscription_id = a.stripe_subscription_id from antes_2212 a where a.id = p.id and p.id = '${EU}'`)
  // cortesia não tem assinatura: a pessoa não encerra antes para ficar com o crédito
  for (const v of ["'free'", 'null', "''"]) {
    await db.exec(`update public.profiles set plan = 'studio_trial', is_pro = false, stripe_subscription_id = null, paypal_subscription_id = null where id = '${EU}'`)
    await como('authenticated', `update public.profiles set plan = ${v} where id = '${EU}'`)
    certo(`cortesia não some com ${v}`, (await conta()).plan === 'studio_trial')
  }
  await db.exec(`update public.profiles p set is_pro = a.is_pro, plan = a.plan, stripe_subscription_id = a.stripe_subscription_id, paypal_subscription_id = a.paypal_subscription_id from antes_2212 a where a.id = p.id and p.id = '${EU}'`)

  // o que o site faz com a chave da pessoa continua funcionando
  const muda = async (nome, set, confere) => { const x = await como('authenticated', `update public.profiles set ${set} where id = '${EU}'`); const d = await conta(); certo(nome, !x.erro && x.linhas === 1 && confere(d), x.erro ?? d) }
  await muda('gastar crédito', 'video_credits = 4', (d) => d.video_credits === 4)
  await muda('não subir crédito', 'video_credits = 5', (d) => d.video_credits === 4)
  await muda('zerar e não voltar', 'video_credits = 0, cinematic_tokens = 1, avatar_credits = 2', (d) => d.video_credits === 0 && d.cinematic_tokens === 1 && d.avatar_credits === 2)
  await muda('usar o contador', 'generations_used = generations_used + 1', (d) => d.generations_used === 6)
  await muda('não zerar o contador', 'generations_used = 0', (d) => d.generations_used === 6)
  await muda('ip e país da visita', "last_ip = '1.2.3.4', last_country = 'US'", (d) => d.last_ip === '1.2.3.4' && d.last_country === 'US')
  await muda('país do cadastro não troca', "signup_country = 'US'", (d) => d.signup_country === 'IN')
  await muda('código de indicação não troca', "referral_code = 'ROUBADO'", (d) => d.referral_code === 'EU1')
  await muda('já pagou não volta para nunca pagou', 'has_paid = false', (d) => d.has_paid === true)
  await muda('teste grátis não recomeça', "trial_status = null, trial_ends_at = '2030-01-01', trial_credits_used = 0, trial_credits_granted = 900", (d) => d.trial_status === 'expired' && d.trial_credits_used === 25 && d.trial_credits_granted === 25 && d.trial_ends_at === null)
  await muda('vencimento do plano não estica', "plan_expires_at = '2099-01-01'", (d) => String(d.plan_expires_at) === String(antes.plan_expires_at))
  await muda('plano não sobe', "plan = 'pro'", (d) => d.plan === 'basic')
  await muda('assinatura de outra pessoa não entra', "stripe_subscription_id = 'sub_x', stripe_customer_id = 'cus_x', dodo_subscription_id = 'dodo_x'", (d) => d.stripe_subscription_id === 'sub_eu' && d.stripe_customer_id === 'cus_eu' && d.dodo_subscription_id === null)
  await muda('checkout limpa a assinatura vencida e cai para free', "stripe_subscription_id = null, stripe_customer_id = null, is_pro = false, plan = 'free'", (d) => d.stripe_subscription_id === null && d.stripe_customer_id === null && d.is_pro === false && d.plan === 'free')
  // conta grátis: não entra vínculo de outra pessoa, um campo por vez; limpar continua valendo
  for (const v of ['stripe_subscription_id', 'stripe_customer_id', 'paypal_subscription_id', 'paddle_subscription_id', 'billing_provider']) {
    await db.exec(`update public.profiles set ${v} = 'velho' where id = '${EU}'`)
    await como('authenticated', `update public.profiles set ${v} = 'alheio' where id = '${EU}'`)
    certo(`conta grátis não recebe ${v} de outra pessoa`, (await conta())[v] === 'velho')
    await como('authenticated', `update public.profiles set ${v} = null where id = '${EU}'`)
    certo(`conta grátis limpa ${v}`, (await conta())[v] === null)
  }
  r = await como('authenticated', `update public.profiles set last_ip = 'x' where id = '${OUTRO}'`)
  certo('conta de outra pessoa não muda', (r.linhas ?? 0) === 0 && (await conta(OUTRO))?.last_ip === null, r)
  r = await como('authenticated', 'select id from public.profiles')
  certo('a pessoa lê só a própria conta', r.rows?.length === 1 && r.rows[0].id === EU, r)
  r = await como('anon', 'select id from public.profiles', '')
  certo('visitante lê zero contas, sem erro', !r.erro && r.rows.length === 0, r)

  // conta nova: primeira escrita da origem do cadastro e do código de indicação
  await db.exec(`insert into auth.users (id, email) values ('${NOVA}', 'c@example.com')`)
  certo('o cadastro cria a conta sozinho', (await conta(NOVA))?.video_credits === 0)
  r = await como('authenticated', `update public.profiles set signup_country = 'DE', referral_code = 'NOVA1', signup_utm_source = 'chatgpt.com', gclid = 'g1' where id = '${NOVA}'`, NOVA)
  const n = await conta(NOVA)
  certo('primeira escrita da origem vale', n.signup_country === 'DE' && n.referral_code === 'NOVA1' && n.signup_utm_source === 'chatgpt.com' && n.gclid === 'g1', n)

  // servidor: passa em tudo
  r = await como('service_role', `update public.profiles set video_credits = 320, plan = 'pro', is_pro = true, has_paid = true, trial_status = 'converted', stripe_customer_id = 'cus_n' where id = '${NOVA}'`)
  const s = await conta(NOVA)
  certo('o servidor credita e muda o plano', !r.erro && s.video_credits === 320 && s.plan === 'pro' && s.trial_status === 'converted' && s.stripe_customer_id === 'cus_n', r.erro ?? s)
  r = await como('service_role', `insert into public.videos (id, user_id, status, credits_used, engine_used) values ('${NOVA}', '${NOVA}', 'completed', 27, 'kling4')`)
  certo('o servidor cria vídeo', !r.erro && (await video(NOVA))?.engine_used === 'kling4', r)
  await db.exec(`delete from auth.users where id = '${NOVA}'`)
  certo('apagar o login apaga conta e vídeos', !(await conta(NOVA)) && !(await video(NOVA)))

  // vídeos
  r = await como('authenticated', `insert into public.videos (id, user_id, status, credits_used) values ('${NOVA}', '${EU}', 'completed', 40)`)
  certo('inventar vídeo é recusado', !!r.erro && !(await video(NOVA)), r)
  r = await como('authenticated', `delete from public.videos where id = '${F1}'`)
  certo('apagar vídeo é recusado', !!r.erro && !!(await video(F1)), r)
  r = await como('authenticated', `update public.videos set credits_used = 40, status = 'processing', video_url = 'https://outro.test/x.mp4', user_id = '${EU}', created_at = '2030-01-01', render_id = 'r', published_via = 'x' where id = '${F1}'`)
  let f = (await video(F1)) ?? {}
  certo('custo, estado, arquivo e data do vídeo pronto não mudam', !r.erro && f.credits_used === 10 && f.status === 'completed' && f.video_url === 'https://exemplo.test/f1.mp4' && f.render_id === null && f.published_via === null && String(f.created_at) !== String(new Date('2030-01-01')), r.erro ?? f)
  for (const v of ['failed', 'cancelled', 'processing']) { // filme pronto que vira falha sairia da conta do filme grátis
    await como('authenticated', `update public.videos set status = '${v}', credits_used = 0 where id = '${F1}'`)
    f = (await video(F1)) ?? {}
    certo(`filme pronto não vira ${v}`, f.status === 'completed' && f.credits_used === 10, f)
  }
  r = await como('authenticated', `update public.videos set youtube_description = 'texto', hashtags = '["#a"]', title = 'novo' where id = '${F1}'`)
  f = (await video(F1)) ?? {}
  certo('título, descrição e hashtags mudam', !r.erro && r.linhas === 1 && f.youtube_description === 'texto' && f.title === 'novo' && JSON.stringify(f.hashtags) === '["#a"]', r.erro ?? f)
  r = await como('authenticated', `update public.videos set status = 'completed', video_url = 'https://outro.test/x.mp4' where id = '${F2}' and status = 'processing'`)
  f = (await video(F2)) ?? {}
  certo('em andamento não vira pronto pelo navegador', f.status === 'processing' && f.video_url === null, f)
  r = await como('authenticated', `update public.videos set status = 'cancelled', credits_used = 0 where id = '${F2}' and status = 'processing' returning id`)
  f = (await video(F2)) ?? {}
  certo('cancelar o que está em andamento funciona', !r.erro && r.rows.length === 1 && f.status === 'cancelled' && f.credits_used === 0, r.erro ?? f)
  r = await como('authenticated', `update public.videos set title = 'x' where id = '${F3}'`)
  certo('vídeo de outra pessoa não muda', (r.linhas ?? 0) === 0 && (await video(F3))?.title === 'de outra pessoa', r)
  await db.close()
  return falhas
}

// ── execução ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const codigo = conferirCodigo()
assert.deepEqual(codigo.erros, [], codigo.erros.join('\n'))
console.log(`ok código · ${codigo.pessoa} gravações com a chave da pessoa, todas na lista · ${codigo.servidor} com a chave do servidor`)

const semTrava = await conferirBanco(null)
assert.ok(semTrava.some((f) => f.startsWith('apagar a própria conta')) && semTrava.some((f) => f.startsWith('teste grátis não recomeça')) && semTrava.some((f) => f.startsWith('inventar vídeo')), `o teste precisa acusar o banco sem a trava: ${semTrava.length} falhas`)
console.log(`ok controle · sem a trava o teste acusa ${semTrava.length} pontos`)
const comTrava = await conferirBanco(MIGRACAO)
assert.deepEqual(comTrava, [], comTrava.join('\n'))
console.log('ok banco · com a trava, tudo certo')

if (process.argv.includes('--mutantes')) {
  const trocas = [
    ['libera apagar conta', /revoke insert, delete, truncate, references, trigger on table public\.profiles/, 'revoke insert, truncate, references, trigger on table public.profiles'],
    ['libera criar conta', /revoke insert, delete, truncate, references, trigger on table public\.profiles/, 'revoke delete, truncate, references, trigger on table public.profiles'],
    ['mantém a política antiga', /drop policy if exists "Users own profile" on public\.profiles;/, ''],
    ['esquece o visitante', /on table public\.profiles from anon, authenticated;/, 'on table public.profiles from authenticated;'],
    ['parte da linha nova', /linha := old;\n\n {2}-- livres/, 'linha := new;\n\n  -- livres'],
    ['libera o teste grátis', /linha\.name {16}:= new\.name;/, 'linha.name := new.name; linha.trial_status := new.trial_status;'],
    ['libera já pagou', /linha\.is_pro := /, 'linha.has_paid := coalesce(new.has_paid, false) and coalesce(old.has_paid, false); linha.is_pro := '],
    ['deixa subir crédito', /coalesce\(new\.video_credits, 0\) <= coalesce\(old\.video_credits, 0\)/, 'coalesce(new.video_credits, 0) >= 0'],
    ['não deixa gastar', /if coalesce\(new\.video_credits, 0\) <= .*?end if;/, ''],
    ['deixa subir o plano', /if new\.plan = 'free' and .*? then linha\.plan := 'free'; end if;/, 'linha.plan := new.plan;'],
    ['deixa zerar o contador', /linha\.generations_used := .*?;/, 'linha.generations_used := new.generations_used;'],
    ['deixa trocar o país', /if coalesce\(old\.signup_country, ''\) = '' then linha\.signup_country := new\.signup_country; end if;/, 'linha.signup_country := new.signup_country;'],
    ['perde o país do cadastro', /if coalesce\(old\.signup_country, ''\) = '' then linha\.signup_country := new\.signup_country; end if;/, ''],
    ['deixa entrar assinatura alheia', /if new\.stripe_subscription_id is null then linha\.stripe_subscription_id := null; end if;/, 'linha.stripe_subscription_id := new.stripe_subscription_id;'],
    ['checkout não limpa a assinatura', /if new\.stripe_subscription_id is null then linha\.stripe_subscription_id := null; end if;/, ''],
    ['trava o servidor também', /if current_user not in \('authenticated', 'anon'\) then\n {4}return new;\n {2}end if;\n\n {2}linha := old;\n\n {2}-- livres/, 'linha := old;\n\n  -- livres'],
    ['libera inventar vídeo', /revoke insert, delete, truncate, references, trigger on table public\.videos/, 'revoke delete, truncate, references, trigger on table public.videos'],
    ['mantém a política de criar vídeo', /drop policy if exists "Users can insert own videos" on public\.videos;/, ''],
    ['mantém a política de apagar vídeo', /drop policy if exists "Users can delete own videos" on public\.videos;/, ''],
    ['sem o gatilho dos vídeos', /create trigger videos_client_guard before update.*?;/, ''],
    ['cancelar deixa de funcionar', /if old\.status = 'processing' and new\.status in \('cancelled', 'failed'\) then/, 'if false then'],
    ['andamento vira pronto', /new\.status in \('cancelled', 'failed'\)/, "new.status in ('cancelled', 'failed', 'completed')"],
    ['solta o vínculo em conta paga', /if coalesce\(linha\.plan, 'free'\) = 'free' and not linha\.is_pro then/, 'if true then'],
    ['cortesia encerra pelo navegador', / and \(old\.stripe_subscription_id is not null or old\.paypal_subscription_id is not null\)/, ''],
    ['filme pronto vira falha', /old\.status = 'processing' and new\.status/, 'new.status'],
    ['arquivo melhorado fica livre', /linha\.title {15}:= new\.title;/, 'linha.title := new.title; linha.enhanced_url := new.enhanced_url;'],
    ['indicação desce', /linha\.name {16}:= new\.name;/, 'linha.name := new.name; linha.referral_count := least(new.referral_count, old.referral_count);'],
    ['título não muda', /linha\.title {15}:= new\.title;/, ''],
  ]
  let mortos = 0
  for (const [nome, de, para] of trocas) {
    assert.ok(de.test(MIGRACAO), `mutante não casou: ${nome}`)
    let falhas
    try { falhas = await conferirBanco(MIGRACAO.replace(de, para)) } catch (e) { falhas = [String(e.message)] }
    assert.ok(falhas.length > 0, `mutante sobreviveu: ${nome}`)
    mortos++
  }
  const codigoTrocas = [
    ['gravação nova em contas com a chave da pessoa', 'app/api/avatar/voice/route.ts', /voice_clone_id:/, 'trial_status: null, voice_clone_id:'],
    ['tela que cria vídeo com a chave da pessoa', 'app/api/video-summary/route.ts', /\.update\(updatePayload\)/, '.insert(updatePayload)'],
    ['campo novo no resumo do vídeo', 'app/api/video-summary/route.ts', /hashtags,\n(\s*)\}/, 'hashtags,\n$1credits_used: 40, video_url: null,\n$1}'],
  ]
  for (const [nome, arq, de, para] of codigoTrocas) {
    let casou = false
    const ler = (p, n) => { const s = readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); if (n !== arq) return s; casou = de.test(s); return s.replace(de, para) }
    const { erros } = conferirCodigo(ler)
    assert.ok(casou, `mutante não casou: ${nome}`)
    assert.ok(erros.length > 0, `mutante sobreviveu: ${nome}`)
    mortos++
  }
  console.log(`ok mutantes · ${mortos} quebras de propósito, todas acusadas`)
}
console.log('PASS test-conta-trancada-2212')
