// ASSINANTE-VOLTA-3012 — o que a pessoa ou o escritor escreveu só sai num e-mail assinado pelo Joseph se tiver forma de título ou de frase de história.
// Primeiro a estrutura, que não depende de língua: endereço, telefone, dinheiro, grito, código, caractere estranho, emoji em série, letra de outro alfabeto no meio da palavra. Depois as
// palavras que só um serviço diria ao cliente dele, nas línguas que o e-mail fala (e em português), e os palavrões que não têm outro sentido. O que passa daqui ainda vai para a leitura
// (subscriberEpisodeServer3012.ts), que entende o resto. Suspeitou: o e-mail sai na versão neutra. Módulo puro.
export type NotSigned = 'invisivel' | 'endereco' | 'telefone' | 'dinheiro' | 'grito' | 'caractere' | 'emoji' | 'alfabetos_misturados' | 'palavra_de_servico' | 'palavrao'

/** Caractere que não se vê: serve para esconder ou inverter texto. Os dois que juntam letras em hindi, persa e emoji ficam, mas não no meio de uma palavra das nossas letras. */
const INVISIVEL = /[\p{Cc}\p{Cs}\p{Co}\p{Cn}\u034f\u115f\u1160\u3164\uffa0\ufe00-\ufe0e]|(?![\u200c\u200d])\p{Cf}|(?<=[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Hebrew}])\p{Cf}/u
/** Letra, número, espaço, a pontuação de qualquer língua, "#9" e emoji. Fora disto não é título. */
const COMUM = /^(?:[\p{L}\p{M}\p{N}\p{Zs}.,;:!?¡¿'’‘‚"“”„«»‹›()\-–—‐‑…·&/+°×。、「」『』《》・〜！？：；（），׳״־،؛؟।॥\u200c\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]|#(?=\p{Nd})|\p{Extended_Pictographic}|\p{Regional_Indicator})*$/u
const CODIGO = /[©®™]|&(?:#x?[\da-f]+|[a-z]{2,8});|\p{M}{4}/iu

const ENDERECO = [
  /@|\/\/|(?<!\p{L})www(?!\p{L})/iu, // e-mail, perfil, https://, www
  /[\p{L}\p{N}-]\.\p{L}{2}|[a-z\d-]。[a-z]{2}|\s\.(?:com|net|org|io|app|info|shop|online|live)(?!\p{L})/iu, // evil.test, bit.ly/x, "evil .com"
  /\p{Nd}{1,3}(?:\.\p{Nd}{1,3}){3}/u,
  /(?<!\p{L})(?:dot|punto|punkt|point|punt|ponto|kropka|точка|נקודה)[\s-]*(?:com|net|org|io|app|info|shop|online|ком)(?!\p{L})/iu, // "evil dot com"
  /[([]\s*(?:at|dot|arroba|punto|punkt|point|ponto)\s*[)\]]/u, // "olive (at) mail (dot) com"
]
// 1914-1918 tem oito algarismos e não é telefone.
const TELEFONE = [/\+\s?\p{Nd}{2}|\p{Nd}{7}/u, /(?:\p{Nd}[\s().–-]{0,3}){8}\p{Nd}/u, /(?<!\p{Nd})\p{Nd}{3}[\s.-]\p{Nd}{4}(?!\p{Nd})/u, /\(\p{Nd}{2,4}\)\s*\p{Nd}{3}/u]
const DINHEIRO = [
  /\p{Sc}\s*\p{Nd}|\p{Nd}[\p{Nd}.,\s]*\p{Sc}|\p{Nd}\s*[%٪‰]/u,
  /\p{Nd}\s*(?:usd|eur|gbp|brl|inr|dollars?|dolar(?:es)?|bucks|euros?|reais|pesos|rupees?|yen|yuan|rubles?|руб\p{L}*|долл\p{L}*|евро|z[lł]|z[lł]ot\p{L}*|שקל\p{L}*|דולר\p{L}*|אירו)(?!\p{L})/u,
  /(?<!\p{L})(?:usd|eur|gbp|inr|rs\.?)\s?\p{Nd}/u,
  /\p{Nd}\s*(?:per ?cent|por ciento|por cento|prozent|pour cent|per cento|процент\p{L}*|אחוז\p{L}*|procent\p{L}*)/u,
]
/** Três palavras seguidas em maiúsculas, ou quase tudo em maiúsculas, ou "!!!". */
function grita(t: string): boolean {
  const altas = t.match(/\p{Lu}/gu)?.length ?? 0, baixas = t.match(/\p{Ll}/gu)?.length ?? 0
  return /[!?！？]{3}/u.test(t) || /(?<!\p{L})(?:\p{Lu}{2,}[^\p{L}\p{N}]+){2}\p{Lu}{2,}(?!\p{L})/u.test(t) || (altas >= 10 && altas > 2 * baixas)
}

/** "The Sign in the Window" não é "sign in". */
const SEM_LUGAR = '(?! (?:the|an?|my|his|her|their|our|this|that|every)(?!\\p{L}))'
// Sem acento e em minúsculas. O que também é palavra comum só entra com quem o acompanha: "cuenta" é contar, "tu cuenta" é a conta.
const SERVICO = [
  // en
  `credits?|free|freebies?|discounts?|coupons?|vouchers?|promo(?: ?codes?)?|giveaways?|refund(?:s|ed|ing)?|(?:un)?subscri(?:be|bed|ption|ptions)|passwords?|passcodes?|accounts?|(?:log(?:ged)?|sign) ?(?:in|on)${SEM_LUGAR}|(?:log|sign) ?(?:out|up)|clicks?|clicked|clicking|support|help ?desk|customer (?:service|care)|invoices?|billing|payments?|upgrades?|verify|verification|renew(?:s|ed|al|als)?|expires?|expired|gift ?cards?|your (?:plan|card|order|money|membership|bank|balance|films?|videos?)|dear (?:customer|client|user|member)|(?:pay|buy|order) now|e-?mails?|whatsapp|(?:on|my|our|via|join) telegram|telegram (?:me|channel|group|bot)|\\p{L}*kineo\\p{L}*`,
  // es, pt, it
  'creditos?|crediti|gratis|gratuit[oaei]s?|gratuitamente|descuentos?|descontos?|scont[oi]|cupon(?:es)?|cup(?:om|ons)|reembolsos?|rimbors[oi]|contrasenas?|senhas?|suscripcion(?:es)?|suscri[bp]\\p{L}*|inscreva(?:-se|m-se)|abbonament[oi]|abbonati|iscriviti|disiscri\\p{L}+|descadastr\\p{L}+|dar(?:se|te)? de baja|date de baja|(?:iniciar|inicia|inicie) sesion|registrate|(?:tu|vuestra|sua) (?:cuenta|conta)|(?:il )?tuo (?:conto|account)|clic|clica(?:r|re|te)?|clicca(?:re|te)?|clique (?:aqui|no|na|em)|soporte|suporte|assistenza clienti|accedi',
  // de, nl
  'guthaben|kostenlos\\p{L}*|rabatte?|gutscheine?|(?:ruck)?erstattung(?:en)?|abmelden|abbestellen|abo(?:s|nnement\\p{L}*|nnier\\p{L}*)?|passwort|passworter|kennwort|kontos?|konten|anmelden|einloggen|registrieren|(?:an)?klicken?|klicks?|kundendienst|kundenservice|tegoed|korting\\p{L}*|terugbetaling\\p{L}*|uitschrijven|afmelden|abonne\\p{L}+|wachtwoord\\p{L}*|inloggen|aanmelden|klik|klikken|klantenservice',
  // fr
  'gratuite?s?|gratuitement|code promo|rabais|rembours\\p{L}+|(?:se )?desabonne\\p{L}*|desinscri\\p{L}+|abonnements?|abonnez(?:-vous)?|mots? de passe|(?:votre|ton) compte|connectez-vous|identifiez-vous|cliquez|cliquer|service client',
  // pl
  'kredyt\\p{L}*|darmow\\p{L}+|za darmo|zniz[kc]\\p{L}+|rabat\\p{L}+|kupon\\p{L}*|zwrot (?:pieniedzy|srodkow)|wypisz|wypisac|subskry\\p{L}+|has[lł]\\p{L}{1,3}|kont(?:o|a|em|ach)|koncie|zaloguj|zalogowac|logowani\\p{L}+|kliknij|kliknac|obs[lł]uga klienta|pomoc techniczna',
  // ru
  'кредит\\p{L}*|бесплатн\\p{L}*|скид(?:к\\p{L}+|ок)|промокод\\p{L}*|купон\\p{L}*|возврат\\p{L}* (?:денег|средств)|отпи(?:сать\\p{L}*|шись|шитесь|ск\\p{L}+)|подпи(?:ск\\p{L}+|шись|шитесь)|парол\\p{L}+|аккаунт\\p{L}*|учетн\\p{L}+ запис\\p{L}+|логин\\p{L}*|(?:войти|вход) в (?:систему|аккаунт|кабинет)|клик(?:ни\\p{L}*|ай\\p{L}*)?|нажми(?:те)? (?:здесь|сюда|на)|служб\\p{L}+ поддержки|техподдержк\\p{L}+',
  // he
  '[והבלמכש]{0,2}(?:חינם|קרדיט(?:ים)?|הנחה|הנחות|קופון|סיסמ(?:ה|א|ת|אות)|להסרה|מנוי|מנויים|החזר כספי|התחבר(?:ו|ות)?|לחצ?ו? כאן|הקליקו?|שירות לקוחות|תמיכה טכנית|חשבונך|חשבון של(?:ך|כם))',
]
// Só os que não têm outro sentido em nenhuma das línguas. O resto (e as grafias inventadas) é com a leitura.
const PALAVRAO = [
  'fuck\\p{L}*|motherfuck\\p{L}*|shit\\p{L}*|bullshit|cunts?|assholes?|bitch(?:es)?|whores?|sluts?|nigg\\p{L}+|fagg\\p{L}+',
  'put[ao]s?|mierda|joder|cabron(?:es)?|pendej[oa]s?|porra|caralho|foda\\p{L}*|merda|cazzo|vaffanculo|stronz[oaie]|puttan[ae]',
  'schei(?:ss|ß)\\p{L}*|arschloch|hurensohn|fotzen?|ficken?|putain|merde|connards?|connasses?|encule\\p{L}*|salopes?|klootzak|hoer(?:en)?|godverdomme',
  'kurw\\p{L}+|chuj\\p{L}*|(?:wy|za|po)?jeba\\p{L}+|(?:s|wy)?pierd[oa]l\\p{L}+|ху[йяюе]\\p{L}*|\\p{L}{0,3}пизд\\p{L}*|\\p{L}{0,3}[её]ба[лнт]\\p{L}*|бля(?:дь|ть|ди)?|זונה|שרמוטה|כוס אמק',
]
const palavras = (listas: readonly string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${listas.join('|')})(?![\\p{L}\\p{N}])`, 'u')
const DE_SERVICO = palavras(SERVICO), DE_BAIXO = palavras(PALAVRAO)
/** Letra por letra não se sabe onde uma palavra acaba ("f r e e v i d e o s"): basta conter. */
const SOLETRADO = /free|credit|discount|refund|subscri|passwor|account|login|signin|signup|click|support|kineo|fuck|shit|gratis|gratuit/u

const semAcento = (t: string) => t.normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}+/gu, '').normalize('NFC').toLowerCase()
const TROCAS: Readonly<Record<string, string>> = { 0: 'o', 3: 'e', 4: 'a', 5: 's', 7: 't', '|': 'l' }
/** O mesmo texto como quem quer passar pela lista o escreve: "fr33", "cl!ck", "un-sub-scribe", "freeee". */
function disfarces(t: string): string[] {
  const comLetras = (um: string) => t.replace(/[\p{L}\d!|]+/gu, (p) => (/\p{L}/u.test(p) ? p.replace(/!+$/, '').replace(/[013457!|]/g, (c) => TROCAS[c] ?? um) : p))
  return [t, comLetras('i'), comLetras('l'), t.replace(/(?<=\p{L})[-‐‑·](?=\p{L})/gu, ''), t.replace(/(\p{L})\1{2,}/gu, '$1'), t.replace(/(\p{L})\1{2,}/gu, '$1$1')]
}
const soletrados = (t: string): string[] => (t.match(/(?<!\p{L})(?:\p{L}[\s.,·/-]{1,3}){3,}\p{L}(?!\p{L})/gu) ?? []).map((p) => p.replace(/[\s.,·/-]/g, ''))

/** Por que este texto não sai assinado. null = tem forma de título ou de frase de história. */
export function whyNotSigned(text: string): NotSigned | null {
  if (INVISIVEL.test(text)) return 'invisivel'
  const t = text.normalize('NFKC'), base = semAcento(t)
  if (ENDERECO.some((r) => r.test(base))) return 'endereco'
  if (DINHEIRO.some((r) => r.test(base))) return 'dinheiro'
  if (TELEFONE.some((r) => r.test(t))) return 'telefone'
  if (!COMUM.test(t) || CODIGO.test(text)) return 'caractere'
  if ((t.match(/\p{Extended_Pictographic}|\p{Regional_Indicator}{2}/gu)?.length ?? 0) > 2) return 'emoji'
  if ((t.match(/[\p{L}\p{M}]+/gu) ?? []).some((p) => /\p{Script=Latin}/u.test(p) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(p))) return 'alfabetos_misturados'
  const formas = disfarces(base)
  if (formas.some((f) => DE_SERVICO.test(f)) || soletrados(base).some((p) => SOLETRADO.test(p))) return 'palavra_de_servico'
  if (formas.some((f) => DE_BAIXO.test(f))) return 'palavrao'
  return grita(t) ? 'grito' : null
}
