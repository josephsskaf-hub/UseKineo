// KINEO-PAIS-NA-VISITA-0312 — guardião do país da visita no pouso (`landing_session_started`).
// Roda com: npx tsx scripts/test-pais-na-visita-0312.mjs   (sem rede e sem banco: o fetch do Supabase é interceptado)
//
// O QUE ELE PROVA EXECUTANDO A ROTA DE VERDADE (app/api/events/route.ts → POST):
//   · cabeçalho x-vercel-ip-country válido grava country + country_free_film pela lista do filme grátis (US/BR → true, IN → false);
//   · ausente, 'XX', 'T1', vazio e lixo = os dois campos AUSENTES (nada de lixo); minúsculo é normalizado pela régua existente;
//   · o country / country_free_film mandado pelo NAVEGADOR é apagado no pouso (o cliente não escolhe o país);
//   · todos os OUTROS campos da linha (nome, caminho, sessão, ip_hash, is_bot, campos do cliente) são idênticos aos da rota
//     da base b3bb49596 (executada lado a lado), e eventos que não são o pouso ficam byte a byte iguais;
//   · a lista copiada na consulta SQL docs/semana-3/FLUXO-CONSULTA-POR-PAIS-0312.sql é a mesma de PAISES_FILME_GRATIS;
//   · pelo menos 8 mutantes morrem (cada mutante prova que foi escrito antes de contar).
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = 'b3bb49596'
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n')
const ROUTE = read('app/api/events/route.ts')
const HELPER = read('lib/growth/paisDaVisita.ts')
const SQL = read('docs/semana-3/FLUXO-CONSULTA-POR-PAIS-0312.sql')
const ROUTE_BASE = execFileSync('git', ['show', `${BASE}:app/api/events/route.ts`], { cwd: root, encoding: 'utf8' }).replace(/\r\n/g, '\n')

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://stub-pais-na-visita.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'stub-service-key'
delete process.env.VERCEL_ENV

// ── intercepta o insert do Supabase ──
let captured = []
globalThis.fetch = async (url, init) => {
  const u = String(url)
  if (u.startsWith(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    if (init?.body) captured.push(JSON.parse(init.body))
    return new Response('[]', { status: 201, headers: { 'content-type': 'application/json' } })
  }
  throw new Error(`rede bloqueada no guardião: ${u}`)
}

const { NextRequest } = await import('next/server')

let seq = 0
const temporarios = []
async function carregarRota(routeSrc, helperSrc) {
  seq += 1
  const tag = `${process.pid}_${seq}`
  let src = routeSrc
  if (helperSrc !== null) {
    const helperFile = `lib/growth/__tmp_paisDaVisita_${tag}.ts`
    writeFileSync(join(root, helperFile), helperSrc)
    temporarios.push(helperFile)
    src = src.replace("from '@/lib/growth/paisDaVisita'", `from '@/lib/growth/__tmp_paisDaVisita_${tag}'`)
  }
  const routeFile = `app/api/events/__tmp_route_${tag}.ts`
  writeFileSync(join(root, routeFile), src)
  temporarios.push(routeFile)
  return import(pathToFileURL(join(root, routeFile)).href)
}

async function postar(mod, { name, metadata, country, ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36' }) {
  const headers = new Headers({ 'content-type': 'application/json', 'user-agent': ua, 'x-forwarded-for': '203.0.113.7' })
  if (country !== undefined) headers.set('x-vercel-ip-country', country)
  const req = new NextRequest('https://www.usekineo.com/api/events', {
    method: 'POST', headers, body: JSON.stringify({ name, metadata, path: '/free-ai-shorts/history', session_id: 'sess-0312' }),
  })
  captured = []
  const res = await mod.POST(req)
  const json = await res.json()
  return { json, row: captured[0] ?? null }
}

const CLIENTE = {
  device: 'desktop', referrer_host: 'chatgpt.com', utm_source: null, surface: null, source: 'chatgpt.com',
  source_known: true, source_inferred: false,
}
const sem = (m, ...ks) => { const c = { ...m }; for (const k of ks) delete c[k]; return c }
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Cenários: devolvem lista de [rótulo, ok]
async function contrato(routeSrc, helperSrc, sqlSrc) {
  const out = []
  const t = (l, c) => out.push([l, Boolean(c)])
  const mod = await carregarRota(routeSrc, helperSrc)
  const base = await carregarRota(ROUTE_BASE, null)
  const pouso = 'landing_session_started'

  for (const [hdr, pais, livre] of [['US', 'US', true], ['IN', 'IN', false], ['BR', 'BR', true], ['us', 'US', true], ['DE', 'DE', true], ['NG', 'NG', false]]) {
    const { row, json } = await postar(mod, { name: pouso, metadata: { ...CLIENTE }, country: hdr })
    t(`${hdr}: gravou (stored=true)`, json.stored === true && row)
    t(`${hdr}: country = ${pais}`, row?.metadata?.country === pais)
    t(`${hdr}: country_free_film = ${livre}`, row?.metadata?.country_free_film === livre)
  }
  for (const hdr of [undefined, 'XX', 'T1', '', 'USA', '1!', 'zz9', 'ß', "US';drop table events;--", 'US, BR']) {
    const { row } = await postar(mod, { name: pouso, metadata: { ...CLIENTE, country: 'US', country_free_film: true }, country: hdr })
    t(`cabeçalho ${JSON.stringify(hdr)}: sem country`, row && !('country' in row.metadata))
    t(`cabeçalho ${JSON.stringify(hdr)}: sem country_free_film`, row && !('country_free_film' in row.metadata))
  }
  {
    const { row } = await postar(mod, { name: pouso, metadata: { ...CLIENTE, country: 'IN', country_free_film: true }, country: 'US' })
    t('cliente manda IN/true, servidor vê US: vale US', row?.metadata?.country === 'US' && row?.metadata?.country_free_film === true)
    const { row: r2 } = await postar(mod, { name: pouso, metadata: { ...CLIENTE, country: 'US', country_free_film: true }, country: 'IN' })
    t('cliente manda US/true, servidor vê IN: vale IN/false', r2?.metadata?.country === 'IN' && r2?.metadata?.country_free_film === false)
  }
  for (const name of ['home_plans_button_shown','home_plans_button_clicked']) {
    const { row } = await postar(mod, { name, metadata: { country: 'US' }, country: 'IN' })
    t(name + ': país de exposição vem do servidor', row?.metadata?.country === 'IN')
  }
  // Os outros campos idênticos aos da rota da base (mesma requisição, lado a lado).
  for (const [ua, hdr] of [[undefined, 'US'], ['Googlebot/2.1 (+http://www.google.com/bot.html)', 'IN'], ['', undefined]]) {
    const meta = { ...CLIENTE, country: 'FR', country_free_film: false, extra: 'x' }
    const novo = await postar(mod, { name: pouso, metadata: meta, country: hdr, ua })
    const velho = await postar(base, { name: pouso, metadata: meta, country: hdr, ua })
    t(`pouso ua=${JSON.stringify(ua)}: linha igual à base fora de country/country_free_film`,
      novo.row && velho.row && igual(sem(novo.row, 'metadata'), sem(velho.row, 'metadata')) &&
      igual(sem(novo.row.metadata, 'country', 'country_free_film'), sem(velho.row.metadata, 'country', 'country_free_film')))
    t(`pouso ua=${JSON.stringify(ua)}: is_bot e ip_hash presentes e iguais à base`,
      novo.row?.metadata?.is_bot === velho.row?.metadata?.is_bot && typeof novo.row?.metadata?.ip_hash === 'string' &&
      novo.row.metadata.ip_hash === velho.row.metadata.ip_hash)
  }
  // Evento que não é o pouso: idêntico à base, inclusive um country do próprio cliente.
  for (const nome of ['homepage_view', 'organic_cta_clicked', 'pricing_currency_resolved']) {
    const meta = { country: 'IN', currency: 'usd', card: 'x' }
    const novo = await postar(mod, { name: nome, metadata: meta, country: 'US' })
    const velho = await postar(base, { name: nome, metadata: meta, country: 'US' })
    t(`${nome}: linha byte a byte igual à base`, novo.row && igual(novo.row, velho.row))
  }
  // A lista da consulta SQL = PAISES_FILME_GRATIS.
  const { PAISES_FILME_GRATIS } = await import(pathToFileURL(join(root, 'lib/freeFilmPolicy.ts')).href)
  const blocos = [...sqlSrc.matchAll(/array\[([^\]]*)\]::text\[\]/g)].map((m) => [...m[1].matchAll(/'([A-Z]{2})'/g)].map((x) => x[1]))
  const lista = [...PAISES_FILME_GRATIS].sort().join(',')
  t('SQL: duas cópias da lista', blocos.length === 2)
  t('SQL: as duas cópias = PAISES_FILME_GRATIS', blocos.length === 2 && blocos.every((b) => [...b].sort().join(',') === lista))
  t('SQL: visitas lidas pelo campo do servidor', /metadata->>'country_free_film' = 'true'/.test(sqlSrc) && /is_bot/.test(sqlSrc))
  t('SQL: fuso America/Sao_Paulo', (sqlSrc.match(/at time zone 'America\/Sao_Paulo'/g) ?? []).length >= 4)
  return out
}

let pass = 0
let fail = 0
const check = (l, c) => { if (c) pass += 1; else { fail += 1; console.error(`  ✗ ${l}`) } }

try {
  console.log('── contrato (rota executada) ──')
  for (const [l, ok] of await contrato(ROUTE, HELPER, SQL)) check(l, ok)

  console.log('── mutantes ──')
  const mutantes = [
    ['helper', 'não apaga o country do cliente', (s) => s.replace('  delete metadata.country\n', '')],
    ['helper', 'não apaga o country_free_film do cliente', (s) => s.replace('  delete metadata.country_free_film\n', '')],
    ['helper', 'lê o cabeçalho cru, sem a régua (grava XX/T1/lixo)', (s) => s.replace('const pais = paisDoRequest(headers)', "const pais = headers?.get('x-vercel-ip-country') ?? null")],
    ['helper', 'country_free_film sempre true', (s) => s.replace('metadata.country_free_film = paisDaListaConfirmado(pais) !== null', 'metadata.country_free_film = true')],
    ['helper', 'country_free_film invertido', (s) => s.replace('paisDaListaConfirmado(pais) !== null', 'paisDaListaConfirmado(pais) === null')],
    ['helper', 'grava country_free_film=false com país desconhecido', (s) => s.replace('  if (pais === null) return\n', '  if (pais === null) { metadata.country_free_film = false; return }\n')],
    ['helper', 'sem o filtro do valor cru (ß vira SS)', (s) => s.replace("  if (typeof bruto !== 'string' || !/^[A-Za-z]{2}$/.test(bruto.trim())) return\n", '')],
    ['helper', 'nome do pouso errado', (s) => s.replace("export const EVENTO_POUSO = 'landing_session_started'", "export const EVENTO_POUSO = 'landing_session_start'")],
    ['route', 'carimba todo evento, não só o pouso', (s) => s.replace('    if (name === EVENTO_POUSO || name === "home_plans_button_shown" || name === "home_plans_button_clicked") carimbarPaisDaVisita(stampedMetadata, req.headers)', '    carimbarPaisDaVisita(stampedMetadata, req.headers)')],
    ['route', 'carimba o metadata do cliente (depois do spread: o do cliente sobrevive)', (s) => s.replace('carimbarPaisDaVisita(stampedMetadata, req.headers)', 'carimbarPaisDaVisita(metadata, req.headers)')],
    ['route', 'chamada removida', (s) => s.replace('    if (name === EVENTO_POUSO || name === "home_plans_button_shown" || name === "home_plans_button_clicked") carimbarPaisDaVisita(stampedMetadata, req.headers)\n', '')],
    ['route', 'carimbo quebra o is_bot (outro campo muda)', (s) => s.replace('      is_bot: isLikelyBot(uaHeader),', '      is_bot: false,')],
    ['sql', 'lista da consulta perde um país', (s) => s.replace("'BR','AR','ZA','TR','MX','MY','PR']", "'BR','AR','ZA','TR','MX','MY']")],
  ]
  let mortos = 0
  for (const [alvo, label, mutar] of mutantes) {
    const orig = alvo === 'helper' ? HELPER : alvo === 'route' ? ROUTE : SQL
    const mutado = mutar(orig)
    if (mutado === orig) { check(`mutante NÃO foi escrito (âncora não casou): ${label}`, false); continue }
    const res = await contrato(alvo === 'route' ? mutado : ROUTE, alvo === 'helper' ? mutado : HELPER, alvo === 'sql' ? mutado : SQL)
    const morreu = res.some(([, ok]) => !ok)
    if (morreu) mortos += 1
    check(`mutante morre: ${label}`, morreu)
  }
  check(`pelo menos 8 mutantes mortos (${mortos})`, mortos >= 8)
} catch (e) {
  fail += 1
  console.error('  ✗ erro inesperado:', e)
} finally {
  for (const f of temporarios) { try { rmSync(join(root, f), { force: true }) } catch {} }
}

console.log(`\n${fail === 0 ? '✅' : '❌'} ${pass} verificações passaram, ${fail} falharam`)
process.exit(fail === 0 ? 0 : 1)
