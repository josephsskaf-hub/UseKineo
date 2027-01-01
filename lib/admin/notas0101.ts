type Visual = 'filme realista' | 'cartoon 3D' | 'anime' | 'desenho'
export type Tipo = Visual | `${Visual} · ${'narrado' | 'conversa'}`
export type Filme = { id: string; idioma: string | null; traducao?: string; tipo: Tipo | null; origem: 'cliente' | 'nosso'; pedido: string; duracao: number | null }
export type Revisao = { conferente: number | null; defeitos: string[] }
export type Voto = { tipo?: Tipo | null; nota: number | null; comentario: string; pulou: boolean; conferente: number | null; lista: string }
export type Evento = { session_id: string; metadata: Voto }
export type Avaliado = Filme & { nota: number; comentario: string; conferente: number | null }

export function ultimos(eventos: Evento[]) {
  // A consulta entrega os eventos em ordem de gravação.
  return new Map(eventos.map(e => [e.session_id, e.metadata]))
}

export function resumo(votos: Map<string, Voto>) {
  const valores = [...votos.values()].filter(v => !v.pulou && v.nota !== null)
  const pares = valores.filter(v => v.conferente !== null)
  const media = (itens: Voto[], campo: 'nota' | 'conferente') =>
    itens.length ? itens.reduce((s, v) => s + Number(v[campo]), 0) / itens.length : null
  const tipos = [...new Set(valores.map(v => v.tipo))].flatMap(tipo => {
    if (!tipo) return []
    const grupo = valores.filter(v => v.tipo === tipo)
    return grupo.length < 2 ? [] : [{ tipo, total: grupo.length, media: media(grupo, 'nota') }]
  })
  const total = valores.length
  return { total, tipos, meta: Math.max(10, Math.ceil(total / 5) * 5), pares: pares.length,
    sua: media(valores, 'nota'), suaNosPares: media(pares, 'nota'), conferente: media(pares, 'conferente') }
}

export type Resumo = ReturnType<typeof resumo>
export type Dia = { lista: string; resumo: Resumo; filmes: Filme[]; avaliados: Avaliado[]; temMais: boolean }

export const decimal = (n: number | null) => n === null ? '—' : n.toFixed(1).replace('.', ',')

export function diferencas(avaliados: Avaliado[]) {
  const distancia = (f: Avaliado) => Math.abs(f.nota - Number(f.conferente))
  return avaliados.filter(f => f.conferente !== null).sort((a, b) => distancia(b) - distancia(a)).slice(0, 2)
}

export function precisaTraduzir(f: Filme) {
  return !!f.idioma && f.idioma !== 'pt' && f.idioma !== 'en'
}

export type Candidato = Filme & Revisao & { textoFalado: string; primeiro: boolean; criado: number; url: string }

export function ordenar(filmes: Candidato[]) {
  const recentes = [...filmes].sort((a, b) => b.criado - a.criado || a.id.localeCompare(b.id))
  const fila = new Set<string>()
  function pegar(max: number, aceita: (f: Candidato) => boolean) {
    for (const f of recentes) {
      if (fila.has(f.id) || !aceita(f)) continue
      fila.add(f.id)
      if (--max === 0) break
    }
  }
  pegar(3, f => f.origem === 'cliente' && f.primeiro && f.conferente !== null && f.conferente <= 7.5)
  pegar(3, f => f.origem === 'cliente' && f.conferente !== null && f.conferente >= 9)
  pegar(2, f => f.origem === 'cliente' && f.conferente === null)
  pegar(2, f => f.origem === 'nosso')
  pegar(Infinity, () => true)
  return [...fila]
}
