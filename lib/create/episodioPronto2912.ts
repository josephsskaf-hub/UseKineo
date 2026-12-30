import { IDEIA_MAX_CHARS } from '@/lib/proximoEpisodioLink'
import { directionFromLine } from '@/lib/growth/filmDirections'
import { CAST, STORY_ENDINGS } from '@/lib/growth/episodeInstructions' // as terminações de ideiaDoProximoEpisodio, as de hoje e as dos links antigos

export const EPISODIO_PRONTO_2912 = 'public' as 'off' | 'casa' | 'public'

const ABREVIADO = /(?:^|[\s(])(?:Mrs?|Ms|Mx|Drs?|Dra|Sr|Sra|Jr|St|Prof|Capt|Lt|Sgt|Col|Gen|Rev|Mme|Mlle)$|^(?:\p{Lu}\. ?)*\p{Lu}$/u

/** O formato sozinho não distingue uma edição dentro da história. Compare também com a chegada, sem trim. */
export function lerEpisodioPronto(texto: string, original = texto) {
  if (texto !== original || texto.length > IDEIA_MAX_CHARS || /\r|[^\S\n ]|  /.test(texto)) return null
  const linhas = texto.split('\n')
  const inicio = /^Episode ([1-9]\d*) of my series(?: "([^"“”]{1,90})")?\.$/.exec(linhas.shift() ?? '')
  if (!inicio || !Number.isSafeInteger(Number(inicio[1])) || Number(inicio[1]) < 2) return null
  const serie = inicio[2] ?? ''
  if (serie !== serie.trim()) return null
  // Um dos três cartões de "What happens next?": a direção fecha o texto, depois do fim do filme anterior.
  const direcao = directionFromLine(linhas[linhas.length - 1])
  if (direcao) {
    linhas.pop()
    if (/^Previous ending: .{1,180}$/.test(linhas[linhas.length - 1] ?? '')) linhas.pop()
  }
  const fim = linhas.pop()
  if (fim === CAST) {
    if (!/^Main character: .{1,240}\.$/.test(linhas.shift() ?? '')) return null
    if (/^Also in the story: .{1,240}\.$/.test(linhas[0])) linhas.shift()
  } else if (!STORY_ENDINGS.has(fim ?? '')) return null
  if (/^Story so far: .{1,280}$/.test(linhas[0])) linhas.shift()
  if (direcao) return linhas.length ? null : { numero: Number(inicio[1]), serie, titulo: direcao.label, gancho: direcao.idea, daCasa: true as const }
  if (linhas.length !== 1 || !linhas[0].startsWith('This episode: ')) return null
  const corpo = linhas[0].slice('This episode: '.length)
  // "Dr. Elias Returns. The town…": o ponto da abreviação não fecha o título.
  let ponto = corpo.indexOf('. ')
  while (ponto > 0 && ABREVIADO.test(corpo.slice(0, ponto))) ponto = corpo.indexOf('. ', ponto + 2)
  if (corpo.length > 520 || corpo !== corpo.trim() || ponto < 1) return null
  return { numero: Number(inicio[1]), serie, titulo: corpo.slice(0, ponto), gancho: corpo.slice(ponto + 2), daCasa: false as const }
}
