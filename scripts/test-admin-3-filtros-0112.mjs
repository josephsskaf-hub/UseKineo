// KINEO-ADMIN-3-FILTROS-0112 [ordem do dono 01/12 23:04, liberada pela CEO] — guardião sem rede do card de 3 colunas acima do MRR
// na tela inicial do /admin. Confere com dados falsos as 3 definições (lib/admin/tresFiltros0112.ts):
//   F1 ativação: conta externa → vídeo completed criado até 24 h depois da conta; só contas com as 24 h fechadas; interna fora.
//   F2 qualidade do 1º filme: 1º vídeo concluído da conta, se for filme, com nota do Gemini (produto filme, fonte gemini),
//      janela pela hora da nota (updated_at); média e % ≥ 8.
//   F3 conversão: base = 1º vídeo concluído na janela; conta só quem pagou DEPOIS do 1º filme; quem pagava antes fica fora.
// E a montagem: o servidor calcula (computeCeoData), a página passa ao monitor DEPOIS da porta do admin, o card fica antes do MRR,
// o componente não busca nada sozinho, e uma coluna por linha em telas estreitas. Mutantes ficam vermelhos.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
let falhas = 0
const checa = (n, c) => { console.log((c ? '  ok  ' : '  FALHA ') + n); if (!c) falhas++ }
const lf = (s) => s.replace(/\r\n/g, '\n')
const rd = (f) => lf(fs.readFileSync(f, 'utf8'))
const ARQ = 'lib/admin/tresFiltros0112.ts'
const carrega = (troca) => createOfflineLoader(troca ? { source: (rel, t) => (rel === ARQ ? troca(t) : t) } : {})(ARQ)
const T = carrega()

const H = 3600_000, D = 24 * H
const AGORA = Date.parse('2026-12-02T03:00:00Z') // 00:00 de 02/12 em Brasília
const iso = (ms) => new Date(ms).toISOString()
const antes = (h) => iso(AGORA - h * H)

// ── Mundo falso ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Contas (idade em horas). a* = ativação, c* = conversão, q* = qualidade.
const perfis = [
  { id: 'a1', email: 'a1@cliente.com', created_at: antes(48) },   // filme em 3 h → ativada
  { id: 'a2', email: 'a2@cliente.com', created_at: antes(72) },   // filme em 30 h → NÃO ativada (passou das 24 h)
  { id: 'a3', email: 'a3@cliente.com', created_at: antes(100) },  // só vídeo failed em 1 h → NÃO ativada
  { id: 'a4', email: 'a4@cliente.com', created_at: antes(150) },  // nenhum vídeo
  { id: 'a5', email: 'josephsskaf+x@gmail.com', created_at: antes(50) }, // INTERNA com filme em 1 h → fora de tudo
  { id: 'a6', email: 'a6@cliente.com', created_at: antes(10) },   // 10 h de vida: 24 h não fecharam → fora da coorte
  { id: 'a7', email: 'a7@cliente.com', created_at: antes(8 * 24 + 5) }, // 8 dias e 5 h: fora da coorte de 7 dias, dentro da de 30
  { id: 'a8', email: 'a8@cliente.com', created_at: antes(24 * 20) }, // 20 dias, filme em 2 h → ativada só nos 30 dias
  { id: 'c1', email: 'c1@cliente.com', created_at: antes(24 * 40) }, // conta velha; 1º filme há 3 dias; pagou há 1 dia → CONVERTEU
  { id: 'c2', email: 'c2@cliente.com', created_at: antes(24 * 40) }, // pagou há 10 dias, 1º filme há 2 dias → JÁ PAGAVA, não conta
  { id: 'c3', email: 'c3@cliente.com', created_at: antes(24 * 40) }, // 1º filme há 4 dias, nunca pagou
  { id: 'c4', email: 'test-c4@cliente.com', created_at: antes(24 * 40) }, // INTERNA (test%) que pagou depois do filme → fora
  { id: 'c5', email: 'c5@cliente.com', created_at: antes(24 * 40) }, // 1º filme há 12 dias, pagou há 1 dia → só nos 30 dias
]
const v = (user_id, hAtras, o = {}) => ({ user_id, created_at: antes(hAtras), status: o.status ?? 'completed', quality_mode: o.qm ?? 'cinematic_ai', video_url: o.url ?? `https://v/${user_id}-${hAtras}` })
const videos = [
  v('a1', 45, { url: 'L-a1' }),
  v('a2', 42),
  v('a3', 99, { status: 'failed' }),
  v('a5', 49, { url: 'L-a5' }),
  v('a6', 9),
  v('a7', 8 * 24 + 4),
  v('a8', 24 * 20 - 2),
  v('c1', 72, { url: 'L-c1' }), v('c1', 30, { url: 'L-c1-b' }),
  v('c2', 48, { url: 'L-c2', qm: 'clip' }), // 1º vídeo é CLIPE → não entra na qualidade
  v('c2', 20, { url: 'L-c2-b' }),           // 2º vídeo é filme com nota 10 → não é o 1º, não entra
  v('c3', 96, { url: 'L-c3' }),
  v('c4', 60, { url: 'L-c4' }),
  v('c5', 24 * 12, { url: 'L-c5' }),
]
const nota = (link, n, hAtras, o = {}) => ({ link, nota: n, produto: o.produto ?? 'filme', fonte: o.fonte === undefined ? 'gemini' : o.fonte, updated_at: antes(hAtras) })
const notas = [
  nota('L-a1', 9, 40),                         // 1º filme, nota na janela de 7 dias
  nota('L-c1', 8, 60, { fonte: 'gemini' }),    // 1º filme, revisor Gemini, nota EXATAMENTE 8 (≥ 8 conta)
  nota('L-c2', 3, 30),                         // link do CLIPE (1º vídeo de c2) com nota marcada filme → fora pelo quality_mode
  nota('L-c3', '7.5', 24 * 10),                // 1º filme, nota de 10 dias → só nos 30 dias
  nota('L-a5', 10, 40),                        // conta interna → fora
  nota('L-c1-b', 10, 20),                      // 2º filme → fora
  nota('L-c2-b', 10, 10),                      // 2º vídeo da conta (o 1º é clipe) → fora
  nota('https://v/a2-42', 3, 30, { fonte: 'revisor' }), nota('https://v/a2-42', 3, 29, { fonte: null }), // revisor antigo → fora
  nota('L-c4', 2, 50, { fonte: 'auto' }),      // nota automática → fora (e a conta é interna)
  nota('https://v/a2-42', 3, 30, { fonte: 'auto' }), // automática de conta externa → fora
  nota('https://v/a7-196', 8, 24 * 6, { produto: 'clipe' }), // produto clipe → fora
]
const ev = (user_id, hAtras, name = 'payment_success') => ({ user_id, name, created_at: antes(hAtras) })
const eventos = [
  ev('c1', 24), ev('c1', 23),
  ev('c2', 240), ev('c2', 24),
  ev('c4', 30),
  ev('c5', 24),
  ev('c3', 10, 'subscription_invoice_paid'), // não é payment_success → não conta
]
const DADOS = { perfis, videos, notas, eventos }
const r = T.calcularTresFiltros(DADOS, AGORA)
const [s, m] = r.janelas

console.log('── F1 ativação (conta → 1º filme em 24 h)')
checa('janelas de 7 e 30 dias', s.dias === 7 && m.dias === 30)
checa('metas: 40%, nota 8, conversão 6–8%', r.metas.ativacaoPct === 40 && r.metas.nota === 8 && r.metas.conversaoMinPct === 6 && r.metas.conversaoMaxPct === 8)
checa('7 dias: 1/4 (a1 sim; a2 passou das 24 h; a3 só failed; a4 sem vídeo; a5 interna; a6 sem 24 h fechadas; a7 velha)', s.ativacao.x === 1 && s.ativacao.y === 4 && s.ativacao.pct === 25)
checa('30 dias: a7 e a8 entram (as duas ativadas); c* com 40 dias fora → 3/6', m.ativacao.x === 3 && m.ativacao.y === 6 && m.ativacao.pct === 50)

console.log('── F2 qualidade do 1º filme (nota do Gemini)')
checa('7 dias: só a1 (9) e c1 (8, Gemini) → 2 notas, média 8,5, 2 ≥ 8 (100%)', s.qualidade.notas === 2 && s.qualidade.media === 8.5 && s.qualidade.oitoOuMais === 2 && s.qualidade.pct === 100)
checa('30 dias: + c3 (7,5 em texto) → 3 notas, média 8,2, 2 ≥ 8', m.qualidade.notas === 3 && m.qualidade.media === 8.2 && m.qualidade.oitoOuMais === 2)
checa('sem nota: média nula, não zero', T.calcularTresFiltros({ ...DADOS, notas: [] }, AGORA).janelas[0].qualidade.media === null)

console.log('── F3 conversão (1º filme → pagante)')
// 1º filme nos 7 dias: a1, a2, a5(int), a6, c1, c2, c3, c4(int) → externos a1, a2, a6, c1, c2, c3 = 6
checa('7 dias: base 5 (internas e pagantes anteriores fora), 1 converteu (c1), c2 já pagava antes e não conta', s.conversao.y === 5 && s.conversao.x === 1 && s.conversao.jaPagavamAntes === 1)
checa('30 dias: + a7, a8, c5 → base 8; c5 pagou depois → 2', m.conversao.y === 8 && m.conversao.x === 2)
checa('subscription_invoice_paid não é conversão (c3 segue fora)', s.conversao.x === 1)
checa('pagamento no MESMO instante do 1º filme conta como "já pagava"', T.calcularTresFiltros({ ...DADOS, eventos: [ev('c3', 96)] }, AGORA).janelas[0].conversao.x === 0)
checa('empate sai da base', T.calcularTresFiltros({ ...DADOS, eventos: [ev('c3', 96)] }, AGORA).janelas[0].conversao.y === 5)
checa('bloqueio exclui a nota, sem alterar o funil comercial', T.calcularTresFiltros({ ...DADOS, bloqueados:new Set(['a1']) }, AGORA).janelas[0].qualidade.media === 8)
const outage = T.calcularTresFiltros({ ...DADOS, bloqueados:null }, AGORA)
checa('falha de verificação preserva pagamentos sem dar nota falsa', outage.verificacaoPendente && outage.janelas[0].qualidade.media === null && outage.janelas[0].conversao.x === 1)
checa('fração com base vazia não divide por zero', T.fracao(0, 0).pct === null && T.fracao(2, 162).pct === 1.2)

console.log('── mutantes')
const mut = (nome, de, para, morde) => {
  const fonte = rd(ARQ)
  if (fonte.split(de).length !== 2) { checa(`mutante "${nome}": âncora existe uma vez`, false); return }
  let r2
  try { r2 = carrega((t) => t.replace(de, para)).calcularTresFiltros(DADOS, AGORA) } catch { r2 = null }
  checa(`mutante "${nome}" fica vermelho`, r2 === null || morde(r2))
}
mut('conta interna entra', 'dados.perfis.filter((p) => !isInternalEmail(p.email))', 'dados.perfis', (x) => x.janelas[0].ativacao.y !== 4 || x.janelas[0].conversao.y !== 5)
mut('quem pagou antes do filme conta', 'if (pg !== undefined && pg <= f.t)', 'if (false)', (x) => x.janelas[0].conversao.x !== 1)
mut('pagamento por último em vez do 1º', 'if (atual === undefined || t < atual) primeiroPagamento', 'if (atual === undefined || t > atual) primeiroPagamento', (x) => x.janelas[0].conversao.x !== 1)
mut('ativação sem o limite de 24 h', '.some((t) => t <= c + DIA_MS)', '.some((t) => t >= 0)', (x) => x.janelas[0].ativacao.x !== 1)
mut('coorte com conta de menos de 24 h', 'const fimCoorte = agora - DIA_MS', 'const fimCoorte = agora', (x) => x.janelas[0].ativacao.y !== 4)
mut('vídeo failed conta', "v.status !== 'completed'", 'false', (x) => x.janelas[0].ativacao.x !== 1)
mut('nota de outra fonte conta', "n.fonte !== 'gemini'", "n.fonte === 'auto'", (x) => x.janelas[0].qualidade.notas !== 2)
mut('último vídeo no lugar do 1º', 'if (!atual || t < atual.t) primeiro.set', 'if (!atual || t > atual.t) primeiro.set', (x) => x.janelas[0].qualidade.notas !== 2 || x.janelas[0].qualidade.media !== 8.5)
mut('clipe vale como filme', '/^cinematic/i.test', '/./.test', (x) => x.janelas[0].qualidade.notas !== 2 || x.janelas[1].qualidade.notas !== 3)
mut('nota ≥ 8 vira > 8', 'notas.filter((n) => n >= NOTA_BOA)', 'notas.filter((n) => n > NOTA_BOA)', (x) => x.janelas[0].qualidade.oitoOuMais !== 2)
mut('meta de ativação 30%', 'export const META_ATIVACAO_PCT = 40', 'export const META_ATIVACAO_PCT = 30', (x) => x.metas.ativacaoPct !== 40)

console.log('── montagem (servidor, porta, posição, tela estreita)')
const compute = rd('app/api/admin/ceo/compute.ts')
const page = rd('app/admin/completo/page.tsx')
const monitor = rd('components/admin/FilmMonitor.tsx')
const comp = rd('components/admin/TresFiltros.tsx')
const css = rd('components/admin/tres-filtros.css')
const rota = rd('app/api/admin/ceo/route.ts')
checa('computeCeoData calcula o card com os perfis crus (a conta tira as internas) e o mesmo "now"', compute.includes('tresFiltros: calcularTresFiltros({ perfis: profiles, videos, notas: filmNotes, bloqueados, eventos: confirmedFirstPayments }, now),') && compute.includes('confirmedFirstPayments = firstPaidSubscriptions(paidEvents.flatMap'))
checa('videos lidos com status, quality_mode e video_url', compute.includes("'user_id, created_at, status, quality_mode, video_url'"))
checa('notas lidas de film_review_notes só de filme, ordenadas por link', /from\('film_review_notes'\)\.select\('link, nota, produto, fonte, updated_at'\)\.eq\('produto', 'filme'\)/.test(compute) && compute.includes("table: 'film_review_notes', key: 'link'"))
checa('payment_success vem nos eventos de MRR já lidos', /MRR_PAID_EVENT_NAMES = \[[^\]]*'payment_success'/.test(rd('app/api/admin/_shared/mrr.ts')))
const porta = page.indexOf('if (!user || !isAdminEmail(email))'), calc = page.indexOf('await computeCeoData()'), passa = page.indexOf('filtros={data?.tresFiltros ?? null}')
checa('página: porta do admin antes do cálculo, e o card recebe os números do servidor', porta > 0 && calc > porta && passa > calc)
checa('rota JSON mantém a porta (403 fora do admin)', rota.includes("if (!user || !isAdminEmail(user.email)) {\n      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })"))
const card = monitor.indexOf('<TresFiltros dados={filtros} />'), mrr = monitor.indexOf('<div className="fm-kpis"'), titulo = monitor.indexOf('<header className="fm-title">')
const growth = rd('components/admin/GrowthNumbers.tsx')
checa('metas do funil e da semana ao final, depois das curvas e dos filmes',
  titulo > 0 && mrr > titulo && card > monitor.indexOf('<div className="fm-monitor">') &&
  monitor.includes('>{report}</GrowthNumbers>') &&
  /<GrowthView days=[\s\S]+?\/>\s*\{children\}\s*<Goals days=/.test(growth))
checa('componente não busca nada sozinho (sem fetch, sem efeito, sem "use client")', !/fetch\(|useEffect|useState|'use client'/.test(comp))
checa('uma coluna por linha em tela estreita; 3 colunas no desktop', css.includes('grid-template-columns:repeat(3,minmax(0,1fr))') && /@media\(max-width:720px\)\{\.tf-card\{grid-template-columns:1fr\}/.test(css))
checa('só tokens do admin (sem cor solta fora de fallback)', !/(?<!,)#[0-9a-f]{3,6}\b/i.test(css.replace(/var\(--[a-z]+,#[0-9a-f]{3,8}\)/gi, '')))

console.log('── o que a tela escreve (render real)')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
function carregaTsx(file, mocks) {
  const fonte = rd(file).replace(/^import '\.\/tres-filtros\.css'\n/m, '')
  const { outputText } = ts.transpileModule(fonte, { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } })
  const exports = {}
  Function('require', 'exports', outputText)((k) => (k in mocks ? mocks[k] : require(k)), exports)
  return exports.default
}
const Card = carregaTsx('components/admin/TresFiltros.tsx', {})
const html = renderToStaticMarkup(React.createElement(Card, { dados: r })).replace(/<!-- -->/g, '')
checa('rótulo 1 diz o que mede', html.includes('Ativação · conta → 1º filme em 24 h') && html.includes('1/4 contas novas com filme pronto até 24 h depois do cadastro') && html.includes('sem contas internas'))
checa('rótulo 2 diz o que mede', html.includes('Qualidade do 1º filme · nota do Gemini') && html.includes('2/2 notas ≥ 8 (100%)') && html.includes('<b>8,5</b>') && html.includes('média 8,2'))
checa('rótulo 3 diz o que mede', html.includes('Conversão · 1º filme → pagante') && html.includes('1/5 pagaram depois do 1º filme pronto') && html.includes('pagamentos anteriores ou simultâneos excluídos (1)'))
checa('30 dias embaixo nas 3 colunas', (html.match(/30 dias:/g) || []).length === 3 && html.includes('30 dias: 50% (3/6)') && html.includes('30 dias: 25% (2/8)'))
checa('metas à vista', html.includes('meta 40%') && html.includes('meta ≥ 8') && html.includes('meta 6–8%'))
checa('sem dados, sem card (nunca número inventado)', renderToStaticMarkup(React.createElement(Card, { dados: null })) === '')

console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo verde')
process.exit(falhas ? 1 : 0)
