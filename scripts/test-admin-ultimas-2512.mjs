// ULTIMAS-CONTAS-2512 — o quadro "Últimas contas no site": quem apareceu em 24 horas, com e-mail, por onde passou, o que fez e quem está online.
// Roda o código real contra linhas inventadas. Sem rede, sem chave, sem dado de cliente.
import { comAbertura } from './test-support/visitas-0101.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const puro = v => JSON.parse(JSON.stringify(v))
const AGORA = Date.parse('2026-12-25T04:00:00-03:00'), MIN = 60_000
const ha = min => new Date(AGORA - min * MIN).toISOString()
const ARQ = 'lib/admin/painel/ultimas.ts', LEITURA = 'lib/admin/painel/leitura.ts', TELA = 'components/admin/painel/Ultimas.tsx', PAINEL = 'components/admin/painel/Painel.tsx', BLOCO = 'components/admin/painel/useBloco.ts'
const ler = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')

function provar(trocas = {}) {
  const erros = [], igual = (a, b, nome) => { try { assert.deepEqual(puro(a), puro(b)) } catch { erros.push(nome) } }
  const { montarUltimas } = createOfflineLoader({ source: (arquivo, texto) => trocas[arquivo] ?? texto })(ARQ)
  let n = 0
  const s = (user, name, path, min, extra = {}) => ({ id: 's' + ++n, user_id: user, session_id: 'x' + user, name, path, created_at: ha(min), ...extra })
  const perfil = (id, extra = {}) => ({ id, email: id + '@exemplo.test', created_at: ha(60 * 72), pais: 'US', origem: 'chatgpt.com', assinante: false, nossa: false, ...extra })
  const lista = (sinais, extra = {}) => montarUltimas(AGORA, { sinais: comAbertura(sinais), avisos: [], perfis: [perfil('ana'), perfil('bia')], filmes: new Map([['ana', 2]]), ...extra }).contas
  const de = (l, id = 'ana') => l.find(c => c.id === id)

  let l = lista([s('ana', 'visit_page_seen', '/', 14, { doc: 'd1' }), s('ana', 'visit_page_seen', '/create/film', 12, { doc: 'd1' }), s('ana', 'mrr_generate_clicked', '/create/film', 11), s('ana', 'generate_page_view', '/studio/create', 10),
    s('ana', 'video_ready_viewed', '/studio/create', 4), s('ana', 'visit_page_seen', '/pricing', 2, { doc: 'd1' }), s('bia', 'visit_page_seen', '/library', 90, { doc: 'd2' })])
  igual([de(l).email, de(l).pais, de(l).origem, de(l).filmes], ['ana@exemplo.test', 'Estados Unidos', 'ChatGPT', 2], 'e-mail, país, origem e filmes da conta')
  igual(de(l).telas, ['Início', 'Criar filme', 'Roteiro e gravação', 'Planos'], 'por onde passou, na ordem, sem repetir a mesma tela')
  igual(de(l).fez, { frase: 'Viu o filme pronto', em: AGORA - 4 * MIN }, 'a última coisa que fez')
  igual([l.map(c => c.id), l.map(c => c.online)], [['ana', 'bia'], [true, false]], 'quem está online vem primeiro; quem passou há mais tempo continua na lista')
  igual(de(l, 'bia').filmes, 0, 'sem filme é zero, não traço')

  l = lista([s('ana', 'visit_page_seen', '/pricing', 300, { doc: 'd1' }), s('ana', 'visit_page_seen', '/library', 8, { doc: 'd2' }), s('ana', 'visit_page_seen', '/create/film', 6, { doc: 'd2' })])
  igual(de(l).telas, ['Biblioteca', 'Criar filme'], 'o caminho é o da última visita, não o do dia inteiro')
  l = lista([s('ana', 'visit_page_seen', '/library', 3, { doc: 'd1' }), s('ana', 'visit_tab_hidden', '/library', 1, { doc: 'd1' })])
  igual([de(l).online, de(l).telas], [false, ['Biblioteca']], 'aba fechada não está online, mas a pessoa fica na lista')
  l = lista([s('ana', 'x', '/admin/people', 1), s('ana', 'y', '/api/stripe/checkout', 1)])
  igual(l, [], 'painel e chamadas do servidor não são visita')
  l = lista([s('ana', 'visit_page_seen', '/…', 1, { doc: 'd1' })])
  igual(de(l).telas, ['Outra página'], 'endereço escondido não vira tela inventada')
  l = lista(Array.from({ length: 10 }, (_, i) => s('ana', 'a', i % 2 ? '/pricing' : '/create/film', 20 - i)))
  igual([de(l).telas.length, de(l).antes], [7, 3], 'caminho comprido mostra o fim e diz que tem começo')

  l = lista([s('casa', 'visit_page_seen', '/create/film', 2, { doc: 'd1' })], { perfis: [perfil('casa', { nossa: true, origem: null })] })
  igual([l.length, l[0].nossa, l[0].origem], [1, true, null], 'conta nossa aparece, marcada')
  const aviso = (name, min) => ({ id: 'p' + ++n, user_id: 'ana', session_id: null, name, created_at: ha(min), tier: 'starter', ua_class: 'browser', prefetch: 'false' })
  l = lista([s('ana', 'visit_page_seen', '/pricing', 9, { doc: 'd1' })], { avisos: [aviso('checkout_started', 8), aviso('checkout_cancelled', 7)] })
  igual(de(l).pagamento, { estado: 'voltou', em: AGORA - 7 * MIN, plano: 'Starter' }, 'abriu o pagamento e voltou')
  igual(lista([s('ana', 'visit_page_seen', '/', 1)], { filmes: null })[0].filmes, null, 'sem leitura de filmes, traço e nunca zero')
  igual(montarUltimas(AGORA, { sinais: comAbertura(Array.from({ length: 60 }, (_, i) => s('c' + i, 'a', '/', 10 + i))), avisos: [], perfis: Array.from({ length: 60 }, (_, i) => perfil('c' + i)), filmes: null }).contas.length, 40, 'no máximo quarenta linhas')

  const f = a => trocas[a] ?? ler(a)
  igual([/lerUltimas\(db: SupabaseClient[\s\S]{0,700}\.not\('user_id', 'is', null\)/.test(f(LEITURA)), f(LEITURA).includes("nossa: isInternalEmail(p.email) || /@usekineo\\.com$/i.test(p.email)"), f(LEITURA).includes('ultimas: db => lerUltimas(db)')], [true, true, true], 'a leitura traz só quem tem conta e marca as nossas')
  igual(/COM_PESSOAS: NomeDoBloco\[\] = \['pessoas', 'agora', 'ultimas'[,\]]/.test(f(BLOCO)), true, 'a lista com e-mail nunca fica guardada no navegador')
  igual([f(PAINEL).includes("useBloco('ultimas', ULTIMAS_CADA_MS)"), f(PAINEL).includes('<Ultimas q={ultimas.dados} '), f(TELA).includes("c.online ? 'online'")], [true, true, true], 'o quadro está na tela e diz quem está online')
  return erros
}

const certo = provar()
if (certo.length) { console.error('FALHOU', certo); process.exit(1) }
const troca = (f, de, para) => { const t = ler(f); assert.ok(t.includes(de), 'sem alvo: ' + de.slice(0, 60)); return { [f]: t.replace(de, () => para) } }
const DEFEITOS = [
  ['caminho do dia inteiro', troca(ARQ, '> PAUSA_MS)', '> 1e15)')], ['caminho ao contrário', troca(ARQ, 'seus.slice(0, fim).reverse(), telas', 'seus.slice(0, fim), telas')],
  ['tela repetida', troca(ARQ, 'if (telas.at(-1) !== nome) telas.push(nome)', 'telas.push(nome)')], ['aba fechada conta como online', troca(ARQ, 'online: !oculta && sinal', 'online: sinal')],
  ['chamada do servidor vira visita', troca(ARQ, '&& !FORA.test(s.path)', '')], ['conta nossa sem marca', troca(ARQ, 'nossa: p.nossa,', 'nossa: false,')],
  ['zero inventado', troca(ARQ, 'dados.filmes ? dados.filmes.get(p.id) ?? 0 : null', 'dados.filmes?.get(p.id) ?? 0')], ['online não vem primeiro', troca(ARQ, 'Number(b.online) - Number(a.online) || ', '-')],
  ['e-mail guardado no navegador', troca(BLOCO, ", 'ultimas', ", ', ')], ['quadro fora da tela', troca(PAINEL, '<Ultimas q={ultimas.dados} estreito={estreito} />', '')],
]
let pegos = 0
for (const [nome, t] of DEFEITOS) { let e; try { e = provar(t) } catch { e = ['quebrou'] } if (e.length) pegos++; else console.error('NÃO PEGO: ' + nome) }
console.log(`ULTIMAS-CONTAS-2512: certo · ${pegos}/${DEFEITOS.length} defeitos pegos`)
if (pegos !== DEFEITOS.length) process.exit(1)
