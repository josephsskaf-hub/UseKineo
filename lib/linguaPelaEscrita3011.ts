// ═══ KINEO-LINGUA-PELA-ESCRITA-3011 [CEO semana 3, 30/11: Direção do filme — leitura do diretor Gemini, filme 01 da auditoria] ═══════════════════
// Filme 01 (claim 8080f7e8, 29/11): roteiro e fala em TURCO ("Pusulan sana yalan söylüyor … 1965'te Chan Thomas'ın kitabı yayımlandı"), e o claim saiu com
// language 'en'. O ano foi falado em inglês no meio do turco e o portão do grátis acusou "legenda na língua/escrita errada". Causa: a tela manda 'en'
// por padrão, e o detector do texto (lib/textLanguage detectNarrationLanguage) só conhece en, pt, es, fr, de e it — o turco dá "nenhuma" e a língua
// fica 'en'. As escritas não latinas já têm a fórmula da prévia (lib/scenePreviewLanguage, KINEO-PREVIA-LINGUA-0211b); as línguas latinas com letras
// próprias (turco, polonês, romeno, tcheco, eslovaco, vietnamita, dinamarquês) não tinham nada.
// Fórmula única (regra do fundador: conserto de língua é para todas as línguas, nunca remendo por língua):
//   · a escolha explícita da pessoa (≠ 'en') vence, como sempre; as letras próprias vêm antes do detector de palavras (o romeno enganava para pt);
//   · escrita não latina dominante (> 50% das letras) → a língua dessa escrita (a fórmula da prévia);
//   · texto latino: as LETRAS próprias de uma língua do catálogo (ı/ğ do turco, ł/ą/ę do polonês, ă/ș/ț do romeno, ř/ů/ě do tcheco, ľ/ĺ/ŕ do
//     eslovaco, ơ/ư/đ e os tons do vietnamita, æ/ø do dinamarquês) — 3 ou mais, e o dobro da 2ª — decidem;
//   · a fala é lida SEM os marcadores [Pexels: …] (em inglês, eles puxavam o texto para o inglês).
// Sem certeza = 'en', como hoje. Puro (sem rede). Guardião: scripts/test-lingua-pela-escrita-3011.mjs.
import { resolveNarrationLanguage, narrationLanguage, detectNarrationLanguage, type NarrationLanguage } from '@/lib/textLanguage'
import { dominantScript, previaNarrationLanguage } from '@/lib/scenePreviewLanguage'

export type ModoLinguaPelaEscrita = 'off' | 'internal' | 'all'
/** CEO 30/11: 'internal' = só a conta exata do ensaio, com o pedido explícito (dry_run ou direcao_3011); 'all' só com revisor, prova e o sim da CEO. */
export const LINGUA_PELA_ESCRITA_3011: ModoLinguaPelaEscrita = 'all' // KINEO-VIRAR-PACOTE2-3011 [dono 30/11: "Videos ficaram perfeitos / Geraram cada imagem que a pessoa pediu"]: todo cliente; a casa exata só com o pedido explícito (na rota)
export const linguaPelaEscritaLigada = (modo: ModoLinguaPelaEscrita, contaDoEnsaio: boolean): boolean => modo === 'all' || (modo === 'internal' && contaDoEnsaio)
export const LINGUA_PELA_ESCRITA_VERSAO = 'lingua_pela_escrita_3011_v1'

/** As letras de cada língua latina do catálogo que nenhuma outra língua do catálogo usa (o "ş" é turco ou romeno: decide com ı/ğ ou ă/ș/ț). */
const LETRAS: ReadonlyArray<{ lingua: NarrationLanguage; re: RegExp }> = [
  { lingua: 'tr' as NarrationLanguage, re: /[ıİğĞ]/gu },
  { lingua: 'pl' as NarrationLanguage, re: /[łŁąĄęĘźŹżŻńŃ]/gu },
  { lingua: 'ro' as NarrationLanguage, re: /[ăĂșȘțȚ]/gu },
  { lingua: 'cs' as NarrationLanguage, re: /[řŘůŮěĚ]/gu },
  { lingua: 'sk' as NarrationLanguage, re: /[ľĽĺĹŕŔ]/gu },
  { lingua: 'vi' as NarrationLanguage, re: /[ơƠưƯđĐạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gu },
  { lingua: 'da' as NarrationLanguage, re: /[æÆøØ]/gu },
]

/** A língua latina pelas letras próprias, ou null. 3 letras ou mais, e o dobro da 2ª colocada. */
export function linguaPelasLetras(texto: string): NarrationLanguage | null {
  const t = String(texto ?? '')
  // [revisor 30/11, pacote 2] texto em inglês com NOME estrangeiro ("Erdoğan" 3 vezes, "Kılıçdaroğlu", "Gdańsk … Łódź", "Điện Biên Phủ", "Ceaușescu"):
  // o inglês claro manda, e a letra própria tem de estar em 3 PALAVRAS DIFERENTES ou mais (um nome repetido é uma palavra só)
  if (detectNarrationLanguage(t).language === 'en') return null
  const palavras = [...new Set((t.match(/[\p{L}'’-]+/gu) ?? []).map((w) => w.toLowerCase()))]
  const contas = LETRAS.map((l) => ({ lingua: l.lingua, n: palavras.filter((w) => { l.re.lastIndex = 0; return l.re.test(w) }).length })).sort((a, b) => b.n - a.n)
  const [a, b] = contas
  return a && a.n >= 3 && a.n >= 2 * (b?.n ?? 0) ? a.lingua : null
}

/** A fala sem os marcadores do roteiro ([Pexels: …], [HOOK: …], "HOOK:", "MICRO REWARD 1:"). */
export const falaSemMarcadores = (roteiro: string) => String(roteiro ?? '')
  .replace(/\[[^\]]*\]/gu, ' ')
  .replace(/(?:^|\n)\s*(?:HOOK|MICRO REWARD\s*\d*|PAYOFF|CTA|SETUP|TWIST|OUTRO|INTRO)\s*(?:\([^)]*\))?\s*:/giu, ' ')
  .replace(/\s+/gu, ' ').trim()

/** O mesmo formato de resolveNarrationLanguage, com a escrita e as letras. `porEscrita` false = resolveNarrationLanguage byte a byte. */
export function linguaDaNarracao(pedido: unknown, roteiro: string, porEscrita: boolean): ReturnType<typeof resolveNarrationLanguage> & { pela?: 'escrita' | 'letras' } {
  const hoje = resolveNarrationLanguage(pedido, roteiro)
  if (!porEscrita) return hoje
  const asked = narrationLanguage(pedido) ?? 'en'
  if (asked !== 'en') return hoje
  const fala = falaSemMarcadores(roteiro)
  // as letras próprias vêm antes do detector de palavras: o romeno ("a", "o", "de", "era") enganava o detector para português
  const pelasLetras = linguaPelasLetras(fala)
  if (pelasLetras) return { language: pelasLetras, detected: hoje.detected, switched: true, confidence: 1, pela: 'letras' }
  if (hoje.switched) return hoje
  const daFala = resolveNarrationLanguage(pedido, fala)
  if (daFala.switched) return daFala
  if (dominantScript(fala)) { const l = previaNarrationLanguage(pedido, fala); if (l !== 'en') return { language: l, detected: hoje.detected, switched: true, confidence: 1, pela: 'escrita' } }
  return hoje
}
