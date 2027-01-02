import type { SupabaseClient } from '@supabase/supabase-js'
import { COMECOU_FILME, DIA_MS } from './contas'
import { quemFez, SINAIS_FILME, type FilmeEntregue, type SinalFilme } from './quemFez0201'

const MAX_FILMES = 600
const PRAZO = 8_000
type Video = Pick<FilmeEntregue, 'id' | 'user_id' | 'created_at' | 'title' | 'render_id' | 'engine_used' | 'duration' | 'thumbnail_url'> & {
  video_url: string | null; final_video_url: string | null
}
type Perfil = Pick<FilmeEntregue, 'email' | 'plan' | 'has_paid' | 'video_credits'> & {
  id: string; signup_country: string | null; last_country: string | null
}
type Nota = { link: string; nota: number | null }
const iso = (t: number) => new Date(t).toISOString()
const link = (v: Video) => v.final_video_url || v.video_url
const falha = () => new Error('Filmes sem leitura')

// O segundo pedido reúne as três coleções. Não há vínculo de chave estrangeira entre nota e vídeo.
// O limite por página do GraphQL é 30. As páginas têm ordem total e compartilham a mesma leitura.
function paginas<T>(tabela: string, filtro: string, campos: string, ordem: string, maximo: number, alias = tabela) {
  const nomes = Array.from({ length: Math.ceil(maximo / 30) }, (_, i) => alias + i)
  const consulta = nomes.map((nome, i) =>
    `${nome}: ${tabela}Collection(first:30,offset:${30 * i},filter:{${filtro}},orderBy:[${ordem}]){edges{node{${campos}}} pageInfo{hasNextPage}}`).join('\n')
  function linhas(dados: Record<string, { edges: { node: T }[]; pageInfo: { hasNextPage: boolean } }>) {
    const itens: T[] = []
    for (const nome of nomes) {
      const pagina = dados[nome]
      if (!Array.isArray(pagina?.edges) || typeof pagina.pageInfo?.hasNextPage !== 'boolean') throw falha()
      itens.push(...pagina.edges.map(l => l.node))
      if (!pagina.pageInfo.hasNextPage) return itens
      if (pagina.edges.length !== 30) throw falha()
    }
    throw falha()
  }
  return { consulta, linhas }
}

async function detalhes(filmes: Video[], agora: number, signal: AbortSignal) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base || !chave) throw falha()
  const ids = [...new Set(filmes.map(f => f.user_id))]
  const links = [...new Set(filmes.map(link).filter(Boolean))]
  const perfis = paginas<Perfil>('profiles', 'id:{in:$ids}', 'id email plan has_paid video_credits signup_country last_country', '{id:AscNullsLast}', ids.length)
  const notas = paginas<Nota>('film_review_notes', 'link:{in:$links} produto:{eq:"filme"} fonte:{eq:"gemini"}', 'link nota', '{link:AscNullsLast}', Math.max(1, links.length))
  const desde = Math.min(...filmes.map(f => Date.parse(f.created_at))) - DIA_MS
  const periodo = `created_at:{gte:"${iso(desde)}",lte:"${iso(agora)}"}`
  const ordem = '{created_at:AscNullsLast},{id:AscNullsLast}'
  // O pedido só fornece o relógio e a ligação com a montagem. Não carregar o conteúdo dele.
  const pedidos = paginas<Omit<SinalFilme, 'metadata'>>('events',
    `${periodo} name:{eq:"${COMECOU_FILME}"} user_id:{in:$ids}`, 'name user_id session_id created_at',
    ordem, Math.min(900, 30 + 2 * filmes.length), 'pedidos')
  const eventos = paginas<SinalFilme>('events',
    `${periodo} name:{in:$nomes}
    or:[{user_id:{in:$ids}},{name:{eq:"video_ready_email_watched"},session_id:{in:$videos}}]`,
    'name user_id session_id created_at metadata', ordem, Math.min(5100, 120 + 18 * filmes.length))
  const query = `query QuemFez($ids:[UUID!]!,$links:[String!]!,$nomes:[String!]!,$videos:[String!]!){
    ${perfis.consulta}
    ${notas.consulta}
    ${pedidos.consulta}
    ${eventos.consulta}
  }`
  const resposta = await fetch(new URL('/graphql/v1', base), {
    method: 'POST', cache: 'no-store', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json', apikey: chave, Authorization: 'Bearer ' + chave },
    body: JSON.stringify({ query, variables: { ids, links, nomes: SINAIS_FILME.filter(n => n !== COMECOU_FILME), videos: filmes.map(f => f.id) } }),
  })
  if (!resposta.ok) throw falha()
  const { data, errors } = await resposta.json()
  if (!data || errors?.length || signal.aborted) throw falha()
  const perfil = new Map(perfis.linhas(data).map(p => [p.id, p]))
  if (!perfil.size) throw falha()
  const nota = new Map(notas.linhas(data).map(n => [n.link, n.nota]))
  const sinais = eventos.linhas(data).map(e => typeof e.metadata === 'string' ? { ...e, metadata: JSON.parse(e.metadata) } : e)
  for (const p of pedidos.linhas(data)) sinais.push({ ...p, metadata: null })
  return quemFez(filmes.flatMap(f => {
    const p = perfil.get(f.user_id)
    return p ? [{ ...p, ...f, pais: p.last_country || p.signup_country, nota: nota.get(link(f) ?? '') ?? null }] : []
  }), sinais, agora)
}

export async function lerQuemFez(db: SupabaseClient, agora = Date.now()) {
  const controle = new AbortController()
  const prazo = setTimeout(() => controle.abort(), PRAZO)
  try {
    const { data, error } = await db.from('videos')
      .select('id,user_id,created_at,title,render_id,engine_used,duration,thumbnail_url,video_url,final_video_url')
      .eq('status', 'completed').not('user_id', 'is', null)
      .gte('created_at', iso(agora - 14 * DIA_MS)).lte('created_at', iso(agora))
      .order('created_at', { ascending: false }).limit(MAX_FILMES + 1).abortSignal(controle.signal)
    if (error || !data || data.length > MAX_FILMES || controle.signal.aborted) throw falha()
    return data.length ? await detalhes(data, agora, controle.signal) : quemFez([], [], agora)
  } finally { clearTimeout(prazo) }
}
