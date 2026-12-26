// KINEO-PLACAR-FILME-GRATIS-1611 [CEO 16/11, Semana 1: placar diário do 1º filme grátis no /admin, nota do
// Gemini desde 26/12, KINEO-ADMIN-NOTA-GEMINI-2612] — guardião sem rede. A conta (só 1º filme, % sobre os que têm nota, sem nota,
// defeitos, motor, dia de Brasília, 168 h), a leitura (só plano grátis, sem conta interna, só nota do Gemini vale) e a porta da rota (só administrador). Mutantes ficam vermelhos.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let falhas = 0
const checa = (n, c) => { console.log((c ? '  ok  ' : '  FALHA ') + n); if (!c) falhas++ }
const P = createOfflineLoader()('lib/admin/placarFilmeGratis.ts')

const AGORA = Date.parse('2026-11-16T22:45:00Z') // 19:45 em Brasília
const f = (o) => ({ id: o.id ?? Math.random().toString(36).slice(2), criadoEm: o.t, motor: o.motor ?? 'kling4', primeiro: o.primeiro ?? true, nota: o.rev ?? null, defeitos: o.def ?? [] })
const FILMES = [
  f({ t: '2026-11-16T20:00:00Z', rev: 8 }),
  f({ t: '2026-11-16T12:00:00Z', rev: 5, def: ['CENA_FORA_DO_PEDIDO', 'PERSONAGEM_TROCOU'] }),
  f({ t: '2026-11-16T10:00:00Z', rev: 9, motor: 'h3_max_turbo' }), // alarme falso
  f({ t: '2026-11-16T09:00:00Z', rev: null }), // sem nota
  f({ t: '2026-11-16T02:00:00Z', rev: 6, def: ['CENA_FORA_DO_PEDIDO'] }), // 23h de 15/11 em Brasília; ruim que escapou
  f({ t: '2026-11-15T15:00:00Z', rev: 7, def: ['REPETICAO', 'CENA_FORA_DO_PEDIDO', 'CENA_FORA_DO_PEDIDO'] }),
  f({ t: '2026-11-15T15:00:00Z', rev: 10, primeiro: false }), // 2º filme da pessoa: fora
  f({ t: '2026-11-09T21:00:00Z', rev: 2 }), // 7 dias e 1h45 atrás: fora das 168 h
]
const pl = P.montarPlacar(FILMES, AGORA)
checa('espera só dos primeiros filmes, a partir da entrega', pl.fila.pendentes === 1 && pl.fila.esperaMin === 825)
const at = minutes => new Date(AGORA - minutes*60000).toISOString()
const fila = P.montarPlacar([f({ t:at(1) }),f({ t:at(5) }),f({ t:at(4) }),f({ t:at(1900) }),
  f({ t:at(-1) }),f({ t:at(3000),primeiro:false }),f({ t:at(10081) })],AGORA)
checa('fila atravessa a meia-noite e descarta futuros e antigos',fila.fila.esperaMin === 1900 && fila.fila.pendentes === 4)
checa('dia só com filme sem nota não inventa média',fila.dias[0].semNota === 3 && fila.dias[0].media === null)
checa('sem espera fictícia',P.montarPlacar([],AGORA).fila.esperaMin === null)
const s = pl.semana
checa('meta de 70%', pl.meta === 70)
checa('7 dias contam só 1ºs filmes dentro das 168 h', s.filmes === 6)
checa('sem nota contado à parte', s.semNota === 1 && s.comNota === 5)
checa('nota ≥ 8 e % sobre quem tem nota', s.oitoOuMais === 2 && s.pct === 40)
checa('média só de quem tem nota (8+5+9+6+7)/5', s.media === 7)
checa('defeitos: mais frequente primeiro, repetido no mesmo filme conta 1', s.defeitos[0].codigo === 'CENA_FORA_DO_PEDIDO' && s.defeitos[0].n === 3 && s.defeitos.length === 3)
const k4 = s.motores.find((m) => m.motor === 'kling4'), h3 = s.motores.find((m) => m.motor === 'h3_max_turbo')
checa('quebra por motor', k4.filmes === 5 && k4.comNota === 4 && k4.oitoOuMais === 1 && h3.filmes === 1 && h3.oitoOuMais === 1)
checa('sem avaliador automático na conta', !('auto' in s) && !('comPrevia' in pl.fila))
checa('7 linhas de dia, hoje primeiro', pl.dias.length === 7 && pl.dias[0].rotulo === 'Hoje' && pl.dias[0].chave === '2026-11-16' && pl.dias[6].chave === '2026-11-10')
checa('dia de Brasília: 02:00 UTC de 16/11 cai em 15/11', pl.dias[0].filmes === 4 && pl.dias[1].filmes === 2 && pl.dias[1].rotulo === '15/11')
checa('dia sem filme: tudo vazio, sem %', pl.dias[3].filmes === 0 && pl.dias[3].pct === null && pl.dias[3].media === null)
checa('leitura começa no dia mais velho ou 168 h antes', P.inicioDaLeitura(AGORA) === '2026-11-09T22:45:00.000Z')

const mut = (de, para) => createOfflineLoader({ source: (rel, t) => (rel === 'lib/admin/placarFilmeGratis.ts' ? t.replace(de, para) : t) })('lib/admin/placarFilmeGratis.ts')
checa('mutante sem o filtro de 1º filme fica vermelho', mut('filmes.filter((f) => f.primeiro)', 'filmes').montarPlacar(FILMES, AGORA).semana.filmes !== 6)
checa('mutante de % sobre todos (com os sem nota) fica vermelho', mut('(100 * oito) / notados.length', '(100 * oito) / filmes.length').montarPlacar(FILMES, AGORA).semana.pct !== 40)
checa('mutante de dia em UTC fica vermelho', mut('const BRASILIA_MS = -3 * 3600_000', 'const BRASILIA_MS = 0').montarPlacar(FILMES, AGORA).dias[0].filmes !== 4)

// Leitura: banco falso com os filtros que a rota usa.
const T = {
  videos: [
    { id: 'v1', user_id: 'u1', created_at: '2026-11-16T20:00:00Z', engine_used: 'kling4', video_url: 'L1', quality_mode: 'cinematic_ai', status: 'completed' },
    { id: 'v2', user_id: 'u2', created_at: '2026-11-16T19:00:00Z', engine_used: 'kling4', video_url: 'L2', quality_mode: 'cinematic_ai', status: 'completed' },
    { id: 'v3', user_id: 'u3', created_at: '2026-11-16T18:00:00Z', engine_used: 'kling4', video_url: 'L3', quality_mode: 'cinematic_ai', status: 'completed' }, // pago
    { id: 'v4', user_id: 'u4', created_at: '2026-11-16T17:00:00Z', engine_used: 'kling4', video_url: 'L4', quality_mode: 'cinematic_ai', status: 'completed' }, // interno
    { id: 'v5', user_id: 'u5', created_at: '2026-11-16T16:00:00Z', engine_used: 'kling4', video_url: 'L5', quality_mode: 'cinematic_ai', status: 'completed' }, // já tinha vídeo antes
    { id: 'v0', user_id: 'u5', created_at: '2026-10-01T16:00:00Z', engine_used: 'kling4', video_url: 'L0', quality_mode: 'clip', status: 'completed' },
    { id: 'v6', user_id: 'u6', created_at: '2026-11-16T15:00:00Z', engine_used: null, video_url: 'L6', quality_mode: 'clip', status: 'completed' }, // clipe
    { id: 'v7', user_id: 'u1', created_at: '2026-11-16T21:00:00Z', engine_used: 'kling4', video_url: 'L7', quality_mode: 'cinematic_ai', status: 'failed' },
  ],
  profiles: [
    { id: 'u1', plan: 'free', email: 'a@cliente.com' }, { id: 'u2', plan: 'free', email: 'b@cliente.com' }, { id: 'u3', plan: 'starter', email: 'c@cliente.com' },
    { id: 'u4', plan: 'free', email: 'josephsskaf@gmail.com' }, { id: 'u5', plan: 'free', email: 'e@cliente.com' }, { id: 'u6', plan: 'free', email: 'f@cliente.com' },
  ],
  film_review_notes: [
    { produto:'filme', link: 'L1', nota: '8.0', defeitos: [], fonte: 'gemini' },
    { produto:'clipe', link:'L1', nota: 1, defeitos: [], fonte:'revisor' },
    { produto:'filme', link: 'L2', nota: 3, defeitos: ['ANATOMIA'], fonte: 'auto' }, // nota do juiz automático: não vale
    { produto:'filme', link: 'L2', nota: 9, defeitos: [], fonte: 'revisor' }, // nota do revisor antigo: não vale
    { produto:'filme', link: 'L2', nota: 9, defeitos: [], fonte: null },
  ],
  events: [
    { id: 'e1', name: 'nota_auto', session_id: 'v1', created_at: '2026-11-16T20:05:00Z', metadata: { version: 'nota_auto_v3_regua19', score: 6 } },
    { id: 'e2', name: 'nota_auto', session_id: 'v1', created_at: '2026-11-16T20:09:00Z', metadata: { version: 'nota_auto_v3_regua19', score: 9 } },
    { id: 'e3', name: 'nota_auto', session_id: 'v2', created_at: '2026-11-16T19:05:00Z', metadata: { version: 'nota_auto_v2', score: 2 } },
  ],
}
const tabelasLidas = []
function falsoBanco() {
  return {
    from(tabela) {
      tabelasLidas.push(tabela)
      const filtros = []; let colunas = ''
      const q = {
        select(c) { colunas = c; return q },
        eq(c, v) { filtros.push((r) => (c.startsWith("metadata->>") ? r.metadata?.[c.slice(11)] : r[c]) === v); return q },
        gte(c, v) { filtros.push((r) => r[c] >= v); return q },
        lt(c, v) { filtros.push((r) => r[c] < v); return q },
        in(c, vs) { filtros.push((r) => vs.includes(r[c])); return q },
        order() { return q },
        range(a, b) {
          const linhas = T[tabela].filter((r) => filtros.every((fn) => fn(r))).slice(a, b + 1).map((r) => {
            if (tabela !== 'events') return r
            return { ...r, score: r.metadata.score, nota: r.metadata.nota, versao: r.metadata.version }
          })
          return Promise.resolve({ data: linhas, error: null })
        },
      }
      void colunas
      return q
    },
  }
}
const L = createOfflineLoader()('lib/admin/placarFilmeGratisLeitura.ts')
const lidos = await L.lerFilmesDoPlacar(falsoBanco(), AGORA)
const rows = T.film_review_notes.length
T.film_review_notes.push(...[
  {nota:0,fonte:'gemini', updated_at:at(4)}, {nota:8,fonte:'revisor',updated_at:at(9)},
  {nota:10,fonte:'auto',updated_at:at(1)}, {nota:20,fonte:'gemini',updated_at:at(2)},
].map(n=>({...n,link:'L1',produto:'filme',defeitos:[]})))
const latest = await L.lerFilmesDoPlacar(falsoBanco(),AGORA)
checa('prevalece a nota principal válida mais recente inclusive zero, em qualquer ordem', latest.find(v=>v.id==='v1').nota===0)
T.film_review_notes.length=rows
const withBlocks = falsoBanco()
withBlocks.auth = {admin:{getUserById:async id=>({data:{user:{id,banned_until:id==='u1'?'2099-01-01T00:00:00Z':null}}})}}
const eligible = await L.lerFilmesDoPlacar(withBlocks, AGORA)
checa('sem notas de contas bloqueadas', eligible.map(x=>x.id).sort().join()==='v2,v5')
const porId = Object.fromEntries(lidos.map((x) => [x.id, x]))
checa('só filme (cinematic_ai) concluído de conta grátis e não interna', lidos.map((x) => x.id).sort().join() === 'v1,v2,v5')
checa('nota do Gemini pelo link', porId.v1.nota === 8 && porId.v1.primeiro === true)
checa('nota do avaliador automático não conta', porId.v2.nota === null)
checa('nota do revisor antigo, com ou sem fonte escrita, não conta', porId.v2.nota === null)
checa('a leitura não pede mais os eventos do avaliador', !tabelasLidas.includes('events'))
checa('quem já tinha vídeo antes não é 1º filme', porId.v5.primeiro === false)

// Porta da rota e lugar no painel.
function rotaAdmin(admin) {
  const rota = createOfflineLoader({ mocks: {
    'next/server': { NextResponse: { json: (body, o = {}) => ({ status: o.status ?? 200, body }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { email: 'x@y' } } }) } }) },
    '../_shared/db': { isAdminEmail: () => admin, serviceClient: () => falsoBanco() },
  }, globals: { Date } })('app/api/admin/placar-filme-gratis/route.ts')
  return rota.GET
}
const chamaRota=admin=>rotaAdmin(admin)()
checa('rota recusa quem não é administrador', (await chamaRota(false)).status === 403)
const ok = await chamaRota(true)
checa('rota devolve o placar ao administrador', ok.status === 200 && ok.body.meta === 70 && Array.isArray(ok.body.dias))
const agoraReal=Date.now
let relogio=AGORA
Date.now=()=>relogio
try {
  const ler=rotaAdmin(true)
  const sinal={headers:{get:nome=>nome==='X-Admin-Read'?'changed':null}}
  const gerado=async req=>(await ler(req)).body.geradoEm
  const inicio=await gerado()
  relogio+=14999
  checa('sinais repetidos dividem a primeira leitura',await gerado(sinal)===inicio)
  relogio++
  checa('sem sinal preserva o cache normal',await gerado()===inicio)
  const mudou=await gerado(sinal)
  checa('atualiza após sinal sem esperar o minuto',mudou===new Date(relogio).toISOString() && mudou!==inicio)
  relogio+=60000
  checa('mesmo sem sinal relê no minuto seguinte',await gerado()!==mudou)
} finally { Date.now=agoraReal }
const painel = fs.readFileSync('components/LiveNowPanel.tsx', 'utf8')
const lugar = painel.indexOf('<PlacarFilmeGratis />')
checa('placar em largura cheia, depois do tráfego e antes da atividade', lugar > painel.indexOf('<CheckoutHonestoCard') && lugar < painel.indexOf('className="lnp-atividade"'))
const tela = fs.readFileSync('components/admin/PlacarFilmeGratis.tsx', 'utf8')
checa('rótulo diz a fonte (Gemini) e "Sem nota ainda", sem a automática', tela.includes('nota do Gemini') && tela.includes('Sem nota ainda') && !/em prova|automática|Aguardando|revisor/i.test(tela))
const mutanteFonte = createOfflineLoader({ source: (rel, x) => (rel === 'lib/admin/placarFilmeGratisLeitura.ts' ? x.replace("n.fonte !== 'gemini'", "n.fonte === 'auto'") : x) })('lib/admin/placarFilmeGratisLeitura.ts')
checa('mutante que aceita o revisor fica vermelho', (await mutanteFonte.lerFilmesDoPlacar(falsoBanco(), AGORA)).find((v) => v.id === 'v2').nota !== null)
// Coerência: a data da última leitura de imagem dos filmes, mesmo fora da janela; falha do banco não derruba a página.
const R = createOfflineLoader()('lib/admin/regua95Painel.ts')
const passos = []
const bancoImagem = (resposta) => ({ from: (t0) => { const q = {}; for (const m of ['select', 'eq', 'order']) q[m] = (...a) => { passos.push([m, ...a]); return q }; q.limit = async () => resposta; passos.push(['from', t0]); return q } })
checa('data da última leitura de imagem', await R.ultimaImagemDosFilmes2612(bancoImagem({ data: [{ created_at: '2026-12-26T07:37:51.384977+00:00' }], error: null })) === '2026-12-26T07:37:51.384977+00:00' && passos.some((p) => p[1] === 'name' && p[2] === 'pixel_score') && passos.some((p) => p[1] === 'metadata->>product' && p[2] === 'filme'))
checa('sem leitura ou com falha: sem data inventada', await R.ultimaImagemDosFilmes2612(bancoImagem({ data: [], error: null })) === null && await R.ultimaImagemDosFilmes2612(bancoImagem({ data: null, error: { message: 'x' } })) === null)
// O painel por dia, as semanas e a lista de pessoas: 6 do revisor, 4 sem fonte, 3 da automática e 10 do Gemini, em filmes distintos do mesmo dia = média 10.
const painelLe = async (troca) => {
  const hoje = Date.parse('2026-12-26T15:00:00Z'), quando = '2026-12-26T12:00:00Z', perfil = (i) => ({ id: 'p' + i, email: `p${i}@cliente.com`, created_at: '2026-12-26T11:00:00Z', signup_country: 'US' })
  const B = { profiles: [0, 1, 2, 3].map(perfil), videos: [0, 1, 2, 3].map((i) => ({ id: 'f' + i, user_id: 'p' + i, created_at: quando, video_url: 'U' + i, status: 'completed', quality_mode: 'cinematic_ai' })),
    film_review_notes: [['revisor', 6], [null, 4], ['auto', 3], ['gemini', 10]].map(([fonte, nota], i) => ({ link: 'U' + i, nota, fonte, quando, produto: 'filme' })), events: [] }
  const banco = { from: (tab) => { let xs = [...(B[tab] ?? [])]; const q = new Proxy({}, { get: (_, m) => m === 'then' ? (ok) => ok({ data: xs, error: null, count: xs.length }) : m === 'eq' ? (c, v) => { xs = xs.filter((x) => !(c in x) || x[c] === v); return q } : m === 'neq' ? (c, v) => { xs = xs.filter((x) => x[c] !== null && x[c] !== v); return q } : m === 'in' ? (c, v) => { xs = xs.filter((x) => v.includes(x[c])); return q } : m === 'or' ? () => { if (tab === 'profiles') xs = []; return q } : () => q }); return q }, rpc: async () => ({ data: [], error: null }) }
  const lib = createOfflineLoader({ mocks: { '@/lib/stripe': {}, '@/lib/supabase/readAll': { readAll: async (faz) => ({ data: (await faz()).data ?? [] }) } }, globals: { Date }, source: (rel, x) => (troca && rel === 'lib/admin/painel/leitura.ts' ? x.split(".eq('fonte', 'gemini')").join(".neq('fonte', 'auto')") : x) })('lib/admin/painel/leitura.ts')
  return { dias: await lib.lerDias(banco, hoje), pessoas: await lib.lerPessoas(banco, hoje) }
}
const resumo = ({ dias, pessoas }) => { const d = dias.dias.at(-1); return JSON.stringify([d.dia, d.filmes, d.notas, d.soma, (JSON.stringify(pessoas).match(/"nota":\d+/g) ?? []).sort()]) }
const pn = resumo(await painelLe(false))
if (process.env.VER) console.log(pn)
checa('painel por dia e pessoas: só a nota do Gemini entra (1 nota, soma 10, 4 filmes)', pn === JSON.stringify(['2026-12-26', 4, 1, 10, ['"nota":10']]))
checa('mutante do painel que aceita o revisor fica vermelho', resumo(await painelLe(true)) !== pn)
const coerencia = fs.readFileSync('app/admin/coerencia/page.tsx', 'utf8')
checa('a página de coerência mostra a data', coerencia.includes('imagem-ultima-leitura') && coerencia.includes('última leitura em'))

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nPASS placar-filme-gratis-1611')
process.exit(falhas ? 1 : 0)
