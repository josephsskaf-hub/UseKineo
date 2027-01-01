import { internoNaAba3112 } from '../create/comoCliente3112'
import { pedeVideoMudo } from '../growth/pedidoMudo'

type Modo = 'off' | 'internal' | 'public'
export const FILME_CALADO_0101: Modo = 'internal'
export const ligado0101 = (casa: boolean, modo: Modo = FILME_CALADO_0101) => modo === 'public' || (modo === 'internal' && casa === true)

type Escolha = 'keep' | 'none'
export type Leitura0101 = { narration: Escolha; captions: Escolha }
export type Decisao0101 = Leitura0101 & { motivo: 'pedido' | 'duracao' | 'falha_leitura' | 'desfeito' }

// Só seleciona possíveis instruções. Tanto o sujeito quanto o alcance da negação dependem do contexto.
const negativa = /(?:^|[^\p{L}])(?:no|not|don['’]t|without|never|omit|remove|avoid|zero|sem|nao|sin|ningun[ao]?|sans|pas|aucune?|ohne|kein\w*|nicht|senza|niente|nessun[ao]?|geen|zonder|bez|nie|brak|yok|olmas[iı]n|без|нет|не|никак\p{L}*|жодн\p{L}*|tanpa|jangan|tidak|khong|لا|بدون|بلا|ללא|בלי|אין|بغیر|نہیں|बिना|नही)(?!\p{L})/u
const pista = /narrat|narrad|narra[cçz]|locu|habla|voice|dialog|talking|spoken|speech|speaking|captions?|sub[ -]?tit|text|words?|legenda|fala|voz|voix|parol|sous[ -]?titre|sprecher|erzahl|stimme|untertitel|sprache|voce|sottotitol|vertell|stem|ondertitel|spraak|lektor|napis|mowion|ses|anlat|konus|diyalog|altyaz|субтитр|нараці|наррац|титр|текст|диктор|рассказчик|оповідач|речи|голос|озвуч|діалог|диалог|صوت|حوار|تعليق|راو|ترجم|نص|دون|مکالم|آواز|اواز|سب ٹائٹل|نریشن|קריי?נות|כתוביות|דיאלוג|קול|संवाद|आवाज़?|कथावाचक|वॉइस|उपशीर्षक|सबटाइटल|नरेशन|narasi|narator|suara|teks|percakapan|phu [dđ]e|giong|loi|thoai|thuyet minh/u
export function peneira0101(ideia: string) {
  const s = ideia.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  return pedeVideoMudo(ideia) || (negativa.test(s) && pista.test(s)) ||
    /visuals? only|(?:only|just) (?:the )?(?:images?|visuals?)|so (?:a )?image|apenas imagens|solo imagen|filme mudo|(?:ses|anlatim|altyazi|diyalog)s[iı]z|字幕なし|ナレーションなし|无字幕|无旁白|자막 없이/u.test(s) ||
    /(?:बिना|नहीं|मत).*(?:आवाज़?|कथावाचक|उपशीर्षक|सबटाइटल|संवाद|नरेशन|वॉइस)|(?:आवाज़?|कथावाचक|उपशीर्षक|सबटाइटल|संवाद|नरेशन|वॉइस).*(?:बिना|नहीं|मत)/u.test(ideia)
}

// Nos editores de entrada, adia a régua até a leitura da ideia em /studio/create.
// O modo de teste da aba só é gravado pelo editor autenticado da casa.
export function adiarMedida0101(ator: string | null | undefined, motor: string, segundos: number, texto: string) {
  return motor === 'seedance' && segundos === 15 && !!ator &&
    ligado0101(internoNaAba3112(ator, null)) && peneira0101(texto)
}

export function leituraValida0101(valor: unknown): Leitura0101 | null {
  const v = valor as Partial<Leitura0101> | null
  const ok = (x: unknown) => x === 'keep' || x === 'none'
  return v && ok(v.narration) && ok(v.captions) ? { narration: v.narration, captions: v.captions } : null
}

export function decidir0101(valor: unknown, segundos: number): Decisao0101 | null {
  if (valor === 'falha_leitura' || valor === 'desfeito') return { narration: 'keep', captions: 'keep', motivo: valor }
  const pedido = leituraValida0101(valor)
  if (!pedido || (pedido.narration === 'keep' && pedido.captions === 'keep')) return null
  if (pedido.narration === 'none' && segundos !== 15) return { narration: 'keep', captions: pedido.captions, motivo: 'duracao' }
  return { ...pedido, captions: 'none', motivo: 'pedido' }
}

export function pedidoCalado0101(casa: boolean, corpo: object) {
  const b = corpo as Record<string, unknown>
  if (!ligado0101(casa) || b.como_cliente || b.engine !== 'seedance' || b.voice_mode === 'characters' ||
      b.own_voiceover || b.use_cloned_voice || b.kids_cartoon || b.tomada_longa_0101) return null
  const valor = b.filme_calado_0101
  if (valor === 'desfeito' || valor === 'falha_leitura') return valor
  return leituraValida0101(valor)
}

// A montagem só consome a resposta verificada, inclusive quando termina em segundo plano.
export function doClaim0101(r?: Record<string, unknown> | null) {
  if (!r || r.como_cliente || r.quality !== 'cinematic_ai') return null
  if (r.casa_2612 !== true && (r.filme_calado_0101 as { publico?: unknown } | undefined)?.publico !== true) return null
  const pedido = leituraValida0101(r.filme_calado_0101)
  if (!pedido || pedido.captions !== 'none') return null
  if (pedido.narration === 'none' && (r.duration !== 15 || (r.requested_duration ?? 15) !== 15 ||
      r.fala_exigida_2412 || r.own_voiceover || r.kids_cartoon || r.omni_multibloco_0612)) return null
  return pedido
}

export function trilhaCalada0101(source: Record<string, unknown>) {
  if (!Array.isArray(source.elements)) return source
  return { ...source, elements: source.elements
    .filter(e => !(e.type === 'audio' && e.track === 4))
    .map(e => {
      if (e.type === 'video') return { ...e, volume: '0%' }
      if (e.type !== 'audio' || e.track !== 8) return e
      const volume = parseFloat(e.volume)
      return { ...e, volume: (Number.isFinite(volume) ? volume / 2 : 6) + '%' }
    }) }
}

/** Confere a montagem efetiva depois de descartar som de cena com fala ou sem nível útil. */
export async function garantirSom0101(source: Record<string, unknown>, reserva: () => Promise<string | null>) {
  const faixas = source.elements
  if (!Array.isArray(faixas)) return null
  const toca = (track: number) => faixas.some(e => e?.type === 'audio' && e.track === track &&
    typeof e.source === 'string' && e.source.trim() && parseFloat(e.volume ?? '100%') > 0 &&
    Number(e.duration ?? source.duration) > 0)
  const musica = toca(8)
  if (musica || toca(16)) return { source, musica }
  const url = await reserva().catch(() => null)
  if (!url?.trim() || !(Number(source.duration) > 0)) return null
  const elements = faixas.filter(e => e?.type !== 'audio' || (e.track !== 8 && e.track !== 16))
  elements.push({ type: 'audio', track: 8, time: 0, duration: source.duration, source: url,
    volume: '6%', loop: true, audio_fade_in: 0.2, audio_fade_out: 1.2 })
  return { source: { ...source, elements }, musica: true }
}
