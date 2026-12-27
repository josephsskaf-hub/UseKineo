// PRESENTEAR-FILME-2612 — o filme que a casa refez para um cliente entra na Library dele, sem a marca d'água.
// O filme da casa sai sempre com a plaqueta "usekineo.com/free"; a cópia limpa dele já existe no bucket privado (KINEO-COPIA-LIMPA-0712). Aqui ela vai para a pasta da pessoa e vira uma linha em `videos`.
// Só o dono chama (app/api/admin/presentear-filme). Só filme da PRÓPRIA conta que está pedindo. Não mexe em crédito, plano ou cobrança, não manda e-mail e não toca nos filmes que a pessoa já tem.
export const EVENTO_FILME_PRESENTEADO_2612 = 'film_gifted_2612'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface FilmeDaCasa2612 { id: string; user_id: string; status: string | null; render_id: string | null; thumbnail_url: string | null; title: string | null; topic: string | null; script: string | null; duration: number | null; quality_mode: string | null; engine_used: string | null; platform: string | null }
export interface PecasDoPresente2612 {
  filme: (id: string) => Promise<FilmeDaCasa2612 | null>
  conta: (id: string) => Promise<boolean>
  /** já entregue antes a esta pessoa? */
  entregue: (videoId: string, para: string) => Promise<boolean>
  /** a cópia sem marca, com espera curta se ainda não foi guardada; null = não existe */
  limpa: (render: string) => Promise<string | null>
  /** leva a cópia limpa (e a capa) para a pasta da pessoa; devolve os endereços públicos */
  levar: (caminhoLimpo: string, capa: string | null, para: string, novo: string) => Promise<{ video: string; capa: string | null }>
  gravar: (linha: Record<string, unknown>) => Promise<string>
  evento: (para: string, dados: Record<string, unknown>) => Promise<void>
  novoId: () => string
}
export interface PedidoDoPresente2612 { video_id?: unknown; para?: unknown; titulo?: unknown; confirmar?: unknown }

export async function presentearFilme2612(dono: string, p: PedidoDoPresente2612, x: PecasDoPresente2612): Promise<{ status: number; corpo: Record<string, unknown> }> {
  const erro = (status: number, motivo: string) => ({ status, corpo: { erro: motivo } })
  if (typeof p.video_id !== 'string' || !UUID.test(p.video_id) || typeof p.para !== 'string' || !UUID.test(p.para)) return erro(400, 'pedido_invalido')
  if (p.para === dono) return erro(400, 'a_propria_conta')
  const titulo = typeof p.titulo === 'string' ? p.titulo.replace(/\s+/g, ' ').trim().slice(0, 120) : ''
  const f = await x.filme(p.video_id)
  if (!f || f.user_id !== dono) return erro(404, 'filme_nao_e_da_casa')
  if (f.status !== 'completed' || !f.render_id) return erro(409, 'filme_nao_esta_pronto')
  if (!(await x.conta(p.para))) return erro(404, 'conta_nao_existe')
  if (await x.entregue(f.id, p.para)) return erro(409, 'ja_entregue')
  const limpa = await x.limpa(f.render_id)
  if (!limpa) return erro(409, 'sem_copia_limpa')
  const linha = { user_id: p.para, status: 'completed', platform: f.platform ?? 'YouTube Shorts', title: titulo || f.title, topic: f.topic, script: f.script, duration: f.duration, quality_mode: f.quality_mode, engine_used: f.engine_used, credits_used: 0 }
  if (p.confirmar !== true) return { status: 200, corpo: { ensaio: true, titulo: linha.title, segundos: linha.duration, creditos: 0 } }
  const novo = x.novoId(), urls = await x.levar(limpa, f.thumbnail_url, p.para, novo)
  const id = await x.gravar({ ...linha, video_url: urls.video, thumbnail_url: urls.capa })
  await x.evento(p.para, { de: f.id, video_id: id, segundos: linha.duration })
  return { status: 200, corpo: { ensaio: false, video_id: id, video_url: urls.video } }
}
