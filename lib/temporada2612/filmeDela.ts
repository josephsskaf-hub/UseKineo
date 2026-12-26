// TEMPORADA-2612 — lê do banco o filme da pessoa que vai ser o piloto. O navegador só diz qual é: dono, filme pronto, ficha e foto são conferidos aqui, a cada vez.
import type { SupabaseClient } from '@supabase/supabase-js'
import { carregarHerancaDoFilme1_0612 } from '@/lib/cinematic/herancaPersonagemServer0612'
import { semFamosoNoTextoDoMotor2511 } from '@/lib/hollywood/realPeople'
import { imporElenco, lerFilmePiloto, nomesConferidos, semFilme, type FilmePiloto } from './doFilme'
import type { Conteudo } from './estoque'
import { falaDoRoteiro } from './pedido'

/** null = o filme não é dela, não está pronto, ou não tem personagem que se possa trazer. */
export async function filmePiloto2612(db: SupabaseClient, conta: string, video: string): Promise<FilmePiloto | null> {
  // A leitura troca o nome de gente famosa por "a person". Aqui isso basta para não trazer ninguém: a temporada não pode ser de quem existe.
  let famoso = false
  const h = await carregarHerancaDoFilme1_0612(db, conta, video, n => { const x = semFamosoNoTextoDoMotor2511(n, { contexto: n }); if (x !== n) famoso = true; return x })
  if (!h || famoso) return null
  const v = await db.from('videos').select('script, topic').eq('id', video).eq('user_id', conta).maybeSingle(), x = v.data as { script?: string | null; topic?: string | null } | null
  if (v.error || !x) return null
  return lerFilmePiloto(h, falaDoRoteiro(x.script?.trim() || x.topic?.trim() || ''))
}
type Dela = Extract<Conteudo, { tipo: 'dela' }>
/** O pedido da história dela, com quem é do filme do jeito que o filme o gravou. null = o personagem do filme não pode vir. Sem piloto, ninguém é "do filme". */
export async function comOFilmeDela(db: SupabaseClient, conta: string, c: Dela): Promise<Dela | null> {
  if (!c.piloto) return { ...c, temporada: nomesConferidos(semFilme(c.temporada)) }
  const f = await filmePiloto2612(db, conta, c.piloto), temporada = f && imporElenco(c.temporada, f)
  return f && temporada ? { ...c, temporada, escolhas: { ...c.escolhas, visual: f.visual } } : null
}
