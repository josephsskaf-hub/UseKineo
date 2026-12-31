// CARTA-NAO-MENTE-2912 — a carta automática diz "that was our fault: a bug on our side, and it is fixed now. The same idea will work now". Antes ela ia para toda falha que não estivesse numa lista de recusas
// conhecidas, e cada recusa nova, ou traduzida, virava um "defeito consertado". A regra agora é a contrária: só o que se reconhece como quebra nossa. O que não se reconhece fica sem carta.

/** O produto assume a culpa com todas as letras. */
const ASSUMIDO = /on our side, not yours|stopped responding and we ended it|^We couldn't start your film\. This one is on us\./i
/** Uma peça nossa quebrou no meio: não gravou, não montou, não conferiu, não conseguiu mandar. Cada frase inteira, como o servidor a escreve. A frase genérica ("Something went wrong") também é queda de internet, e áudio que não abre ou plano vazio pedem outra ação da pessoa: ficam de fora. */
const QUEBROU = /^could not (?:store the voiceover|assemble the render|submit clips|analyze (?:that idea|topic))\b|\b(?:voiceover|video|audio|music) generation failed\b|^all ai clips failed\b|could not (?:be verified|verify this ai generation)|do not match their signed generation|belongs to a different cinematic request|^this cinematic generation was closed\b|\bis not defined\b|^typeerror\b|\bvoiceover_script is required\b/i

export function defeitoNosso2912(erro: string | null | undefined): boolean {
  const e = String(erro ?? '').trim()
  return ASSUMIDO.test(e) || QUEBROU.test(e)
}
