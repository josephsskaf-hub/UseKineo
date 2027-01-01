import { iniciosDasFalas2612, type PalavraDaVoz2612 } from './corteNaFala2612'
import { ESPECIES_DA_FOLHA, type FichaDePersonagem } from './folhaDePersonagem'
import { GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL } from './trialOmni0212'
import type { BlocoOmni0612 } from './omniMultiBloco0612'

export const TOMADA_LONGA_0101: 'internal' | 'off' = 'internal'
const letras = (s: string) => Array.from(s.normalize('NFC')).length
const teto = Math.floor(15 * 16.8)
type Parte = { lugar: string; acoes: string[]; falas: string[]; texto: string; letras: number }
type Filme = { personagem: 'ficha' | 'abertura'; ficha: FichaDePersonagem; partes: Parte[]; narracao: string }

export function lerTomadas0101(b: Record<string, unknown>, casa: boolean, chave: typeof TOMADA_LONGA_0101 = TOMADA_LONGA_0101) {
  if (!casa || chave !== 'internal' || b.tomada_longa_0101 === undefined) return null
  const personagem = (b.tomada_longa_0101 as { personagem?: unknown } | null)?.personagem
  const erro = { error: 'Use two takes with three actions and lines each, then one character.', reason: 'tomadas_formato' }
  if ((personagem !== 'ficha' && personagem !== 'abertura') || b.duration !== 30 ||
      b.voice_mode !== 'narrator' || b.engine !== 'seedance' || typeof b.prompt !== 'string' ||
      (b.aspect !== undefined && b.aspect !== '9:16') || b.como_cliente || b.characterId || b.own_voiceover || b.dialogue_or_ask || b.series_parent_video_id ||
      (b.dry_run !== undefined && typeof b.dry_run !== 'boolean')) return erro
  const linhas = b.prompt.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const quem = /^\[Character\]\s+([^:]{1,40}):\s+(.{1,250})$/.exec(linhas[8] ?? '')
  if (linhas.length !== 9 || !quem) return erro
  const partes: Parte[] = []
  for (const i of [0, 1]) {
    const local = /^\[Take ([12])\]\s+place:\s+(.{1,200})$/.exec(linhas[i * 4])
    if (!local || +local[1] !== i + 1) return erro
    const acoes: string[] = [], falas: string[] = []
    for (const j of [1, 2, 3]) {
      const m = /^([123])\.\s+action:\s+([^|]{1,240})\s*\|\s*line:\s+([^|]+)$/.exec(linhas[i * 4 + j])
      if (!m || +m[1] !== j || !m[2].trim() || !m[3].trim()) return erro
      acoes.push(m[2].trim())
      falas.push(m[3].trim())
    }
    const texto = falas.join(' ')
    partes.push({ lugar: local[2], acoes, falas, texto, letras: letras(texto) })
  }
  const nome = quem[1].trim(), canonica = quem[2].trim()
  if (!nome || !canonica) return erro
  const especie = (s: string) => new RegExp('\\b(?:' + s + ')\\b', 'i').test(nome + ' ' + canonica)
  const ficha: FichaDePersonagem = { nome, nucleo: nome, canonica, protagonista: true, origem: 'autor', genero: null,
    tipo: especie(ESPECIES_DA_FOLHA.criaturas) ? 'criatura' : especie(ESPECIES_DA_FOLHA.animais) ? 'animal' : 'humano' }
  return { personagem, ficha, partes, narracao: partes.map(p => p.texto).join(' ') } satisfies Filme
}

type Medida = { palavras: readonly PalavraDaVoz2612[]; segundos: number }
const arred = (n: number) => Math.round(n * 1000) / 1000
export function medirTomadas0101(f: Filme, voz?: Medida) {
  const marcas = voz && iniciosDasFalas2612(f.partes.flatMap(p => p.falas), voz.palavras)
  if (voz && !marcas) return null
  const corte = marcas?.[3] ?? 15
  const fim = voz?.palavras.filter(w => w.start < corte).at(-1)?.end
  if (voz && (!Number.isFinite(voz.segundos) || fim === undefined || !Number.isFinite(fim) || fim <= 0 || fim > corte || voz.segundos <= corte)) return null
  const tomadas = f.partes.map((p, i) => {
    const segundos = voz ? i ? voz.segundos - corte : fim! : p.letras / 16.8
    const margem = teto - p.letras
    const inicios = p.falas.map((_, j) => j === 0 ? 0 : arred(marcas
      ? marcas[3 * i + j] - marcas[3 * i] : (letras(p.falas.slice(0, j).join(' ')) + 1) / 16.8))
    return { inicios, segundos: arred(segundos), sobra_segundos: arred(15 - segundos), letras: p.letras,
      sobra_letras: voz ? Math.min(margem, Math.floor((15 - segundos) * p.letras / segundos)) : margem }
  })
  if (tomadas.some(p => p.sobra_letras < 0)) return { error: 'Shorten the indicated take.', reason: 'tomada_longa_demais',
    retirar_letras: tomadas.map(p => Math.max(0, -p.sobra_letras)), tomadas }
  if (tomadas.some(p => !(0 < p.inicios[1] && p.inicios[1] < p.inicios[2] && p.inicios[2] < 15))) return null
  return { personagem: f.personagem, estimado: !voz, corte, tomadas }
}

export function blocos0101(f: Filme, medida: { tomadas: { inicios: number[] }[] }, fotos: string[]): BlocoOmni0612[] {
  return f.partes.map((p, i) => {
    const abertura = f.personagem === 'abertura', tempos = medida.tomadas[i].inicios
    const planosCurtos = p.acoes.map((acao, j) => ({ cenaIndice: i * 3 + j, start: tempos[j], end: tempos[j + 1] ?? 15,
      prompt: acao + ' ' + p.lugar }))
    const prompt = [
      '15-second vertical 9:16 photoreal film in ONE single continuous shot, with no cuts at all.',
      abertura ? 'The opening image is the first frame. Keep its place and light throughout.'
        : 'Use the first reference image for identity only. Same place and light throughout: ' + p.lugar,
      'There is only ONE ' + f.ficha.nome + ' in the film. Keep the same appearance, proportions, outfit and style.',
      'No dialogue, on-screen text or subtitles. Off-screen narration only, mouths stay closed.',
      'Follow the story literally. Keep absent characters off screen until they arrive.',
      'Anything that falls or is put down stays exactly where it lands until the last frame; nothing appears twice.',
      'The camera never cuts and never jumps: it drifts slowly sideways, moves closer to the action, then eases back.',
    ].join(' ') + '\n' + planosCurtos.map(({ start, end }, j) =>
      start + '-' + end + ' s: ' + (j ? 'still the same shot, ' : '') + p.acoes[j]).join('\n') +
      ' If someone arrives, have them walk in from the edge of the frame; everyone stays in frame until the end.'
    return { indice: i + 1, totalBlocos: 2, duration: 15, aspectRatio: '9:16', planosCurtos,
      model: abertura ? GEMINI_OMNI_I2V_MODEL : GEMINI_OMNI_REF_MODEL_0212,
      input: { prompt, ...(abertura ? { image_url: fotos[i] } : { image_urls: [fotos[0]] }), aspect_ratio: '9:16', resolution: '720p', duration: 15 },
      cenasIndices: planosCurtos.map(p => p.cenaIndice), narracaoDoBloco: p.texto }
  })
}
