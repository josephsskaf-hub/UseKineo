// QUEM-E-2612 — quem é a pessoa das últimas contas (plano, créditos, último filme, passos) e quantas pessoas passam com e sem cadastro.
// Roda o código real contra linhas inventadas. Sem rede, sem chave, sem dado de cliente.
import { comAbertura } from './test-support/visitas-0101.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const puro = v => JSON.parse(JSON.stringify(v))
const AGORA = Date.parse('2026-12-26T20:00:00-03:00'), MIN = 60_000, DIA = 86_400_000
const ha = (min, seg = 0) => new Date(AGORA - min * MIN + seg * 1000).toISOString()
const ULT = 'lib/admin/painel/ultimas.ts', AGO = 'lib/admin/painel/agora.ts', PUB = 'lib/admin/painel/publico.ts', LEI = 'lib/admin/painel/leitura.ts'
const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

async function provar(trocas = {}) {
  const erros = [], igual = (a, b, nome) => { try { assert.deepEqual(puro(a), puro(b)) } catch { erros.push(nome) } }
  const fonte = (arquivo, texto) => trocas[arquivo] ?? texto
  const carrega = createOfflineLoader({ source: fonte })
  const { montarUltimas } = carrega(ULT), { montarAgora, haQuanto, veioDe } = carrega(AGO), { contarDia, taxaDeCadastro } = carrega(PUB)
  let n = 0
  const s = (user, name, path, min, extra = {}) => ({ id: 's' + ++n, is_bot: 'false', user_id: user, session_id: 'x' + user, name, path, created_at: ha(min), ...extra })
  const perfil = (id, extra = {}) => ({ id, email: id + '@exemplo.test', created_at: ha(60 * 72), pais: 'US', origem: 'chatgpt.com', assinante: false, nossa: false, plano: null, jaPagou: false, creditos: 10, ...extra })
  const uma = (sinais, extra = {}) => montarUltimas(AGORA, { sinais: comAbertura(sinais), avisos: [], perfis: [perfil('ana')], filmes: new Map(), ...extra }).contas[0]
  const frases = c => c.passos.map(p => p.frase)

  // ── os passos: na ordem, tela só quando nada foi feito nela, toque duplo é um só ──
  let c = uma([s('ana', 'visit_page_seen', '/', 20), s('ana', 'visit_page_seen', '/create/film', 18), s('ana', 'mrr_idea_entered', '/create/film', 17), s('ana', 'mrr_generate_clicked', '/create/film', 16), s('ana', 'studio_simple_generate_clicked', '/create/film', 16, { created_at: ha(16, 1) }), s('ana', 'visit_page_seen', '/library', 12)])
  igual(frases(c), ['Início', 'Escreveu a ideia', 'Pediu o filme', 'Biblioteca'], 'passos na ordem; a tela em que a pessoa fez algo não se repete')
  igual([c.passos.map(p => p.vezes), c.passos.map(p => p.tom)], [[1, 1, 1, 1], ['tela', null, null, 'tela']], 'dois avisos do mesmo toque são um passo')
  c = uma([s('ana', 'mrr_generate_clicked', '/create/film', 20), s('ana', 'mrr_generate_clicked', '/create/film', 15), s('ana', 'mrr_generate_clicked', '/create/film', 10), s('ana', 'generate_failed', '/studio/create', 5), s('ana', 'video_generation_failed', '/studio/create', 5), s('ana', 'generation_failed_screen_shown', '/studio/create', 5)])
  igual([frases(c), c.passos[0].vezes, c.passos[0].em, c.passos[1].tom, c.passos[1].vezes], [['Pediu o filme', 'O filme falhou'], 3, AGORA - 10 * MIN, 'ruim', 1], 'pediu três vezes e falhou: conta as vezes e marca a falha')
  igual(uma([s('ana', 'generate_failed', '/studio/create', 5)]).passos, [{ frase: 'O filme falhou', em: AGORA - 5 * MIN, vezes: 1, tom: 'ruim' }], 'falha sem a tela própria também é falha')
  c = uma([s('ana', 'visit_page_seen', '/create/film', 9), s('ana', 'visit_page_seen', '/pricing', 8)], { perfis: [perfil('ana', { created_at: ha(10) })] })
  igual(frases(c), ['Criou a conta', 'Criar filme', 'Planos'], 'a conta criada nesta visita é o primeiro passo')
  igual(frases(uma([s('ana', 'visit_page_seen', '/pricing', 8)])), ['Planos'], 'conta antiga não vira passo de hoje')
  const aviso = (name, min, extra = {}) => ({ id: 'p' + ++n, user_id: 'ana', session_id: null, name, created_at: ha(min), tier: 'basic', ua_class: 'browser', prefetch: 'false', ...extra })
  c = uma([s('ana', 'checkout_cta_clicked', '/pricing', 9)], { avisos: [aviso('checkout_started', 8), aviso('checkout_started', 7, { ua_class: 'bot' }), aviso('checkout_cancelled', 6), aviso('checkout_started', 5), aviso('payment_success', 4)] })
  igual([frases(c), c.passos.map(p => p.tom)], [['Tocou em comprar', 'Abriu o pagamento, Creator', 'Voltou do pagamento sem pagar', 'Abriu o pagamento, Creator', 'Pagou, Creator'], ['luz', 'luz', 'ruim', 'luz', 'bom']], 'o pagamento entra nos passos, sem robô')
  igual(frases(uma([s('ana', 'visit_page_seen', '/library', 5)], { avisos: [aviso('checkout_started', 300)] })), ['Biblioteca'], 'pagamento de outra visita não entra nos passos desta')
  c = uma(['mrr_idea_entered', 'mrr_generate_clicked', 'film_plan_shown', 'film_plan_confirmed', 'generate_started', 'premiere_shown', 'video_ready_viewed', 'video_downloaded', 'pricing_view'].map((nome, i) => s('ana', nome, '/create/film', 20 - i)))
  igual([c.passos.length, c.passosAntes, frases(c).at(-1), frases(c)[4], c.passos[5].tom], [7, 2, 'Olhou os planos', 'Viu o filme pronto', 'bom'], 'mostra os sete últimos e diz quantos vieram antes')
  igual(frases(c)[3], 'Ficou na tela de espera', 'a tela da espera não é filme pronto')

  // ── antes do cadastro: a página que trouxe, a origem e os passos sem login são da mesma pessoa ──
  c = uma([s('ana', 'landing_session_started', '/ai-kids-cartoon-videos?x=1', 15, { country: 'CO', source: 'chatgpt', device: 'desktop' }), s('ana', 'homepage_view', '/', 14), s('ana', 'pricing_view', '/pricing', 13), s('ana', 'visit_page_seen', '/checkout/success', 1)],
    { perfis: [perfil('ana', { pais: null, origem: null, created_at: ha(1.2) })], avisos: [aviso('checkout_started', 12), aviso('checkout_cancelled', 11), aviso('payment_success', 1.1)] })
  igual([c.pais, c.origem, c.chegou, c.aparelho, frases(c)], ['Colômbia', 'ChatGPT', 'ai-kids-cartoon-videos', 'computador', ['Início', 'Olhou os planos', 'Abriu o pagamento, Creator', 'Voltou do pagamento sem pagar', 'Criou a conta', 'Pagou, Creator', 'Pagamento feito']], 'quem pagou antes de ter conta: a história inteira')
  igual([uma([s('ana', 'landing_session_started', '/', 3, { source: 'google' })]).origem, uma([s('ana', 'landing_session_started', '/', 3, { source: 'google' })]).chegou, uma([s('ana', 'x', '/', 3)]).chegou], ['ChatGPT', '', null], 'a origem do cadastro vale mais que a da visita; sem pouso, não inventa página')

  // ── quem é ──
  c = uma([s('ana', 'landing_session_started', '/', 3, { device: 'mobile' })], { perfis: [perfil('ana', { assinante: true, plano: 'Studio', creditos: 87, pais: 'SE' })] })
  igual([c.plano, c.creditos, c.jaPagou, c.compra, c.aparelho], ['Studio', 87, false, true, 'celular'], 'plano, créditos, país que compra e aparelho')
  c = uma([s('ana', 'x', '/', 3)], { perfis: [perfil('ana', { jaPagou: true, creditos: 0, pais: 'IN', plano: 'Creator' })] })
  igual([c.plano, c.creditos, c.jaPagou, c.compra, c.aparelho], [null, 0, true, false, null], 'quem já pagou e saiu não aparece como assinante; zero crédito é zero')
  igual(uma([s('ana', 'x', '/', 3)], { perfis: [perfil('ana', { creditos: null })] }).creditos, null, 'crédito sem leitura não vira zero')
  const filme = { titulo: 'O sino', em: AGORA - 60 * MIN, segundos: 30, nota: 8.6, capa: null }, gravando = { titulo: 'O farol', segundos: 15, etapa: 'cenas', desde: AGORA - MIN }
  c = uma([s('ana', 'x', '/', 3)], { filmes: new Map([['ana', 4]]), ultimoFilme: new Map([['ana', filme]]), gravando: new Map([['ana', gravando]]) })
  igual([c.filmes, c.filme, c.gravando], [4, filme, gravando], 'último filme e filme sendo gravado')
  const q = montarUltimas(AGORA, { sinais: comAbertura(['ana', 'bia', 'casa'].map(u => s(u, 'x', '/', 3))), avisos: [aviso('checkout_started', 2)], filmes: new Map([['bia', 1], ['casa', 800]]), perfis: [perfil('ana'), perfil('bia', { pais: 'IN', assinante: true }), perfil('casa', { nossa: true, assinante: true })] }, 1)
  igual([q.contas.length, q.resumo], [1, { contas: 2, assinantes: 1, compra: 1, comFilme: 1, pagamento: 1 }], 'o resumo conta todos os clientes, sem a casa, mesmo com a lista cortada')

  // ── visitante sem cadastro, um a um ──
  const v = (sessao, name, path, min, extra = {}) => ({ ...s(null, name, path, min, extra), session_id: sessao })
  const quadro = montarAgora(AGORA, { sinais: [v('v1', 'landing_session_started', '/', 3, { country: 'DE', source: 'google', device: 'desktop' }), v('v1', 'visit_stay', '/pricing', 1), v('v2', 'landing_session_started', '/', 4, { source: 'direct' }), v('v2', 'homepage_view', '/', 2, { country: 'US' }), v('v3', 'landing_session_started', '/', 1, { country: 'CN' }), v('v3', 'homepage_view', '/', 1, { country: 'CN' }), v('v4', 'homepage_view', '/', 9, { country: 'US' })], avisos: [], perfis: [], filmes: null })
  igual([quadro.visitantes, quadro.semCadastro], [2, [{ pais: 'Alemanha', origem: 'Google', aparelho: 'computador', tela: 'Planos', sinal: AGORA - MIN }, { pais: 'Estados Unidos', origem: 'Direto', aparelho: null, tela: 'Início', sinal: AGORA - 2 * MIN }]], 'visitante sem cadastro: país, origem, aparelho e tela; visita automática e quem já saiu ficam fora')
  const pagando = montarAgora(AGORA, { sinais: [v('v1', 'landing_session_started', '/', 6, { country: 'CO', source: 'google', device: 'desktop' }), v('v1', 'pricing_view', '/pricing', 1)], avisos: [{ ...aviso('checkout_started', 4), user_id: null, session_id: 'v1' }, { ...aviso('checkout_cancelled', 3), user_id: null, session_id: 'v1' }], perfis: [], filmes: null })
  igual([pagando.visitantes, pagando.semCadastro, pagando.semConta], [1, [], [{ estado: 'voltou', em: AGORA - 3 * MIN, plano: 'Creator', pais: 'Colômbia', origem: 'Google', aparelho: 'computador', tela: 'Planos' }]], 'visitante que abriu o pagamento aparece uma vez só, com a origem e a tela')
  const comprou = montarAgora(AGORA, { sinais: [v('v1', 'landing_session_started', '/', 9, { country: 'CO', source: 'google' }), { ...v('v1', 'visit_page_seen', '/create/film', 1), user_id: 'ana' }], avisos: [{ ...aviso('checkout_started', 5), user_id: null, session_id: 'v1' }, { ...aviso('payment_success', 2), user_id: 'ana', session_id: 'v1' }], perfis: [{ ...perfil('ana'), pais: null }], filmes: null })
  igual([comprou.pagando, comprou.semConta, comprou.pessoas[0].pagamento.estado, comprou.pessoas[0].pais], [0, [], 'pagou', 'Colômbia'], 'quem pagou sem conta e ganhou a conta não fica como visitante no pagamento')
  igual([haQuanto(AGORA - 47 * 60 * MIN, AGORA), haQuanto(AGORA - 12 * DIA, AGORA), veioDe('Direto'), veioDe('ChatGPT'), veioDe(null)], ['há 47 h', 'há 12 dias', 'entrou direto', 'veio de ChatGPT', null], 'tempo e origem em palavras')

  // ── com e sem cadastro no dia ──
  const p = (sessao, ip, extra = {}) => ({ session_id: sessao, user_id: null, created_at: ha(60), country: 'US', is_bot: 'false', path: '/', source: 'chatgpt.com', ip, ...extra })
  const pousos = [p('a1', 'v1'), p('a2', 'v1'), p('a3', 'v2'), p('a4', null), p('c1', 'r1'), p('a5', 'r2'), p('a6', 'r9'), p('a7', 'v7', { country: 'SG' }), p('a8', 'v8', { user_id: 'antiga' }), p('a9', 'v9', { is_bot: 'true' })]
    .map(s => ({ ...s, name: 'landing_session_started' }))
  const dia = contarDia('2026-12-26', AGORA, {
    casa: new Set(['casa']), novas: ['nova1', 'nova2'], pousos,
    eventos: pousos.filter(p => p.session_id !== 'a7').map(p => ({ ...p, name: 'visit_stay', clicked: true,
      user_id: ({ c1: 'nova1', a5: 'antiga', a6: 'casa' })[p.session_id] ?? p.user_id })),
  })
  igual(dia.resumo, { dia: '2026-12-26', sem: 3, com: 3, criaram: 2 }, 'uma pessoa conta uma vez, com ou sem cadastro')
  igual([taxaDeCadastro([{ sem: 77, com: 23, criaram: 23 }]), taxaDeCadastro([{ sem: 30, com: 10, criaram: 0 }, { sem: 40, com: 20, criaram: 30 }]), taxaDeCadastro([{ sem: 0, com: 0, criaram: 0 }])], [23, 30, null], 'de cada cem pessoas, quantas criam')

  // ── a leitura real, com um banco de mentira ──
  const ev = (id, user_id, session_id, name, path, created_at, metadata = {}) => ({ id, user_id, session_id, name, path, created_at, metadata: { is_bot: 'false', ...metadata } })
  const ontem = min => new Date(AGORA - DIA - min * MIN).toISOString()
  const linhas = {
    events: [ev('1', 'u1', 'x1', 'visit_page_seen', '/library', ha(3), { visit_document: 'd', ip_hash: 'r1' }), ev('2', 'u2', 'x2', 'visit_page_seen', '/', ha(3), { ip_hash: 'r2' }),
      ev('7', null, 'x1', 'landing_session_started', '/text-to-video-shorts', ha(9), { country: 'US', source: 'google', ip_hash: 'r1', device: 'mobile' }), ev('8', null, 'x1', 'checkout_started', '/api/stripe/checkout', ha(8), { tier: 'pro', ua_class: 'browser', prefetch: 'false' }),
      ev('3', null, 'x3', 'landing_session_started', '/', ha(30), { country: 'US', source: 'google', ip_hash: 'r3' }), ev('4', null, 'x4', 'landing_session_started', '/', ha(20), { country: 'US', source: 'google', ip_hash: 'r2' }),
      ev('5', null, 'x5', 'landing_session_started', '/', ontem(30), { country: 'US', source: 'google', ip_hash: 'r5' }), ev('6', null, 'x6', 'landing_session_started', '/', ontem(20), { country: 'US', source: 'google', ip_hash: 'r6' })],
    profiles: [{ id: 'u1', email: 'cliente@exemplo.test', plan: 'pro', has_paid: true, video_credits: 25, created_at: ha(200), signup_country: 'US', last_country: 'CA' }, { id: 'u2', email: 'pessoa+teste@shortsforgeai.com', plan: 'free', has_paid: false, video_credits: 0, created_at: ha(9000), signup_country: 'US', last_country: null }],
    videos: [{ id: 'v1', user_id: 'u1', status: 'completed', created_at: ha(500), video_url: 'https://x/antigo.mp4', title: 'Antigo', thumbnail_url: 'https://x/a.jpg', duration: 15 }, { id: 'v2', user_id: 'u1', status: 'completed', created_at: ha(90), video_url: 'https://x/novo.mp4', title: ' Novo ', thumbnail_url: 'https://x/n.jpg', duration: 30 }],
    film_review_notes: [{ link: 'https://x/novo.mp4', nota: '8.5', produto: 'filme', fonte: 'gemini' }, { link: 'https://x/antigo.mp4', nota: '3.0', produto: 'filme', fonte: 'gemini' }],
  }
  for (const p of linhas.events.filter(l => l.name === 'landing_session_started')) linhas.events.push({ ...p, id: 'v' + p.id, name: 'visit_stay', path: null, metadata: { clicked: true } })
  let pedidos = 0
  const valor = (l, col) => (col.includes('->') ? l.metadata?.[col.split(/->>?/)[1]] : l[col])
  const db = { rpc: async () => ({ data: null, error: { message: 'sem função' } }), from(tabela) {
    const f = []; let colunas = []; pedidos++
    const w = { select: x => { colunas = x.split(','); return w }, eq: (x, y) => { f.push(l => String(valor(l, x)) === y); return w }, in: (x, y) => { f.push(l => y.includes(valor(l, x))); return w }, or: () => w, ilike: () => w,
      not: x => { f.push(l => valor(l, x) != null); return w }, is: (x, y) => { f.push(l => (valor(l, x) ?? null) === y); return w }, gte: (x, y) => { f.push(l => l[x] >= y); return w }, lte: (x, y) => { f.push(l => l[x] <= y); return w }, lt: (x, y) => { f.push(l => l[x] < y); return w }, order: () => w, range: () => w,
      then: (ok, erro) => Promise.resolve({ data: linhas[tabela].filter(l => f.every(z => z(l))).map(l => Object.fromEntries(colunas.map(x => { const [nome, de] = x.includes(':') ? x.split(':') : [x, x]; return [nome, valor(l, de) ?? null] }))), error: null }).then(ok, erro) }
    return w
  } }
  const L = createOfflineLoader({ source: fonte, mocks: { stripe: { __esModule: true, default: class {} }, '@/lib/stripe': { stripe: {} }, '../serverEvents': { writeServerEvent: async () => {} } }, globals: { performance } })(LEI)
  const u = (await L.lerUltimas(db, AGORA)).contas.find(x => x.id === 'u1')
  igual([u.plano, u.creditos, u.compra, u.filmes, u.filme], ['Studio', 25, true, 2, { titulo: 'Novo', em: AGORA - 90 * MIN, segundos: 30, nota: 8.5, capa: 'https://x/n.jpg' }], 'leitura: plano, créditos e o filme mais novo, com a nota dele')
  igual([u.chegou, u.origem, u.aparelho, u.passos.map(x => x.frase)], ['text-to-video-shorts', 'Google', 'celular', ['Páginas de busca', 'Abriu o pagamento, Studio', 'Biblioteca']], 'leitura: o que veio antes do login entra na mesma linha')
  const publico = await L.lerPublico(db, AGORA)
  igual([publico.dias.length, publico.dias.at(-1), publico.dias.at(-2)], [14, { dia: '2026-12-26', sem: 2, com: 1, criaram: 1 }, { dia: '2026-12-25', sem: 2, com: 0, criaram: 0 }], 'leitura: catorze dias, hoje por último, sem a casa')
  pedidos = 0; await L.lerPublico(db, AGORA)
  igual(pedidos <= 4, true, 'dia que já acabou não se lê de novo')
  igual(ler('components/admin/painel/useBloco.ts').includes("const COM_PESSOAS: NomeDoBloco[] = ['pessoas', 'agora', 'ultimas'"), true, 'lista de pessoas não fica guardada no navegador')
  const tela = trocas['components/admin/painel/Painel.tsx'] ?? ler('components/admin/painel/Painel.tsx')
  igual([tela.includes("useBloco('publico')"), tela.includes('publico={publico.dados}')], [true, true], 'os números por dia estão na tela')
  return erros
}

const certo = await provar()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
const troca = (f, de, para) => { const t = ler(f); assert.ok(t.includes(de), 'sem alvo: ' + de.slice(0, 70)); return { [f]: t.replace(de, () => para) } }
const DEFEITOS = [
  ['tela repetida junto com o que foi feito', troca(ULT, 'if (tela && !tela.feito) passos', 'if (tela) passos')], ['toque duplo vira duas vezes', troca(ULT, 'if (p.em - ultimo.em > MESMO_TOQUE_MS) ultimo.vezes++', 'ultimo.vezes++')],
  ['repetição sem contar', troca(ULT, 'if (p.em - ultimo.em > MESMO_TOQUE_MS) ultimo.vezes++', '')], ['conta antiga como passo de hoje', troca(ULT, 'criada >= inicio - 10 * 60_000 && ', '')],
  ['pagamento de outra visita', troca(ULT, 'if (ms(a.created_at) < inicio) continue', '')], ['robô nos passos', troca(ULT, 'if (ehPagamentoAberto(a)) passos', "if (a.name === 'checkout_started') passos")],
  ['mostra os primeiros passos', troca(ULT, 'passos.slice(-PASSOS_NA_LINHA) :', 'passos.slice(0, PASSOS_NA_LINHA) :')], ['ex-assinante como assinante', troca(ULT, 'plano: p.assinante ? p.plano ?? null : null', 'plano: p.plano ?? null')],
  ['crédito zero inventado', troca(ULT, 'creditos: p.creditos ?? null', 'creditos: p.creditos ?? 0')], ['casa no resumo', troca(ULT, 'contas.filter(c => !c.nossa)', 'contas')],
  ['resumo só da lista', troca(ULT, 'const clientes = contas.filter', 'const clientes = contas.slice(0, quantas).filter')], ['falha sem marca', troca(ULT, "generate_failed: 'ruim'", 'generate_failed: null')],
  ['espera contada como filme pronto', troca(AGO, "premiere_shown: 'Ficou na tela de espera'", "premiere_shown: 'Viu o filme pronto'")], ['visitante do pagamento repetido', troca(AGO, 'if (!noPagamento.has(sessao)) semCadastro', 'semCadastro')], ['visita automática vira gente', troca(AGO, 'const pouso = sessoes.get(sessao)', 'const pouso = sessoes.get(sessao) ?? seus[0]')],
  ['pagamento de quem virou conta continua aberto', troca(AGO, "contaDaAba.get(a.session_id) ?? 's:' + a.session_id", "'s:' + a.session_id")], ['passos sem o antes do login', troca(LEI, '...semLogin', '')], ['pagamento sem conta perdido', troca(LEI, 'user_id: contaDaAba.get(a.session_id) ?? null', 'user_id: null')],
  ['origem da visita no lugar da do cadastro', troca(ULT, 'const origem = p.origem ?? (pouso ?', 'const origem = null ?? (pouso ?')],
  ['pessoa contada por aba', troca(PUB, 'sem: pessoas.size - redes.size', 'sem: sessoes.size - redes.size')], ['quem tem conta vira visitante', troca(PUB, ' || logadas.has(id)', '')],
  ['casa com cadastro', troca(PUB, 'if (dados.casa.has(v.user_id))', 'if (false)')], ['conta nova esquecida', troca(PUB, 'criaram: dados.novas.length', 'criaram: 0')],
  ['taxa sobre todo mundo que saiu', troca(PUB, 'n + d.com + d.sem', 'n + d.sem')], ['filme antigo como último', troca(LEI, "?? '') > Date.parse(f.created_at)", "?? '') < Date.parse(f.created_at)")],
  ['dia de hoje guardado para sempre', troca(LEI, 'if (dia !== hoje) diasDoPublico.set', 'if (dia === hoje) diasDoPublico.set')], ['números fora da tela', troca('components/admin/painel/Painel.tsx', ' publico={publico.dados}', '')],
]
let pegos = 0
for (const [nome, t] of DEFEITOS) { let e; try { e = await provar(t) } catch { e = ['quebrou'] } if (e.length) pegos++; else console.error('NÃO PEGO: ' + nome) }
console.log(`QUEM-E-2612: certo · ${pegos}/${DEFEITOS.length} defeitos pegos`)
if (pegos !== DEFEITOS.length) process.exit(1)
