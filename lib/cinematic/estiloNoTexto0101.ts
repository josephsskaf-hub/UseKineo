import { LOOK_3D_ADULTO_2812 } from './estiloBlocos2412'
import type { FilmLook } from './filmLook2511'
import type { StyleAnchor } from './sceneStyle'

type Modo = 'off' | 'internal' | 'public'
export const ESTILO_NO_TEXTO_0101: Modo = 'internal'
export const estiloLigado0101 = (casa: boolean, modo: Modo = ESTILO_NO_TEXTO_0101) =>
  modo === 'public' || (modo === 'internal' && casa)

export const ESTILO_COM_CASAL_0101: Modo = 'internal'
export const casalLigado0101 = (casa: boolean) => estiloLigado0101(casa) && estiloLigado0101(casa, ESTILO_COM_CASAL_0101)

export const estilos0101 = ['none', 'real', '3d', 'anime', '2d', 'other'] as const
export type Estilo0101 = typeof estilos0101[number]
export type Leitura0101 = { style: Estilo0101; words: string }
export type Marca0101 = { style: Estilo0101; words_chars: number; venceu: 'clique' | 'texto' | 'padrao' }
export const cartao0101 = (style: Estilo0101): FilmLook | undefined =>
  style === 'real' ? 'photoreal' : style === '3d' ? 'animated3d' : style === 'anime' ? 'anime' : undefined

export function rotulo0101(marca: Marca0101 | undefined, padrao: FilmLook = 'photoreal') {
  if (!marca || marca.venceu !== 'texto' || cartao0101(marca.style) === padrao) return null
  return { real: 'Realistic', '3d': '3D animation', anime: 'Anime', '2d': '2D illustration', other: 'Illustration', none: null }[marca.style]
}

export function ancora0101(leitura: Leitura0101, base: StyleAnchor): StyleAnchor {
  const { style, words } = leitura
  if (style === 'none') return base
  if (style === '2d' || style === 'other') {
    const tecnica = style === '2d' ? '2D illustration' : 'stylized animation'
    // A técnica de papel recortado continua sendo uma única composição.
    const traco = words.replace(/\b(?:collage|colagem|colaje)\b/gi, 'layered cut-paper art')
    return { look: 'illustration', doTexto0101: true, lookPhrase: [tecnica, traco, style === '2d' ? 'not photographic, not 3D' : 'not photographic'].filter(Boolean).join(', '),
      suffix: ', same technique, line and palette in every scene' }
  }
  if (!words) return base
  const detalhes = style === 'real' ? words.replace(/\b(?:no|not|without|non|sem|sin|kein) (?:a )?(?:cartoons?|animation|anime|illustration|animated|3d)\b/gi, '').trim() : words
  if (!detalhes) return base
  return { ...base, doTexto0101: true, lookPhrase: base.lookPhrase.replace(/, bright saturated colors|, muted desaturated colors| and colors/g, '') + '; ' + detalhes }
}

// A escolha da técnica não altera o elenco nem as restrições de idade.
export function ancoraCasal0101(leitura: Leitura0101, base: StyleAnchor): StyleAnchor {
  const adulto = 'adults with grown-up faces and adult body proportions, natural adult eye size, no chibi, no oversized eyes'
  if (leitura.style === '3d' || (leitura.style === 'none' && base.look === 'animated3d')) return { look: 'animated3d', doTexto0101: true,
    lookPhrase: LOOK_3D_ADULTO_2812 + ', ' + adulto, suffix: ', same adult 3D character design and lighting throughout' }
  if (leitura.style !== '2d' && leitura.style !== 'other') return base
  const words = leitura.words.split(' ').filter(w =>
    !/^(?:chibi|kawaii|cute|round(?:ed)?|doll|baby|child|kid|eyes?|fof[oa]|olh[oa]|infantil|redond|ojos|augen|süß)/i.test(w)
  ).join(' ')
  const arte = ancora0101({ ...leitura, words }, base)
  return { ...arte, lookPhrase: arte.lookPhrase + ', ' + adulto }
}

// O montador pode reescrever a ação depois de compactar o plano.
export function estiloNosPlanos0101(prompt: string, frase: string) {
  if (!frase) return prompt
  const novo = prompt.replace(/^(\d+(?:\.\d+)?-\d+(?:\.\d+)? s(?: \(shot \d+(?:, hard cut)?\))?: )(.+)$/gm,
    (linha, tempo: string, plano: string) => {
      if (plano.includes(frase)) return linha
      const acao = plano.replace(/^(?:Illustrated|Photoreal|3D animated|Anime) film\. /, '')
      return tempo + frase + '. ' + acao
    })
  if (novo.length < 20_000 && novo.includes(frase)) return novo
  const geral = prompt.replace('\n', ' Style throughout: ' + frase + '.\n')
  return geral.length < 20_000 ? geral : prompt
}
