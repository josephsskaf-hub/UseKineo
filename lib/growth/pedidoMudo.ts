// KINEO-PEDIDO-MUDO-3010 [vai do fundador 30/10 "estão todos autorizados"] — revisor 29/10: "15-second silent video. Pure black
// background. One enormous 3D word BROKENBASE…" foi pedido no Filme narrado e recebeu narração. O Filme sempre tem voz; o produto
// que faz vídeo sem narração é o Clipe. A tela avisa e leva o texto pronto para o Clipe (nota, nunca bloqueio).
const PEDE_MUDO_RE = /\b(?:silent (?:video|film|clip|short)|no (?:narration|voice[\s-]?over|voiceover|voice|talking)|without (?:narration|voice[\s-]?over|voiceover|voice)|music only|only music|sem (?:narra[çc][aã]o|locu[çc][aã]o|voz|fala)|v[íi]deo (?:mudo|sem fala)|s[óo] m[úu]sica|sin (?:narraci[oó]n|voz|locuci[oó]n)|solo m[úu]sica|v[íi]deo (?:mudo|silencioso)|ohne (?:sprecher|erz[äa]hler|stimme)|sans (?:narration|voix))\b/i

// KINEO-ROTEIRO-LIMPO-0312 — caso d8040f98 (03/12, nota 1): "…9:16直式，5秒，無對白、無文字。" pediu sem fala e o aviso nunca apareceu
// (a régua só conhecia en/pt/es e um pouco de de/fr). Agora também "no dialogue", "sem diálogo", "sans dialogue", "ohne Dialog",
// "keine Stimme" e o chinês (無對白/无对白/無旁白/無配音/不要旁白/無人聲/靜音…), que não tem espaço nem \b. Só DETECTA: o Filme
// continua narrando (compose exige voz) — o aviso honesto é o que existe hoje.
const PEDE_MUDO_MAIS_RE = /(?<![\p{L}])(?:no (?:dialogue|dialog|spoken words|speech)|without (?:dialogue|dialog|speech|talking)|sem (?:di[áa]logos?|falas|locutor)|sin (?:di[áa]logos?|habla)|sans (?:dialogues?|paroles|voix off)|aucun dialogue|ohne (?:dialog(?:e)?|sprache)|kein(?:e|en)? (?:sprecher|erz[äa]hler|stimme|dialog(?:e)?))(?![\p{L}])/iu
// [revisão do Gemini 03/12, achado 5] só termos de FAIXA de voz/narração: "她没有说话", "不要说话", "调成静音" e "默片演员" são história, não pedido.
const PEDE_MUDO_ZH_RE = /(?:無|无|沒有|没有|不要|不需要|不用)(?:任何)?(?:對白|对白|旁白|配音|人聲|人声|台詞|台词|口播|解說|解说)|無對話|无对话|無聲(?:視頻|影片|影像)|无声(?:视频|影片|影像)|純音樂|纯音乐/u

/** O texto pede vídeo sem narração ("silent video", "sem narração", "only music", "無對白"). */
export function pedeVideoMudo(texto: string | null | undefined): boolean {
  const t = String(texto ?? '')
  return PEDE_MUDO_RE.test(t) || PEDE_MUDO_MAIS_RE.test(t) || PEDE_MUDO_ZH_RE.test(t)
}

/** O Clipe com o texto preenchido (a tela do Clipe lê ?prompt=). */
export function hrefDoClipeComTexto(texto: string): string {
  return `/clips?${new URLSearchParams({ prompt: String(texto ?? '').trim().slice(0, 1000), from: 'film_silent_request' }).toString()}`
}

export const PEDIDO_MUDO_EVENTOS = { shown: 'film_silent_request_notice_shown', clicked: 'film_silent_request_clip_clicked' } as const

export const PEDIDO_MUDO_COPY = {
  en: { title: 'Films always come with a narrator', body: 'You asked for a video without narration. A narrated film always has a voice. For a silent shot with only visuals, make it as a Clip.', cta: 'Make it a silent Clip' },
  pt: { title: 'O filme sempre vem com narração', body: 'Você pediu um vídeo sem narração. O filme narrado sempre tem voz. Para uma cena só com imagem, faça como Clipe.', cta: 'Fazer como Clipe sem narração' },
  es: { title: 'La película siempre lleva narración', body: 'Pediste un video sin narración. La película narrada siempre tiene voz. Para una escena solo con imagen, hazla como Clip.', cta: 'Hacerlo como Clip sin narración' },
} as const
/** KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate"] — o mesmo aviso sem a frase que manda ao Clip, para
 *  quando o Clip está escondido (lib/produtosVisiveis.ts): a pessoa segue sabendo que o filme sempre narra. */
export const PEDIDO_MUDO_SEM_CLIPE = {
  en: 'You asked for a video without narration. A narrated film always has a voice.',
  pt: 'Você pediu um vídeo sem narração. O filme narrado sempre tem voz.',
  es: 'Pediste un video sin narración. La película narrada siempre tiene voz.',
} as const
export function pedidoMudoSemClipe(language: string | null | undefined): string {
  const l = String(language ?? '').slice(0, 2).toLowerCase()
  return l === 'pt' ? PEDIDO_MUDO_SEM_CLIPE.pt : l === 'es' ? PEDIDO_MUDO_SEM_CLIPE.es : PEDIDO_MUDO_SEM_CLIPE.en
}
export function pedidoMudoCopy(language: string | null | undefined) {
  const l = String(language ?? '').slice(0, 2).toLowerCase()
  return l === 'pt' ? PEDIDO_MUDO_COPY.pt : l === 'es' ? PEDIDO_MUDO_COPY.es : PEDIDO_MUDO_COPY.en
}
