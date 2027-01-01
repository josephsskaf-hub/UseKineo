// A-FOTO-MANDA-3112: recibo exato do gancho em lib/kling4Trial.ts. Edição a mais continua reprovando.
const TROCAS = [
  ['; fotoManda3112?: (plano: string) => string }', ' }'],
  ['      if (timing?.fotoManda3112) prompt = timing.fotoManda3112(prompt)\n', ''],
]
/** Sem os dois trechos, ou com um pedaço faltando, devolve o texto como veio. */
export function semFotoManda3112(texto) {
  const t = texto.replace(/\r\n/g, '\n')
  return TROCAS.some(([novo]) => t.split(novo).length !== 2) ? t : TROCAS.reduce((s, [novo, antigo]) => s.replace(novo, () => antigo), t)
}
