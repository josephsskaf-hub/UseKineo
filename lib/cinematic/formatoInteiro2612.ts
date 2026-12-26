// KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612 — o desenho pedido depois da letra 600, ou numa forma que a régua não conhece, também decide o estilo.
// (1) A tela lê o texto todo e marca "Cartoon"; o servidor recebia só os 600 primeiros caracteres da ideia, e o filme nascia com gente real.
// (2) "película animada 3D", "film animowany", "animacinį filmuką", "blocky Roblox-like" não estavam em lista nenhuma.
// Só entra quando a leitura de sempre não achou nada. Forma forte apenas: nome do filme + animado, 3D + animação, mundo de blocos.
// (3) O desenho tem de ser PEDIDO: "Estilo:", "Crie…", ou o formato abrindo a frase. "Anna assiste a um filme animado na TV" é a cena, não o formato.
// Na dúvida fica o de antes: realismo forte em qualquer frase, pedido de realismo, medicina ou ciência na mesma frase, lista do que evitar, e "animado" de legenda, mapa ou gráfico.
// Módulo puro.
import { semEstiloNegado } from './sceneStyle'

export type ModoFormatoInteiro2612 = 'off' | 'public'
/** 'off' = o estilo de antes, byte a byte. */
export const FORMATO_INTEIRO_2612: ModoFormatoInteiro2612 = 'public'
export const FORMATO_INTEIRO_2612_VERSAO = 'formato_inteiro_2612_v5'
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

/** Realismo dito sem dúvida, em qualquer ponto do pedido. */
const REALISMO_FORTE = /photo-?\s?real\p{L}*|foto-?r{1,2}eal\p{L}*|hyper-?\s?real\p{L}*|hiper-?r{1,2}eal\p{L}*|live[- ]action|(?:real|raw)\s+footage|real\s+(?:people|actors|humans)|(?:personas|gente|actores)\s+real(?:es)?|(?:pessoas|atores)\s+reais|echte[nrs]?\s+(?:menschen|schauspieler)|prawdziw\p{L}+\s+(?:ludzi\p{L}*|aktor\p{L}*)|vraies?\s+(?:personnes|gens)|persone\s+(?:reali|vere)|(?<!\p{L})(?:styles?|estilos?|stile?|styl\p{L}{0,3}|visuals?|visuel|visivo|look|aesthetics?|estética|formatos?|formats?|imagem|imagen|bild|obraz)(?:[\s:,;–—-]+[\p{L}]+){0,3}?[\s:,;–—-]+r[eé]alis\p{L}*|(?<!\p{L})r[eé]alis\p{L}*[\s,]+(?:[\p{L}-]+[\s,]+)?(?:styles?|look|estilo|stil|styl)(?!\p{L})/giu
/** Quem assiste, joga ou mostra; e o aparelho onde passa. */
const ASSISTE = String.raw`watch\p{L}*|view(?:s|ing|ed)|sees?|saw|seeing|look(?:s|ing|ed)?\s+at|play(?:s|ed|ing)|show(?:s|n|ed|ing)|display\p{L}*|stream(?:s|ed|ing)|turn(?:s|ed|ing)?\s+(?:on|off)|ven?|vea|viendo|vieron|vio|mir(?:a|an|ando|aron|ó)|assist(?:e|em|ir|indo|iu|iram|ia|iam|imos)|vê|veem|vendo|viu|viram|ogląda\p{L}*|obejrza\p{L}*|schau(?:t|en|te|ten)|sieht|sehen|sah(?:en)?|gucken|guckt|regard(?:e|ent|ait|aient|ant|er)|guarda(?:no|va|vano|re|ndo)?|proje[ck]\p{L}*|proyect\p{L}*|projet\p{L}*|proiett\p{L}*|projizier\p{L}*|wyświetl\p{L}*|exib\p{L}*|exhib\p{L}*|screen(?:ed|ing)|broadcast\p{L}*|transmit\p{L}*|emit\p{L}*|paus\p{L}*|žiūr\p{L}*|смотр\p{L}*`
const APARELHO = String.raw`tvs?|tele|televi\p{L}*|telewi\p{L}*|fernseh\p{L}*|télé\p{L}*|(?:the|a|an|his|her|their|my|your|big|cinema|phone|laptop)\s+screens?|pantallas?|telas?|bildschirm\p{L}*|leinwand|ekran\p{L}*|écrans?|schermo|cinemas?|theaters?|theatres?|kinos?|kinie|posters?|laptops?|tablets?|phones?|teléfono|celular|telefon\p{L}*`
const inteira = (fonte: string) => new RegExp(String.raw`(?<!\p{L})(?:${fonte})(?!\p{L})`, 'iu')
const CENA = inteira(`${ASSISTE}|${APARELHO}`)
/** "… na TV" logo depois do formato. */
const PASSA_EM = new RegExp(String.raw`^(?:(?!(?<!\p{L})(?:where|about|who|donde|onde|sobre|quien|quem|que|wo|gdzie|où|qui|che|der|die|das|któr\p{L}*|kuri\p{L}*)(?!\p{L}))[^.!?\n]){0,25}?(?<!\p{L})(?:${ASSISTE}|(?:on|in|at|en|na|no|em|w|im|auf|sur|à|al|alla)\s+(?:\p{L}+\s+){0,2}(?:${APARELHO}))(?!\p{L})`, 'iu')
/** "Style:", "ESTILO VISUAL:", "Video instructions:", ou "estilo …" colado no formato. */
const ROTULO = /(?<!\p{L})(?:styles?|look|formats?|aesthetics?|(?:video|visual|animation)\s+(?:instructions?|format|direction)|estilos?|estética|formatos?|stile?|styl|stilius)(?!\p{L})[^:.\n]{0,24}:/iu
const ESTILO_COLADO = /(?<!\p{L})(?:styles?|estilos?|stile?|styl\p{L}{0,3})\s+(?:(?:of|de|di|like|como|a|an|una?|uma)\s+){0,2}$/iu
/** Ordem de fazer, no começo da frase. */
const ORDEM = /^[\s\-*•"“”'()\d.]*(?:please\s+|por\s+favor,?\s+|bitte\s+|proszę\s+)?(?:make|create|generate|use|build|produce|render|design|turn|convert|i\s+(?:want|need|would\s+like)|we\s+(?:want|need)|crea|crear|cree|genera|generar|haz|hazme|hacer|usa|usar|utiliza|quiero|necesito|crie|criar|cria|gere|gerar|faça|faca|fazer|use|quero|preciso\s+de|stwórz|stworz|zrób|wygeneruj|użyj|chcę|sukurk\p{L}*|noriu|erstell\p{L}*|mach\p{L}?|generier\p{L}*|ich\s+(?:möchte|will|brauche)|crée[rz]?|génère[rz]?|fais|faites|je\s+veux|crea|fai|voglio)(?!\p{L})/iu
/** Entre a ordem e o formato só cabe palavra de produção: medida, artigo, jeito, tipo de vídeo. Gente ou ação no meio ("uma menina lendo uma…") é cena. */
/** O formato abrindo a frase: só palavra de medida, de artigo indefinido ou de jeito antes, e nada de verbo depois. */
const JEITO = String.raw`an?|una?|uma?|ein(?:e[nrs]?)?|une?|short|quick|funny|scary|cute|epic|emotional|cinematic|vertical|horizontal|educational|original|new|kids?|children'?s|high-quality|viral|fun|corto|curto|breve|divertid[oa]|cómic[oa]|pequeñ[oa]|pequen[oa]|krótk\p{L}*|zabawn\p{L}*|śmieszn\p{L}*|trump\p{L}*|kurze[rsn]?|lustige[rsn]?|court|petit|\d+(?:[-–]\d+)?[-\s]*(?:s|sec|seconds?|segundos|sekund\p{L}*|min|minutes?|minutos)?|9:16|16:9|youtube|tiktok|instagram|reels?`
const ABRE = new RegExp(String.raw`^[\s\-*•"“”'()#]*(?:(?:${JEITO})[\s,]+)*$`, 'iu')
const PRODUCAO = String.raw`it|this|me|my|em|in|as|into|to|de|the|la|el|o|videos?|vídeos?|wideo|clips?|shorts?|films?|filmes?|película|movies?|stor(?:y|ies)|historia|história|storia|histoire|histori\p{L}{1,2}|geschichte|series?|séries?|episodes?|animated|animation|authentic|fully|full|complete|professional|high|quality|hd|4k|2d|3-?d|style|beautiful|colou?rful|cheerful|bright|soft|smooth|polished|dramatic|engaging|exciting|warm|magical|adorable|premium|modern|simple|profesional(?:es)?|profissional|profesjonal\p{L}*|professionell\p{L}*|professionnel\p{L}*|professionale|spannend\p{L}*|auténtic[oa]|autêntic[oa]|engraçad[oa]s?|emocionante|bonit[oa]|lind[oa]|infantil|colorid[oa]|completo|pełn\p{L}*|kolorow\p{L}*|ładn\p{L}*|sekundži\p{L}*|trukmės|gražų|linksm\p{L}*|bunte[nrs]?|schöne[nrs]?|einem|petite|drôle|bel|bell[oa]|is|kahani|k[aeio]|se|minute`
const MEIO = new RegExp(String.raw`^[\s,"“”'()–—-]*(?:(?:${JEITO}|${PRODUCAO})(?![\p{L}\p{N}])[\s,"“”'()–—-]*)*$`, 'iu')
const SEGUE = /^\s*(?:$|[.,;:!?()\n"”–—-]|(?:story|stories|series|films?|movies?|shorts?|videos?|episodes?|animation|game|about|of|for|in|with|near|by|set|featuring|where|starring|style|vertical|horizontal|sobre|acerca|de|do|da|para|con|com|en|em|donde|onde|estilo|über|von|für|mit|im|in|o|dla|z|w|apie|vaikams|su|pour|avec|sur|di|per|3d|9:16)(?!\p{L}))/iu

/** O verbo do FILME conta uma cena ("um filme animado sobre baleias é projetado na parede"); o verbo da menina ("sobre uma menina que está perdida") descreve a história pedida. */
const ESTADO = String.raw`is|are|was|were|has|had|gets|got|é|são|foi|era|está|estava|es|son|fue|estaba|è|sono|viene|est|sont|était|ist|sind|war|wird|wurde|jest|są|był\p{L}*|został\p{L}*|yra|buvo`
const CORRE = String.raw`passa|pasa|roda|corre|começa|comienza|empieza|termina|acaba|aparece|starts|ends|begins|runs|flickers|beginnt|endet|läuft|zaczyna|kończy|leci|commence|finit|inizia|finisce`
const DO_FILME = new RegExp(String.raw`(?<!\p{L})(?:${ESTADO}|${CORRE}|${ASSISTE}|(?:on|in|at|en|na|no|em|w|im|auf|sur|à|al|alla)\s+(?:\p{L}+\s+){0,2}(?:${APARELHO}))(?!\p{L})`, 'iu')
const VERBO = new RegExp(String.raw`(?<!\p{L})(?:${ESTADO}|${ASSISTE})(?!\p{L})`, 'giu')
const RELATIVO = /(?<!\p{L})(?:que|quem|quien|who|that|which|whose|where|when|while|onde|donde|cuando|quando|enquanto|mientras|qui|dont|où|che|dove|któr\p{L}*|gdzie|kuri\p{L}*)(?!\p{L})|,\s*(?:der|die|das|dem|den|wo)(?!\p{L})/iu
function oFilmeAcontece(depois: string): boolean {
  const r = RELATIVO.exec(depois)
  if (DO_FILME.test(r ? depois.slice(0, r.index) : depois)) return true
  if (!r) return false
  const resto = depois.slice(r.index + r[0].length)
  let fimDoUltimo = -1
  for (const m of resto.matchAll(VERBO)) {
    const ini = m.index ?? 0, antes = resto.slice(0, ini), depoisDele = resto.slice(ini + m[0].length)
    const daMenina = (antes.match(/\p{L}+/gu) ?? []).length <= 2 // "que não está…"
      || (fimDoUltimo >= 0 && !resto.slice(fimDoUltimo, ini).trim()) // "está assistindo"
      || /(?<!\p{L})(?:e|y|and|i|und|et|ir|mas|but|pero|ma)\s+(?:\p{L}+\s+)?$/iu.test(antes) // "… e é salva"
      || /^\s*(?:[,;]|$)/.test(depoisDele) // "die im Wald verloren sind"
    if (!daMenina) return true
    fimDoUltimo = ini + m[0].length
  }
  return false
}

/** O formato foi pedido, ou é só o que aparece na cena? */
function pedido2612(antes: string, casou: string, depois: string): boolean {
  if (CENA.test(antes) || PASSA_EM.test(depois)) return false
  if (ESTILO_COLADO.test(antes) || /stil$/iu.test(casou)) return true
  const o = ROTULO.exec(antes) ?? ORDEM.exec(antes)
  if (o) return MEIO.test(antes.slice(o.index + o[0].length))
  return ABRE.test(antes) && SEGUE.test(depois) && !oFilmeAcontece(depois)
}
function realismoForte(t: string): boolean {
  for (const m of t.matchAll(REALISMO_FORTE)) if (!EVITA.test(m[0]) && !EVITA.test(frase(t, m.index ?? 0, (m.index ?? 0) + m[0].length).antes)) return true
  return false
}

const frase = (t: string, ini: number, fim: number) => {
  const a = Math.max(t.lastIndexOf('.', ini - 1), t.lastIndexOf('\n', ini - 1), t.lastIndexOf('!', ini - 1), t.lastIndexOf('?', ini - 1)) + 1
  const m = /[.!?\n]/.exec(t.slice(fim))
  const z = m ? fim + m.index : t.length
  return { antes: t.slice(a, ini), toda: t.slice(a, z), depois: t.slice(fim, z) }
}
function acha(t: string, regras: readonly RegExp[]): boolean {
  for (const re of regras) {
    for (const m of t.matchAll(new RegExp(re.source, 'giu'))) {
      const ini = m.index ?? 0, fim = ini + m[0].length
      const f = frase(t, ini, fim)
      if (REALISMO.test(f.toda) || EVITA.test(f.antes) || DE_OUTRA_COISA.test(t.slice(fim)) || !pedido2612(f.antes, m[0], f.depois)) continue
      return true
    }
  }
  return false
}

/** A forma que a régua do estilo conhece ('' = nada a acrescentar). */
export function formatoDoPedidoInteiro2612(pedido: unknown, modo: ModoFormatoInteiro2612 = FORMATO_INTEIRO_2612): string {
  if (modo !== 'public' || typeof pedido !== 'string' || !pedido.trim()) return ''
  const t = semEstiloNegado(pedido.slice(0, TETO_2612))
  if (realismoForte(t)) return ''
  if (acha(t, BLOCOS)) return 'Roblox-style 3D animated film'
  if (acha(t, ANIME)) return 'anime style'
  return acha(t, DESENHO) ? '3D animated film' : ''
}
