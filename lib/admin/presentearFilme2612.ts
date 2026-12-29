// PRESENTEAR-FILME-2612 — o filme que a casa refez para um cliente entra na Library dele: sem a marca d'água para quem paga, com ela para quem está no grátis.
// O filme da casa sai sempre com a plaqueta "usekineo.com/free"; a cópia limpa dele já existe no bucket privado (KINEO-COPIA-LIMPA-0712). Aqui ela vai para a pasta da pessoa e vira uma linha em `videos`.
// Só o dono chama (app/api/admin/presentear-filme). Só filme da PRÓPRIA conta que está pedindo. Não mexe em crédito, plano ou cobrança, não manda e-mail e não toca nos filmes que a pessoa já tem.
// Na conta grátis (29/12) o presente entra no lugar de um filme que a pessoa já fez (`no_lugar_de`), com a mesma data: assim ele não ocupa a vaga do grátis nem a da semana. Vai a versão com a marca, só quando há prova de que ela
// está no arquivo (o filme refeito por pedaço nasce sem), e a limpa fica no cofre da pessoa: se ela assinar, a marca sai.
import { createHash } from 'node:crypto'
export const EVENTO_FILME_PRESENTEADO_2612 = 'film_gifted_2612'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface FilmeDaCasa2612 { id: string; user_id: string; status: string | null; render_id: string | null; thumbnail_url: string | null; title: string | null; topic: string | null; script: string | null; duration: number | null; quality_mode: string | null; engine_used: string | null; platform: string | null; video_url?: string | null; final_video_url?: string | null }
/** O mesmo filme para a mesma pessoa tem sempre este id: é o nome do arquivo e o render_id da linha, que o banco não deixa repetir. */
export const idDoPresente2612 = (videoId: string, para: string): string => createHash('sha256').update(`presente:${videoId}:${para}`).digest('hex').slice(0, 32).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-8$3-8$4-$5')
export interface PecasDoPresente2612 {
  /** só entre os filmes de quem pede: o de outra conta nem é lido */
  filme: (id: string, dono: string) => Promise<FilmeDaCasa2612 | null>
  conta: (id: string) => Promise<'nao_existe' | 'gratis' | 'paga'>
  /** a data do filme pronto que a pessoa já tem, e que o presente substitui; null = não é dela, ou não existe */
  original: (id: string, para: string) => Promise<string | null>
  /** a montagem deste filme da casa saiu com a plaqueta */
  temMarca: (render: string) => Promise<boolean>
  /** a linha já entregue a esta pessoa, se houver */
  entregue: (presente: string) => Promise<string | null>
  /** a cópia sem marca; null = não existe. No ensaio só olha, não guarda nada */
  limpa: (render: string, soOlhar: boolean) => Promise<string | null>
  /** leva o filme (e a capa) para a pasta da pessoa; devolve os endereços públicos. `marcado` = o arquivo com a marca, que vai no lugar do limpo; o limpo fica guardado para ela */
  levar: (caminhoLimpo: string, capa: string | null, para: string, novo: string, marcado: string | null) => Promise<{ video: string; capa: string | null }>
  /** null = outra confirmação gravou primeiro */
  gravar: (linha: Record<string, unknown>) => Promise<string | null>
  evento: (para: string, dados: Record<string, unknown>) => Promise<void>
}
export interface PedidoDoPresente2612 { video_id?: unknown; para?: unknown; titulo?: unknown; confirmar?: unknown; no_lugar_de?: unknown }

export async function presentearFilme2612(dono: string, p: PedidoDoPresente2612, x: PecasDoPresente2612): Promise<{ status: number; corpo: Record<string, unknown> }> {
  const erro = (status: number, motivo: string) => ({ status, corpo: { erro: motivo } })
  if (typeof p.video_id !== 'string' || !UUID.test(p.video_id) || typeof p.para !== 'string' || !UUID.test(p.para)) return erro(400, 'pedido_invalido')
  const de = p.video_id.toLowerCase(), para = p.para.toLowerCase(), confirmado = p.confirmar === true
  if (para === dono.toLowerCase()) return erro(400, 'a_propria_conta')
  const titulo = typeof p.titulo === 'string' ? p.titulo.replace(/\s+/g, ' ').trim().slice(0, 120) : ''
  const f = await x.filme(de, dono)
  if (!f || f.user_id !== dono) return erro(404, 'filme_nao_e_da_casa')
  if (f.status !== 'completed' || !f.render_id) return erro(409, 'filme_nao_esta_pronto')
  if (f.quality_mode !== 'cinematic_ai') return erro(409, 'so_filme_standard') // a tela antiga chama de "com marca" todo fast de custo zero
  const conta = await x.conta(para)
  if (conta === 'nao_existe') return erro(404, 'conta_nao_existe')
  let marcado: string | null = null, feitoEm: string | null = null
  if (conta === 'gratis') {
    const data = typeof p.no_lugar_de === 'string' && UUID.test(p.no_lugar_de) ? await x.original(p.no_lugar_de.toLowerCase(), para) : null
    if (!data || !Number.isFinite(Date.parse(data))) return erro(409, 'gratis_so_no_lugar_de_um_filme_dela')
    feitoEm = new Date(Date.parse(data) + 1000).toISOString()
    marcado = f.final_video_url || f.video_url || null
    if (!marcado || !(await x.temMarca(f.render_id))) return erro(409, 'sem_copia_com_marca')
  }
  const presente = idDoPresente2612(de, para)
  if (await x.entregue(presente)) return erro(409, 'ja_entregue')
  const limpa = await x.limpa(f.render_id, !confirmado)
  if (!limpa) return erro(409, 'sem_copia_limpa')
  const linha = { user_id: para, render_id: presente, status: 'completed', platform: f.platform ?? 'YouTube Shorts', title: titulo || f.title, topic: f.topic, script: f.script, duration: f.duration, quality_mode: f.quality_mode, engine_used: f.engine_used, credits_used: 0 }
  if (!confirmado) return { status: 200, corpo: { ensaio: true, titulo: linha.title, segundos: linha.duration, creditos: 0, marca: !!marcado } }
  const urls = await x.levar(limpa, f.thumbnail_url, para, presente, marcado)
  const id = await x.gravar({ ...linha, video_url: urls.video, thumbnail_url: urls.capa, ...(feitoEm ? { created_at: feitoEm } : {}) })
  if (!id) return erro(409, 'ja_entregue')
  await x.evento(para, { de: f.id, video_id: id, segundos: linha.duration, marca: !!marcado })
  return { status: 200, corpo: { ensaio: false, video_id: id, video_url: urls.video } }
}
