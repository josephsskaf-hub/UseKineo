// KINEO-DUPLA-3-3012 — os guardiões antigos respondem no formato da chamada antiga (speakers + shots). Quando o escritor pede só as quatro falas, a MESMA resposta vira esse formato:
// quem fala vira A ou B, a deixa vira a ação, a linha vira o texto. Idade, papel, aparência e nome somem, porque o modelo não os escreve mais.
export const pedeAsFalas = (corpo) => corpo?.response_format?.json_schema?.name === 'falas_da_dupla'
export function noFormatoPedido(corpo, antiga) {
  if (!pedeAsFalas(corpo)) return antiga
  const [, a, b] = corpo.messages[1].content.toLowerCase().split('\n')
  const chamado = (s) => [s?.name, s?.role].filter(Boolean).map((x) => String(x).toLowerCase())
  const letra = (s) => (chamado(s).some((x) => a.includes(x)) ? 'A' : chamado(s).some((x) => b.includes(x)) ? 'B' : null)
  const donos = antiga.speakers.map(letra)
  if (new Set(donos).size !== donos.length || donos.includes(null)) donos.forEach((_, i) => { donos[i] = i ? 'B' : 'A' }) // na dúvida, a ordem
  const de = new Map(antiga.speakers.flatMap((s, i) => chamado(s).map((x) => [x, donos[i]])))
  const quem = (letraDele) => ({ quem_fala: antiga.speakers[donos.indexOf(letraDele)]?.quem_fala ?? 'original' })
  return { A: quem('A'), B: quem('B'), ...Object.fromEntries(antiga.shots.map((s, i) => ['shot' + (i + 1), { who: de.get(String(s.lines[0]?.speaker).toLowerCase()) ?? (i % 2 ? 'B' : 'A'), action: s.cue, text: s.lines.map((l) => l.line).join(' ') }])) }
}
