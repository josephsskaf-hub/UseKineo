import { LOOK_3D_ADULTO_2812 } from './estiloBlocos2412'
import type { FilmLook } from './filmLook2511'
import type { StyleAnchor } from './sceneStyle'

type Modo = 'off' | 'internal' | 'public'
export const ESTILO_NO_TEXTO_0101: Modo = 'public'
export const estiloLigado0101 = (casa: boolean, modo: Modo = ESTILO_NO_TEXTO_0101) =>
  modo === 'public' || (modo === 'internal' && casa)

export const ESTILO_COM_CASAL_0101: Modo = 'internal'
export const casalLigado0101 = (casa: boolean) => estiloLigado0101(casa) && estiloLigado0101(casa, ESTILO_COM_CASAL_0101)

export const estilos0101 = ['none', 'real', '3d', 'anime', '2d', 'other'] as const
export type Estilo0101 = typeof estilos0101[number]
export const technique = [
  'flat illustration', 'editorial illustration', 'storybook illustration', 'line art', 'ink drawing',
  'pencil sketch', 'charcoal drawing', 'crayon drawing', 'watercolor painting', 'gouache painting',
  'oil painting', 'pastel drawing', 'comic book art', 'graphic novel art', 'pop art', 'pixel art',
  'low poly', 'claymation', 'stop motion puppets', 'paper cutout', 'cut-paper collage', 'woodcut print',
  'silhouette art', 'stained glass', 'chalkboard drawing', 'whiteboard drawing', 'vintage cartoon',
  'minimalist vector art', 'isometric art', 'blocky voxel', 'retro video game', 'motion graphics', 'sand art', 'embroidery',
] as const
export const finish = [
  'clean lines', 'thick outlines', 'thin outlines', 'soft shading', 'flat colors', 'paper texture',
  'visible brush strokes', 'crosshatching', 'halftone dots', 'film grain', 'muted colors', 'bright colors',
  'pastel colors', 'high contrast', 'monochrome', 'black and white', 'warm light', 'cool light', 'neon glow',
] as const
export const palette = [
  'cream', 'white', 'black', 'gray', 'navy blue', 'blue', 'light blue', 'teal', 'turquoise', 'green',
  'sage green', 'olive', 'yellow', 'mustard', 'gold', 'orange', 'terracotta', 'brown', 'beige', 'red',
  'soft red', 'burgundy', 'pink', 'coral', 'purple', 'lavender', 'silver',
] as const
export type Leitura0101 = {
  style: Estilo0101
  technique: (typeof technique[number])[]
  finish: (typeof finish[number])[]
  palette: (typeof palette[number])[]
}
export type Marca0101 = Leitura0101 & { venceu: 'clique' | 'texto' | 'padrao' }
export const cartao0101 = (style: Estilo0101): FilmLook | undefined =>
  style === 'real' ? 'photoreal' : style === '3d' ? 'animated3d' : style === 'anime' ? 'anime' : undefined

export function rotulo0101(marca: Marca0101 | undefined, padrao: FilmLook = 'photoreal') {
  if (!marca || marca.venceu !== 'texto' || cartao0101(marca.style) === padrao) return null
  if (marca.style === 'other') {
    if (marca.technique.includes('watercolor painting')) return 'Watercolor'
    if (marca.technique.includes('claymation')) return 'Claymation'
    const tecnica = marca.technique[0]
    return tecnica ? tecnica[0].toUpperCase() + tecnica.slice(1) : 'Stylized'
  }
  return { real: 'Realistic', '3d': '3D animation', anime: 'Anime', '2d': '2D illustration', none: null }[marca.style]
}

export function detalhes0101(l: Leitura0101) {
  const cores = l.palette
  const cor = cores.length > 1 ? cores.slice(0, -1).join(', ') + ' and ' + cores.at(-1) : cores[0]
  // Uma única composição, inclusive no recorte de papel.
  const tecnicas = l.technique.map(t => t === 'cut-paper collage' ? 'layered cut-paper art' : t)
  return [...tecnicas, ...l.finish, ...(cor ? [cor + ' palette'] : [])].join(', ')
}

export function ancora0101(leitura: Leitura0101, base: StyleAnchor): StyleAnchor {
  const { style } = leitura
  if (style === 'none') return base
  const detalhes = detalhes0101(leitura)
  if (style === '2d' || style === 'other') {
    const tecnica = style === '2d' ? '2D illustration' : leitura.technique.length ? '' : 'stylized animation'
    return { look: 'illustration', doTexto0101: true, lookPhrase: [tecnica, detalhes, style === '2d' ? 'not photographic, not 3D' : 'not photorealistic'].filter(Boolean).join(', '),
      suffix: ', same technique, line and palette in every scene' }
  }
  if (!detalhes) return base
  return { ...base, doTexto0101: true, lookPhrase: base.lookPhrase.replace(/, bright saturated colors|, muted desaturated colors| and colors/g, '') + '; ' + detalhes }
}

// A escolha da técnica não altera o elenco nem as restrições de idade.
export function ancoraCasal0101(leitura: Leitura0101, base: StyleAnchor): StyleAnchor {
  const adulto = 'adults with grown-up faces and adult body proportions, natural adult eye size, no chibi, no oversized eyes'
  if (leitura.style === '3d' || (leitura.style === 'none' && base.look === 'animated3d')) return { look: 'animated3d', doTexto0101: true,
    lookPhrase: LOOK_3D_ADULTO_2812 + ', ' + adulto, suffix: ', same adult 3D character design and lighting throughout' }
  if (leitura.style !== '2d' && leitura.style !== 'other') return base
  const arte = ancora0101(leitura, base)
  return { ...arte, lookPhrase: arte.lookPhrase + ', ' + adulto }
}

// O montador pode reescrever a ação depois de compactar o plano.
export function estiloNosPlanos0101(prompt: string, frase: string) {
  if (!frase) return prompt
  const novo = prompt.replace(/^(\d+(?:\.\d+)?-\d+(?:\.\d+)? s(?: \(shot \d+(?:, hard cut)?\))?: )(.+)$/gm,
    (linha, tempo: string, plano: string) => {
      if (plano.includes(frase)) return linha
      const acao = plano.replace(/^(?:Illustrated|Photoreal|3D animated|Anime) film\. /, '')
      if (plano.startsWith('hard cut: ') && /film in (?:TWO|THREE) continuous shots,/.test(prompt)) {
        return tempo + 'hard cut: ' + frase + '. ' + plano.slice('hard cut: '.length)
      }
      return tempo + frase + '. ' + acao
    })
  if (novo.length < 20_000 && novo.includes(frase)) return novo
  const geral = prompt.replace('\n', ' Style throughout: ' + frase + '.\n')
  return geral.length < 20_000 ? geral : prompt
}
