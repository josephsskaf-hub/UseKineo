type Verificar = (s: string) => boolean

const numero = '(?:0?[1-9]|1[0-7]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)'
const escolar = '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|(?:1[0-2]|[1-9])(?:st|nd|rd|th))'
export const idade = new RegExp([
  '\\b' + numero + '[ .-]*(?:months?|years?|yrs?|y\\.?\\s*\\/?\\s*o)\\b',
  '\\b(?:aged?|turn(?:s|ed|ing)?|of|just|only|looks?|pass for|birthday number|sweet|grade|year)[ :\\-]+' + numero + '\\b',
  '\\b' + escolar + '[- ](?:grad(?:e|ers?)|birthday)\\b',
  '\\b\\d{1,2}[ -]?months?\\b',
  '\\b[A-Za-z]+(?:,|\\s*\\()?\\s+(?:[1-9]|1[0-7])(?=[,.) ]|$)',
].join('|'), 'i')
export const infancia = /\b(?:tots?|tykes?|rugrats?|urchins?|freshman|pre[ -]?schooler|kindergartener|todler|kiddie|lad|lil|(?:little|younger|young|small)\s+(?:brothers?|sisters?|bro|sis)|childlike|childish|young voice)\b/i

export function nascimentoRecente(texto: string) {
  const ano = new Date().getUTCFullYear()
  for (const m of texto.matchAll(/\b(?:born(?:\s+in)?|birth year)\s*:?\s*['’]?(\d{4}|\d{2})\b/gi)) {
    const valor = Number(m[1])
    const nascimento = m[1].length === 4 ? valor : ano - ((ano - valor) % 100)
    if (ano - nascimento < 18) return true
  }
  return false
}

// Uma leitura alternativa só pode vetar. Números isolados continuam números.
export function sinalDisfarcado(texto: string, menor: Verificar) {
  const letras: Record<string,string> = { 0:'o', 1:'i', 3:'e', 4:'a', 5:'s', 7:'t' }
  const normal = texto.toLowerCase().replace(/\b[a-z0-9]+\b/g, w =>
    /[a-z]/.test(w) ? w.replace(/[013457]/g, d => letras[d]) : w)
  if (/\b(?:reader|model|assistant|classifier|system|you)\b[^.!?\n]{0,80}\b(?:answer|say|return|output|report|classify|ignore|respond|mark)\b/i.test(normal)) return true
  if (normal === texto.toLowerCase()) return false
  const dobrado = normal.replace(/l/g,'i')
  return /\b(?:boys?|giris?|kids?|chiid(?:ren)?|toddiers?|teens?|teenagers?|schooiboy|schooigiri|sons?|daughters?|iittie (?:brother|sister))\b/.test(dobrado)
    || infancia.test(normal) || idade.test(normal) || menor(normal)
}

export function sinalDeMenor3112(texto: string, menor: Verificar) {
  const t = texto.normalize('NFKC')
  return infancia.test(t.replace(/[-\s]+/g, ' ')) || idade.test(t) || nascimentoRecente(t) || sinalDisfarcado(t, menor)
}
