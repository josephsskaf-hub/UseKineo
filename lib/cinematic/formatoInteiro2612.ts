// KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612 — o desenho pedido depois da letra 600, ou numa forma que a régua não conhece, também decide o estilo.
// (1) A tela lê o texto todo e marca "Cartoon"; o servidor recebia só os 600 primeiros caracteres da ideia, e o filme nascia com gente real.
// (2) "película animada 3D", "film animowany", "animacinį filmuką", "blocky Roblox-like" não estavam em lista nenhuma.
// Só entra quando a leitura de sempre não achou nada. Forma forte apenas: nome do filme + animado, 3D + animação, mundo de blocos.
// Na dúvida fica o de antes: pedido de realismo, medicina ou ciência na mesma frase, lista do que evitar, e "animado" de legenda, mapa ou gráfico.
// Módulo puro.
import { semEstiloNegado } from './sceneStyle'

export type ModoFormatoInteiro2612 = 'off' | 'public'
/** 'off' = o estilo de antes, byte a byte. */
export const FORMATO_INTEIRO_2612: ModoFormatoInteiro2612 = 'public'
export const FORMATO_INTEIRO_2612_VERSAO = 'formato_inteiro_2612_v1'
const TETO_2612 = 4_000

const FILME = String.raw`(?:films?|movies?|shorts?|series|drama|story|stories|episodes?|cartoons?|tiktok|youtube)`
const BLOCOS: readonly RegExp[] = [
  /\bblocky\s+(?:roblox|minecraft|lego)\b|\b(?:roblox|minecraft|lego)-(?:like|inspired|animated)\b/iu,
  /\b(?:roblox|lego)\s+(?:survival\s+|mystery\s+|horror\s+|adventure\s+)?(?:horror|adventure|story|stories|animation|episode)\b/iu,
  /\bminecraft\s+gameplay\b|\bgameplay\s+de\s+minecraft\b/iu,
  /(?<!\p{L})(?:animação|animacao|animación|animacion)\s+3d\s+(?:de\s+|estilo\s+)?(?:roblox|minecraft|lego)(?!\p{L})/iu,
]
const ANIME: readonly RegExp[] = [/\b(?:3d\s+)?anime\s+(?:cinematic\s+)?(?:style|look|film|series|animation|episode)\b/iu]
const DESENHO: readonly RegExp[] = [
  /\b3-?d[- ]?(?:cartoons?|animated|animations?)\b/iu,
  /\b(?:animations?|animated)\s+3-?d\b/iu,
  new RegExp(String.raw`\b(?:fully\s+|cinematic\s+|original\s+)?animated\s+(?:cinematic\s+|vertical\s+|educational\s+|youtube\s+|tiktok\s+|history\s+|3-?d\s+)*${FILME}\b`, 'iu'),
  /\bfully\s+animated\b/iu,
  /\bpixar\b/iu,
  // espanhol, português, italiano, francês
  /(?<!\p{L})(?:películas?|peliculas?|filmes?|v[ií]deos?|cortometrajes?|curtas?|series?|séries?|historias?|histórias?)\s+animad[oa]s?(?!\p{L})/iu,
  /(?<!\p{L})(?:animação|animacao|animación|animacion|animazione)\s+(?:em\s+|en\s+|in\s+)?3d(?!\p{L})/iu,
  // polonês, lituano
  /(?<!\p{L})animacj\p{L}{1,3}\s+3d(?!\p{L})|(?<!\p{L})film\p{L}{0,3}\s+animowan\p{L}{1,4}(?!\p{L})|(?<!\p{L})animowan\p{L}{1,4}\s+film\p{L}{0,3}(?!\p{L})/iu,
  /(?<!\p{L})animacin\p{L}{1,4}\s+film\p{L}{1,6}(?!\p{L})|(?<!\p{L})3d\s+animacij\p{L}{1,3}(?!\p{L})/iu,
  // alemão
  /(?<!\p{L})(?:\p{L}+-)*animationsstil(?!\p{L})|(?<!\p{L})animierte[nrs]?\s+(?:[\p{L}-]+-)?(?:film|serie|geschichte|figuren)\p{L}{0,2}(?!\p{L})/iu,
]
/** "animado" que é da legenda, do mapa ou do botão, não do filme. */
const DE_OUTRA_COISA = /^\s*(?:and\s+|y\s+|e\s+)?(?:captions?|subtitles?|text|titles?|typography|overlays?|maps?|charts?|graphs?|graphics|infographics?|logos?|buttons?|icons?|legendas?|subtítulos?|letreros?|mapas?)\b/iu
/** O realismo pedido na mesma frase: o desenho arredondado da casa seria o erro contrário. */
const REALISMO = /realis|fotoreal|photo-?real|live[- ]action|real footage|medical|médic|medic[oa]|medizin|dental|scientific|científic|cientific|anatom|not\s+(?:a\s+)?cartoon/iu
/** Lista do que evitar. */
const EVITA = /(?<!\p{L})(?:no|not|never|without|avoid|avoiding|generic|instead of|rather than|don'?t|do not|sem|sin|não|nao|evit\p{L}*|nunca|sans|ohne|kein\p{L}*|nicht|keine|bez|nie|be|без|не|senza|non)(?!\p{L})/iu

const frase = (t: string, ini: number, fim: number) => {
  const a = Math.max(t.lastIndexOf('.', ini - 1), t.lastIndexOf('\n', ini - 1), t.lastIndexOf('!', ini - 1), t.lastIndexOf('?', ini - 1)) + 1
  const m = /[.!?\n]/.exec(t.slice(fim))
  return { antes: t.slice(a, ini), toda: t.slice(a, m ? fim + m.index : t.length) }
}
function acha(t: string, regras: readonly RegExp[]): boolean {
  for (const re of regras) {
    for (const m of t.matchAll(new RegExp(re.source, 'giu'))) {
      const ini = m.index ?? 0, fim = ini + m[0].length
      const f = frase(t, ini, fim)
      if (REALISMO.test(f.toda) || EVITA.test(f.antes) || DE_OUTRA_COISA.test(t.slice(fim))) continue
      return true
    }
  }
  return false
}

/** A forma que a régua do estilo conhece ('' = nada a acrescentar). */
export function formatoDoPedidoInteiro2612(pedido: unknown, modo: ModoFormatoInteiro2612 = FORMATO_INTEIRO_2612): string {
  if (modo !== 'public' || typeof pedido !== 'string' || !pedido.trim()) return ''
  const t = semEstiloNegado(pedido.slice(0, TETO_2612))
  if (acha(t, BLOCOS)) return 'Roblox-style 3D animated film'
  if (acha(t, ANIME)) return 'anime style'
  return acha(t, DESENHO) ? '3D animated film' : ''
}
