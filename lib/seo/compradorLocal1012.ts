// KINEO-LIGA-PAGINAS-COMPRADOR-1012 [dono 10/12 14:34 "liga as páginas"] — texto de preço e de motores no idioma da
// página, para as páginas de país comprador em alemão, francês e espanhol (lotes 0612, Trio 2, de/fr/es e alternativas).
// Antes de ligar, a leitura da tradução achou inglês no meio da frase: "$X/mo", "… and …" e "(paid plans)".
// Regras: nenhum número escrito à mão (o preço vem de lib/marketingPrice, a lista de motores de lib/engineLaunch);
// o preço é de referência em dólar, porque o checkout abre na moeda do país.
import { STARTER_MO, STARTER_PRICE } from '@/lib/marketingPrice'
import { KINEO_ENGINE_LIST } from '@/lib/growth/vsRivaisAnswers'
import { isHollywoodLanguage } from '@/lib/textLanguage'

export type CompradorLang = 'en' | 'de' | 'fr' | 'es'

/** Preço do plano de entrada por mês, com o sufixo do idioma ("$X/Monat", "$X/mois", "$X/mes"). */
export function starterPorMes(lang: CompradorLang): string {
  if (lang === 'de') return `${STARTER_PRICE}/Monat`
  if (lang === 'fr') return `${STARTER_PRICE}/mois`
  if (lang === 'es') return `${STARTER_PRICE}/mes`
  return STARTER_MO
}

/** Aviso curto: o preço mostrado é de referência em dólar; o valor na moeda do país aparece no checkout. */
export function precoDeReferencia(lang: CompradorLang): string {
  if (lang === 'de') return 'Referenzpreis in US-Dollar; den Betrag in deiner Währung siehst du im Checkout.'
  if (lang === 'fr') return 'Prix de référence en dollars américains ; le montant dans votre devise s’affiche au paiement.'
  if (lang === 'es') return 'Precio de referencia en dólares estadounidenses; el importe en tu moneda aparece en el checkout.'
  return 'Reference price in US dollars; checkout shows the amount in your currency.'
}

const E: Record<Exclude<CompradorLang, 'en'>, { conj: string; paid: string }> = {
  de: { conj: ' und ', paid: '(nur bezahlte Pläne)' },
  fr: { conj: ' et ', paid: '(offres payantes)' },
  es: { conj: ' y ', paid: '(planes de pago)' },
}

/** A lista pública de motores com a conjunção e o "(paid plans)" no idioma da página. Os nomes dos motores não mudam. */
export function motoresNoIdioma(lang: CompradorLang, lista: string = KINEO_ENGINE_LIST): string {
  if (lang === 'en') return lista
  const { conj, paid } = E[lang]
  const i = lista.lastIndexOf(' and ')
  const comConj = i < 0 ? lista : lista.slice(0, i) + conj + lista.slice(i + ' and '.length)
  return comConj.split('(paid plans)').join(paid)
}

/**
 * Honestidade da voz por motor: os motores de voz própria só narram nas línguas de HOLLYWOOD_LANGUAGES (lib/textLanguage);
 * as demais línguas do catálogo saem por outros motores, e o Studio mostra quais na hora da escolha. Sem nome de motor
 * escrito à mão, para a frase não envelhecer. Devolve '' quando a língua da página narra em todos os motores.
 */
export function vozPorMotor(lang: CompradorLang): string {
  if (isHollywoodLanguage(lang)) return ''
  if (lang === 'de') return ' Die deutsche Erzählstimme gibt es derzeit nicht auf jedem Modell; das Studio zeigt dir bei der Auswahl, welche Modelle Deutsch sprechen.'
  if (lang === 'fr') return ' La narration en français n’est pas encore disponible sur tous les moteurs ; le Studio indique, au moment du choix, lesquels parlent français.'
  return ''
}
