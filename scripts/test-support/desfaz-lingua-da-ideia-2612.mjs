// KINEO-LINGUA-DA-IDEIA-2612 — tira de lib/textLanguage.ts, em memória, as duas linhas novas (o import e a leitura de todas as línguas), para as camadas antigas conferirem a base delas.
// Sem a marca = intocado; trecho mudado = lança, e quem mexeu ali acerta aqui.
export function semLinguaDaIdeia2612(texto, p) {
  const rel = String(p ?? '').split(String.fromCharCode(92)).join('/')
  if (typeof texto !== 'string' || !/(?:^|\/)lib\/textLanguage\.ts$/.test(rel) || !texto.includes('KINEO-LINGUA-DA-IDEIA-2612')) return texto
  const crlf = texto.includes('\r\n')
  let t = texto.replace(/\r\n/g, '\n')
  for (const re of [/import \{ lerLingua2612, LINGUA_DA_IDEIA_2612 \} from '[^'\n]*' \/\/ KINEO-LINGUA-DA-IDEIA-2612[^\n]*\n\n/, / {2}if \(LINGUA_DA_IDEIA_2612 === 'public'\) \{ \/\/ KINEO-LINGUA-DA-IDEIA-2612[^\n]*\n(?: {4}[^\n]*\n)+ {2}\}\n/]) {
    if (!re.test(t)) throw new Error('desfaz KINEO-LINGUA-DA-IDEIA-2612: trecho ausente em ' + rel)
    t = t.replace(re, '')
  }
  if (t.includes('KINEO-LINGUA-DA-IDEIA-2612')) throw new Error('desfaz KINEO-LINGUA-DA-IDEIA-2612: sobrou trecho em ' + rel)
  return crlf ? t.replace(/\n/g, '\r\n') : t
}
