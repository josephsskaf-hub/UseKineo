// CORTE-NA-FALA-LONGO-2612 — quando o próprio autor escreveu o tempo da cena, o tempo dele manda: os cortes não vão para o segundo da voz.
//
// Só o texto, sem rede. Conta como tempo da cena: faixa ("0:00–0:04", "0–4 s", "[0-4]"), instante do filme ("0:05") e duração posta numa cena ("[5 seconds]", "Scene 2 (5s)", "Duração: 5 segundos",
// "hold the shot for 5 seconds"), em qualquer língua e com qualquer algarismo. Na dúvida, conta: esse filme sai com os cortes de antes, e nada mais muda nele.
// Não conta: o rótulo que o NOSSO escritor põe em todo roteiro ("HOOK (0-2s):", 37 dos 46 roteiros marcados de 60 dias), o tamanho do filme ("a 30-second video"), década ("50s"), hora do
// relógio ("5:30 AM") e a frase falada que cita segundos ("In 5 seconds, the bridge falls.").

const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xe50] // algarismos arábicos, persas, devanágaris, bengalis e tailandeses
const algarismo = (d: string): string => { const c = d.codePointAt(0) ?? 0, z = ZEROS.find((x) => c >= x && c < x + 10); return z === undefined ? d : String(c - z) }
/** Uma escrita só: algarismo comum, colchete comum, um hífen no lugar de todo traço, seta e til, e nada invisível (as marcas de direção do árabe e do hebraico). */
const umaEscrita = (t: string): string => t.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\p{Nd}/gu, algarismo).replace(/[【〔]/gu, '[').replace(/[】〕]/gu, ']').replace(/[^\S\n]*(?:-{1,2}>|[‐-―−→⇒➔〜～~-])[^\S\n]*/gu, '-')

const LONGA = '(?:se[ck]ond|segundo|sek[uü]n|secund|segon|saniye|detik|giây|másodperc|секунд|δευτ|שני|(?:ال)?(?:ثاني|ثوان)|سیکن|सेक|সেক|วินาที)[\\p{L}\\p{M}]*'
const SEGUNDOS = `(?:(?:s|secs?|segs?|sek|sn|сек|с)(?![\\p{L}\\p{M}\\p{N}])|${LONGA}|秒|초)`
const COLADA = '(?:s(?![\\p{L}\\p{M}\\p{N}])|se[cgk](?!t[io]|re|men|unda)|sn|с(?!\\p{L})|сек|saniye|detik|giây|másodperc|δευτ|שני|ثاني|ثوان|سیکن|सेक|সেক|วินาที|秒|초)' // depois de uma faixa a unidade pode vir colada na palavra seguinte
const N = '\\d{1,3}(?:[.,]\\d{1,2})?', SO = '[^\\S\\n]', ATE = `(?:-|${SO}+\\p{L}{1,6}${SO}+)` // "0-4", "0 to 4", "0 até 4", "0 до 4"
const RELOGIO = '(?:0{1,2}:)?0?[0-2]:[0-5]\\d(?:[.,]\\d{1,3})?'
const CENA = '(?:shots?|scenes?|clips?|cuts?|camera|frame|cenas?|planos?|cortes?|câmera|escenas?|tomas?|cámara|scènes?|szenen?|сцен\\p{L}*|кадр\\p{L}*|камер\\p{L}*|sahne)'
const ATE_15 = '(?:0?\\d|1[0-5])(?:[.,]\\d{1,2})?', CURTO = `(?<![\\p{N}.,:])${ATE_15}${SO}?-?${SEGUNDOS}` // até 15 s: acima disso é o tamanho do filme, ou década
const PLURAL = `(?<!\\p{L}|\\p{N}${SO}?-?)(?:seconds|secs|segundos|segs|sekunden|secondes|secondi|секунды?)(?!\\p{L})` // sem número: só o plural é sempre tempo ("second floor" é andar)
const DENTRO = '[^\\])\\n]{0,400}', ORDEM = '(?:hold|linger|segur[ae]|manten\\p{L}*|for|por|durante|pendant|für|first|last|opening|final|primeir[oa]s?|primer[oa]s?|últim[oa]s?|ersten|letzten|premières|dernières|первы\\p{L}*)'
const re = (fonte: string, f = 'iu'): RegExp => new RegExp(fonte, f)

const FAIXA = re(`(?<![\\p{N}.,:])(${N})${SO}?(?:${SEGUNDOS})?${ATE}(${N})${SO}?-?${COLADA}`, 'giu') // "0-4s", "0s → 4s", "4 to 9 seconds"
const FAIXA_NUA = re(`(?:[[(]|(?<![^\\n])${SO}*\\|?)${SO}*(${N})-(${N})${SO}*[\\])|:]`, 'giu') // "[0-4]", e "0-4:" abrindo a linha
const DA_CENA = [
  re(`(?<![\\p{N}:])${RELOGIO}${ATE}${RELOGIO}(?![:\\p{N}])`), // "0:00-0:04", também como na legenda, com horas
  re(`(?<![\\p{N}:])0{1,2}:[0-5]\\d(?!${SO}*(?:[ap]\\.?m|h|hrs|uhr)(?!\\p{L})|[:\\p{N}])`), // "0:05"
  re(`(?<!\\p{L})(?:${LONGA}|(?:secs?|segs?|sek|сек)\\.?)${SO}*\\d{1,2}${ATE}${N}(?!\\p{N})`), // "seconds 0-5"
  re(`(?<!\\p{L})(?:at|from|no|en el|al|à la|bei|ab|на)${SO}+${LONGA}${SO}+\\d{1,2}(?!\\p{N})`), // "at second 5"
  re(`[[(]${DENTRO}(?:${PLURAL}|${CURTO})${DENTRO}[\\])]`), // "[wide shot, 5s]", "(a few seconds on her face)"
  re(`[[(]${SO}*(?:${N}-)?${ATE_15}${SO}*(?:["”]|''|′′)${SO}*[\\])]`), // (5")
  re(`@${SO}*${CURTO}`), // "@5s"
  re(`(?:^|[\\n)|•·:;,*="“-])${SO}*(?:[≈]|about|around|approx\\.?|ca\\.|cerca de)?${SO}*${CURTO}${SO}*(?=$|[\\n|•·:;,.*"”-])`), // "Scene 1 - 5 sec", "Duration: 5 seconds"
  re(`(?<!\\p{L})(?:${CENA}|${ORDEM})(?!\\p{L})[^\\n.!?]{0,40}?${CURTO}`), // "each shot lasts 5 seconds", "the first 3 seconds"
  re(`(?<!\\p{L})${CENA}${SO}*#?\\d{1,2}(?!\\p{N})[^\\n.!?]{0,40}?${PLURAL}`), // "Scene 1: five seconds"
  re(`${CURTO}${SO}*(?:each|per|por|cada|pro|par|${CENA})(?!\\p{L})`), // "5 sec each", "3-second shots"
  re(`(?<!\\p{L})(?:duration|duração|duración|durée|dauer)[\\p{L}_]*"?${SO}*[:=]${SO}*"?${ATE_15}(?![\\p{N}.,:]|${SO}*-?(?:min|\\p{N}))`), // "Duration: 5"
  re('(?<![^\\n])[^\\S\\n]*[[(]?0?[0-2]\\.[0-5]\\d-0?[0-2]\\.[0-5]\\d(?!\\p{N})'), // "0.00-0.04" abrindo a linha
]
/** O rótulo do modelo do nosso escritor (app/api/generate-script): marca a abertura, não um tempo que alguém escolheu. */
const ROTULO_DA_CASA = /^([^\S\n]*[*_#]*[^\S\n]*HOOK)[^\S\n]*\([^\S\n]*0-\d{1,2}[^\S\n]*s[^\S\n]*\)/gmu
const numero = (x: string): number => Number(x.replace(',', '.'))

/** O autor escreveu tempo em alguma cena destes textos (o roteiro como ele mandou e a ideia dele)? */
export function tempoDoAutor2612(textos: ReadonlyArray<unknown>): boolean {
  return textos.some((bruto) => {
    if (typeof bruto !== 'string' || !bruto.trim()) return false
    const t = umaEscrita(bruto).replace(ROTULO_DA_CASA, '$1')
    // a faixa que só começa dos 15 s em diante é o tamanho do filme ("a 30-45 second video"), a não ser entre colchetes ou no rótulo de uma cena
    for (const m of t.matchAll(FAIXA)) if (numero(m[1]) < numero(m[2]) && numero(m[2]) <= 180 && (numero(m[1]) < 15 || re(`(?:\\[[^\\]\\n]*|(?<!\\p{L})${CENA}${SO}*#?\\d+[^\\n]{0,40})$`).test(t.slice(0, m.index)))) return true
    for (const m of t.matchAll(FAIXA_NUA)) if (numero(m[1]) < numero(m[2]) && numero(m[2]) <= 90) return true
    return DA_CENA.some((r) => r.test(t))
  })
}
