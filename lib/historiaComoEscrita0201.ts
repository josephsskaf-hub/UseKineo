// A leitura e a escrita enumeram as ações em paralelo. A lista de referência
// pertence à leitura, para o escritor não diminuir a meta ao omitir uma ação.
const enumerar = 'Count each distinct action or outcome in the original idea once, in order. Include the ending. Ignore appearance, setting, production notes and repeated descriptions of the same action.'
export const lerEventos0201 = 'events: for a short story or a visual request, copy a short exact phrase from the original for each event. ' + enumerar +
  ' Use [] for a theme without events or for other or ready. For a brief that only describes what happened to the narrator, include the events.'

const partes = { type: 'array', items: { type: 'integer', enum: [1, 2, 3] } }
export const esquemaEventos0201 = { type: 'array', items: {
  type: 'object', additionalProperties: false, required: ['voice', 'shot'], properties: { voice: partes, shot: partes },
} }

export function contarComoEscrita0201(texto: string, visual: boolean) {
  const fatos = 'For supplied events, why is the supplied outcome, never an invented reason. Name each actor by role or name on first mention. Tell every supplied action in the narration and show it in the corresponding shot, in order. End l3 and s3 on the exact supplied ending. Add no backstory, promise, wager, routine, motive or moral. Expand only visible steps of the same actions.'
  const base = visual ? texto
    .replace(/^why: .*$/m, 'why: the supplied outcome. object: the key prop.')
    .replace('tells that reason', 'tells the events')
    .replace(/l1 finds the character.*?and stops there\./, '')
    .replace(/^Two narrations in this voice.*$/m, '')
    : texto
      .replace('Then why is only the reason behind that ending, and you invent just what is missing between the events.', fatos)
      .replace(/^why: the secret of the story.*$/m, 'why: copy the supplied outcome. Never leave it empty or write a dash. The secret is only for a theme without events.')
      .replace('Examples of the level we want', 'Examples ONLY for themes without events')
      .replace('A line may mention a habit ("every night")', 'Mention a habit only if supplied or for a theme')
  return base.replace('Leave thoughts and offscreen backstory in the narration.', 'Never add offscreen history to supplied events.') + (visual ? '\n' + fatos : '') + '\ncoverage: ' + enumerar +
    ' One entry per original event. Two actions or one action with an outcome are always events, never a theme. voice lists the line numbers that actually tell it and shot lists the shot numbers that show it, in order. Use [] for missing evidence. Cover all three lines and shots. With fewer than three events, split an action across consecutive beats. For a theme without events or kind other return coverage: [].'
}

// Uma referência vazia é uma omissão declarada. Um índice impossível exige nova leitura.
export function defeitoCobertura0201(pedidos: number, cobertura: unknown) {
  if (!Array.isArray(cobertura)) return 'tipo'
  if (cobertura.length !== pedidos) return cobertura.length < pedidos ? 'curta' : 'longa'
  for (const campo of ['voice','shot']) {
    let anterior = 0
    const usadas = new Set<number>()
    for (const item of cobertura) {
      const refs = item?.[campo]
      if (!Array.isArray(refs)) return 'tipo'
      for (const [j,n] of refs.entries()) {
        if (!partes.items.enum.includes(n)) return n === 0 ? 'zero' : 'indice'
        if (j && n === anterior) return 'repetida'
        if (n < anterior || (j && n !== anterior + 1)) return 'ordem'
        usadas.add(n)
        anterior = n
      }
    }
    // Várias ações na mesma linha são válidas. Confira a repetição ambígua
    // quando ela deixa uma linha sem nenhuma referência.
    if (usadas.size < 3 && cobertura.every(i => i[campo].length) &&
        new Set(cobertura.map(i => i[campo].join(','))).size < pedidos) return 'repetida'
  }
}

export function avaliarEventos0201(pedidos: number, cobertura: unknown) {
  const itens = Array.isArray(cobertura) ? cobertura : []
  function medir(campo: 'voice' | 'shot') {
    const ocupadas = new Set<number>()
    let anterior = 0, total = 0
    for (let i = 0; i < pedidos; i++) {
      const refs = itens[i]?.[campo]
      if (!Array.isArray(refs) || !refs.length ||
          !refs.every((n, j) => partes.items.enum.includes(n) && (j ? n === refs[j - 1] + 1 : n >= anterior))) continue
      for (const n of refs) ocupadas.add(n)
      anterior = refs[refs.length - 1]
      total++
    }
    return { total, linhas: ocupadas.size }
  }
  const voz = medir('voice'), cena = medir('shot')
  const contagem = { pedidos, narrados: voz.total, mostrados: cena.total }
  const completa = itens.length === pedidos && voz.total === pedidos && cena.total === pedidos && voz.linhas === 3 && cena.linhas === 3
  // Primeiro a cobertura completa, depois os eventos narrados, os mostrados e as linhas úteis.
  const nota = completa ? Infinity : (voz.total * (pedidos + 1) + cena.total) * 7 + voz.linhas + cena.linhas
  return { completa, nota, contagem }
}
