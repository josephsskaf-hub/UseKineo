// PRIMEIRO-PAGO-2612 — o primeiro filme de cada cliente novo: qual é, quanto a pessoa esperou, a nota e o que ela fez com ele.
// Roda o código real contra linhas inventadas. Sem rede, sem chave, sem dado de cliente.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const puro = v => JSON.parse(JSON.stringify(v)), ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const AGORA = Date.parse('2026-12-26T22:00:00-03:00'), MIN = 60_000, ha = (min, seg = 0) => new Date(AGORA - min * MIN + seg * 1000).toISOString()
const PRI = 'lib/admin/painel/primeiroPago.ts', LEI = 'lib/admin/painel/leitura.ts', TEL = 'components/admin/painel/Painel.tsx', LIN = 'components/admin/painel/PrimeiroPago.tsx'

async function provar(trocas = {}) {
  const erros = [], igual = (a, b, nome) => { try { assert.deepEqual(puro(a), puro(b)) } catch { erros.push(nome) } }
  const fonte = (arquivo, texto) => trocas[arquivo] ?? texto
  const { montarPrimeiros, SINAIS_DO_PRIMEIRO } = createOfflineLoader({ source: fonte })(PRI)
  const ana = { id: 'ana', email: 'ana@exemplo.test', pais: 'CO', plano: 'Starter', pagou: Date.parse(ha(83)) }, capa = { titulo: 'O leão', em: Date.parse(ha(69)), segundos: 57, nota: 6, capa: null }
  const s = (name, min, user_id = 'ana', seg = 0) => ({ user_id, name, created_at: ha(min, seg) }), f = (min, user_id = 'ana') => ({ user_id, created_at: ha(min) })
  const um = (sinais, filmes = [f(69)], extra = {}) => montarPrimeiros(AGORA, { clientes: [ana], filmes, primeiro: new Map([['ana', capa]]), sinais, ...extra })[0]

  // a história inteira: pediu, esperou, viu, quis outro e faltou crédito
  let c = um([s('studio_simple_generate_clicked', 76, 'ana', 20), s('analyze_idea_clicked', 75), s('premiere_ready_seen', 66), s('wall_before_script', 67), s('studio_simple_generate_clicked', 67)])
  igual([c.pais, c.compra, c.plano, c.filme, c.esperou, c.viu, c.baixou, c.falhou, c.depois], ['Colômbia', false, 'Starter', capa, 7, true, false, false, 'faltou crédito'], 'a história inteira do primeiro filme')
  // o pedido de antes de pagar não conta na espera, e o filme de antes de pagar não é o primeiro pago
  c = um([s('studio_simple_generate_clicked', 95), s('video_downloaded', 90)], [f(92), f(69)])
  igual([c.filme?.em, c.esperou, c.viu, c.baixou, c.depois], [capa.em, null, false, false, null], 'só vale o que veio depois do pagamento; sem o toque, a espera não se inventa')
  // baixar o segundo filme não é baixar o primeiro
  c = um([s('generate_started', 72), s('video_ready_viewed', 68), s('video_downloaded', 30)], [f(69), f(40)])
  igual([c.viu, c.baixou, c.depois], [true, false, 'fez outro'], 'o que foi feito com o segundo filme não entra no primeiro')
  igual(um([s('video_downloaded', 60)]).baixou, true, 'baixou o primeiro filme')
  igual([um([], [f(69)], { anterior: new Map([['ana', { ...capa, titulo: 'Antes', nota: 8.5 }]]) }).antes?.titulo, um([]).antes], ['Antes', null], 'o filme de antes de assinar; sem ele, pagou sem ter feito filme')
  igual(um([s('video_ready_viewed', 69, 'ana', -30)]).viu, true, 'o aviso de que viu pode chegar um instante antes')
  igual(um([s('analyze_idea_clicked', 50)]).depois, 'pediu outro', 'pediu outro e ele ainda não saiu')
  // falhou antes de sair, e quem ainda não tem filme
  igual(um([s('generate_failed', 74), s('generate_started', 72)]).falhou, true, 'falhou antes de o filme sair')
  igual(um([s('generate_failed', 60)]).falhou, false, 'falha de outro filme não é deste')
  c = um([s('generate_failed', 60)], [])
  igual([c.filme, c.esperou, c.viu, c.falhou, c.depois], [null, null, false, true, null], 'sem filme depois de pagar')
  igual(montarPrimeiros(AGORA, { clientes: [{ ...ana, pagou: Date.parse(ha(900)) }, { ...ana, id: 'bia', pais: 'US', plano: null }], filmes: [f(60, 'bia'), f(60)], primeiro: new Map(), sinais: [s('video_downloaded', 50, 'bia')] }).map(x => [x.id, x.compra, x.plano, x.filme?.titulo ?? null, x.baixou]),
    [['bia', true, null, 'Sem título', true], ['ana', false, 'Starter', 'Sem título', false]], 'a venda mais nova vem primeiro, e cada conta com o que é dela')

  // a leitura real, com um banco de mentira
  const linhas = {
    events: [{ id: 'p1', user_id: 'u1', name: 'payment_success', created_at: ha(83), metadata: { source: 'stripe_webhook', stripe_livemode: true, checkout_mode: 'subscription', stripe_subscription_id: 'sub_1', stripe_session_id: 'cs_1', stripe_payment_status: 'paid', amount_total: 630, currency: 'usd', tier: 'starter', plan: 'starter' } },
      { id: 'e1', user_id: 'u1', name: 'studio_simple_generate_clicked', created_at: ha(76), metadata: {} }, { id: 'e2', user_id: 'u1', name: 'video_ready_viewed', created_at: ha(66), metadata: {} }, { id: 'e3', user_id: 'u1', name: 'homepage_view', created_at: ha(65), metadata: {} }],
    profiles: [{ id: 'u1', email: 'cliente@exemplo.test', name: '  Ana   Prado ', plan: 'starter', signup_country: null, last_country: 'US' }, { id: 'u2', email: 'pessoa+teste@shortsforgeai.com', plan: 'free', signup_country: 'US', last_country: 'US' }],
    videos: [{ id: 'v0', user_id: 'u1', status: 'completed', created_at: ha(200), video_url: 'https://x/gratis.mp4', title: 'Grátis', thumbnail_url: null, duration: 15 }, { id: 'v1', user_id: 'u1', status: 'completed', created_at: ha(69), video_url: 'https://x/pago.mp4', title: 'Pago', thumbnail_url: 'https://x/p.jpg', duration: 57 }, { id: 'v2', user_id: 'u1', status: 'completed', created_at: ha(20), video_url: 'https://x/outro.mp4', title: 'Outro', thumbnail_url: null, duration: 15 }],
    film_review_notes: [{ link: 'https://x/pago.mp4', nota: '6.5', produto: 'filme', fonte: 'gemini' }, { link: 'https://x/outro.mp4', nota: '9.0', produto: 'filme', fonte: 'gemini' }, { link: 'https://x/gratis.mp4', nota: '8.5', produto: 'filme', fonte: 'gemini' }],
  }
  const valor = (l, col) => (col.includes('->') ? l.metadata?.[col.split(/->>?/)[1]] : l[col])
  const db = { rpc: async () => ({ data: null, error: { message: 'sem função' } }), from(tabela) {
    const g = []; let colunas = []
    const w = { select: x => { colunas = x.split(','); return w }, eq: (x, y) => { g.push(l => String(valor(l, x)) === y); return w }, in: (x, y) => { g.push(l => y.includes(valor(l, x))); return w }, or: () => { g.push(l => /shortsforgeai|usekineo/.test(l.email ?? '')); return w }, not: x => { g.push(l => valor(l, x) != null); return w },
      is: () => w, gte: (x, y) => { g.push(l => l[x] >= y); return w }, lte: (x, y) => { g.push(l => l[x] <= y); return w }, lt: () => w, neq: () => w, order: () => w, range: () => w, limit: () => w, abortSignal: () => w,
      then: (ok, erro) => Promise.resolve({ data: linhas[tabela].filter(l => g.every(z => z(l))).map(l => Object.fromEntries(colunas.map(x => { const [nome, de] = x.includes(':') ? x.split(':') : [x, x]; return [nome, valor(l, de) ?? null] }))), error: null }).then(ok, erro) }
    return w
  } }
  const L = createOfflineLoader({ source: fonte, mocks: { stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': { writeServerEvent: async () => {} } }, globals: { performance } })(LEI)
  const { primeiros } = await L.lerPrimeiros(db, AGORA)
  igual(primeiros.map(p => [p.id, p.pais, p.plano, p.filme?.titulo, p.filme?.segundos, p.filme?.nota, p.esperou, p.viu, p.depois, p.antes?.titulo, p.antes?.nota]), [['u1', 'Estados Unidos', 'Starter', 'Pago', 57, 6.5, 7, true, 'fez outro', 'Grátis', 8.5]], 'leitura: o filme certo, com a nota dele e a espera')
  igual(SINAIS_DO_PRIMEIRO.length, new Set(SINAIS_DO_PRIMEIRO).size, 'nenhum sinal lido duas vezes')
  // A saiu antes do pagamento. Abrir ou baixar A na janela de B não diz nada sobre B.
  const visto = linhas.events.find(e => e.name === 'video_ready_viewed')
  const baixado = { ...visto, id: 'd1', name: 'video_downloaded', metadata: {} }
  linhas.events.push(baixado)
  for (const [id, esperado] of [['v0', false], ['v1', true], ['v2', false], [null, true]]) {
    visto.metadata = baixado.metadata = { surface: 'library', video_id: id }
    const [p] = (await L.lerPrimeiros(db, AGORA)).primeiros
    igual([p.viu, p.baixou], [esperado, esperado], 'leitura da sala e download de ' + id)
  }
  linhas.events.pop()
  visto.metadata = {}
  const dois = [{ ...f(69), id: 'B' }, { ...f(40), id: 'C' }]
  igual(um([{ ...s('video_ready_viewed', 25), video_id: 'B' }], dois).viu, true, 'voltou ao primeiro depois do segundo com ID')
  igual(um([s('video_ready_viewed', 25)], dois).viu, false, 'sem ID respeita a janela antiga')
  // QUEM-COMPROU-2812 — o nome e o valor pago chegam com a venda; nome que é e-mail não conta como nome
  igual(primeiros.map(p => [p.nome, p.email, p.valor]), [['Ana Prado', 'cliente@exemplo.test', 'US$ 6,30']], 'a venda traz nome, e-mail e o valor pago')
  linhas.profiles[0].name = 'cliente@exemplo.test'
  igual((await L.lerPrimeiros(db, AGORA)).primeiros.map(p => p.nome), [null], 'e-mail no lugar do nome não vira nome')
  // o nome de quem entrou pelo Google vem do cadastro de acesso; se ele falha, a venda aparece do mesmo jeito
  db.auth = { admin: { getUserById: async () => { throw Error('fora') } } }
  igual((await L.lerPrimeiros(db, AGORA)).primeiros.map(p => [p.nome, p.email]), [[null, 'cliente@exemplo.test']], 'cadastro fora do ar: fica o e-mail')
  let lidos = 0; db.auth = { admin: { getUserById: async id => { lidos++; return { data: { user: { user_metadata: { full_name: id === 'u1' ? 'Bia  Souza' : null } } }, error: null } } } }
  igual([(await L.lerPrimeiros(db, AGORA)).primeiros.map(p => p.nome), (await L.lerPrimeiros(db, AGORA)).primeiros.map(p => p.nome), lidos], [['Bia Souza'], ['Bia Souza'], 1], 'nome do cadastro do Google, lido uma vez só')
  linhas.profiles[0].name = '  Ana   Prado '

  const tela = trocas[TEL] ?? ler(TEL), linha = trocas[LIN] ?? ler(LIN)
  igual([tela.includes("useBloco('primeiros')"), tela.includes('<PrimeiroPago lista={primeiros.dados.primeiros}')], [true, true], 'o quadro está na tela')
  igual(ler('components/admin/painel/useBloco.ts').includes("'temporadas', 'primeiros']"), true, 'a lista com e-mail não fica guardada no navegador')
  igual([tela.includes('<UltimasVendas lista={primeiros.dados.primeiros} saindo={d?.saindo}'), linha.includes('{c.nome ?? c.email}</Link> <time>'), linha.includes('já marcou a saída'), tela.includes('{p.nome ?? p.quem.slice(0, 8)}')], [true, true, true, true], 'a venda nova aparece com nome ao lado do total, e quem vai sair também')
  igual(/\.pn-saidas li \{ position:relative;/.test(ler('components/admin/painel/painel.css')) && /\.pn-compras li \{ position:relative;/.test(ler('components/admin/painel/painel.css')), true, 'o toque no nome só vale na linha dele')
  igual([linha.includes('ainda sem nota'), linha.includes("'Ainda não viu'"), linha.includes("'Pagou sem ter feito filme'")], [true, true, true], 'sem nota, sem ver e sem filme antes, a tela diz')
  return erros
}

const certo = await provar()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
const troca = (f, de, para) => { const t = ler(f); assert.equal(t.split(de).length, 2, 'alvo único: ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const DEFEITOS = [
  ['filme de antes de pagar', troca(PRI, 'return f.user_id === c.id && em >= c.pagou && em <= agora', 'return f.user_id === c.id && em <= agora')],
  ['atribuir A a B', troca(PRI, 's.videoId === primeiro.id', 'true')],
  ['consulta perdeu o identificador', troca(LEI, 'created_at,video_id:metadata->>video_id', 'created_at')],
  ['sinal de antes de pagar', troca(PRI, 'return s.user_id === c.id && em >= c.pagou && em <= agora', 'return s.user_id === c.id && em <= agora')],
  ['sinal de outra conta', troca(PRI, 'return s.user_id === c.id && em >= c.pagou', 'return em >= c.pagou')],
  ['segundo filme no primeiro', troca(PRI, 's.em < (segundo?.em ?? Infinity)', 'true')], ['aviso adiantado perdido', troca(PRI, 's.em >= pronto - FOLGA_MS', 's.em >= pronto')],
  ['espera desde o último toque', troca(PRI, 'antes.find(s => PEDIU', '[...antes].reverse().find(s => PEDIU')], ['falta de crédito escondida', troca(PRI, "depois.some(s => s.nome === FALTOU) ? 'faltou crédito' : ", '')],
  ['falha de outro filme', troca(PRI, 'falhou: antes.some', 'falhou: seus.some')], ['ordem trocada', troca(PRI, 'b.pagou - a.pagou).map', 'a.pagou - b.pagou).map')],
  ['leitura pega o filme mais novo', troca(LEI, "?.created_at ?? '') <= Date.parse(f.created_at))) primeiro.set", "?.created_at ?? '') >= Date.parse(f.created_at))) primeiro.set")],
  ['filme de antes trocado pelo de depois', troca(LEI, 'Date.parse(f.created_at) < pagouEm.get(f.user_id)!)', 'Date.parse(f.created_at) >= pagouEm.get(f.user_id)!)')], ['filme de antes esquecido', troca(PRI, 'dados.anterior?.get(c.id) ?? null', 'null')],
  ['leitura pega o filme grátis', troca(LEI, 'Date.parse(f.created_at) >= pagouEm.get(f.user_id)! && ', '')], ['venda sem o nome', troca(LEI, 'nome: nomeDaPessoa(p.name) ?? nomes.get(v.id) ?? null, pais:', 'pais:')], ['nome do cadastro esquecido', troca(LEI, 'nomeDaPessoa(p.name) ?? nomes.get(v.id) ?? null, pais:', 'nomeDaPessoa(p.name), pais:')], ['nome lido toda vez', troca(LEI, 'ids.filter(id => !nomesLidos.has(id)).slice(0, 12)', 'ids.slice(0, 12)')], ['venda sem o valor', troca(LEI, 'valor: v.valor ?? null }', '}')], ['venda nova fora do bloco do dinheiro', troca(TEL, '<UltimasVendas lista={primeiros.dados.primeiros} saindo={d?.saindo}', '<Nada lista={[]}')],
  ['quadro fora da tela', troca(TEL, '<PrimeiroPago lista={primeiros.dados.primeiros}', '<Nada lista={[]}')],
]
let pegos = 0
for (const [nome, t] of DEFEITOS) { let e; try { e = await provar(t) } catch { e = ['quebrou'] } if (e.length) pegos++; else console.error('NÃO PEGO: ' + nome) }
console.log(`PRIMEIRO-PAGO-2612: certo · ${pegos}/${DEFEITOS.length} defeitos pegos`)
if (pegos !== DEFEITOS.length) process.exit(1)
