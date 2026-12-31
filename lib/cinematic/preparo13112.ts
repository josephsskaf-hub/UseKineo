import { seedanceShortMarkedScenes, SEEDANCE_SHORT_CLIPS } from '@/lib/durationByEngine'
import { cenasSemRecado2712 } from '@/lib/scriptParser'
import { cenasSemRubrica1112 } from './rubricaNaoViraFala1112'
import { rotulosDeFalante0812 } from './omni15Nota95_0812'
import { lerSujeitoDoPedido, pedidoOriginalDoSujeito } from './sujeitoObrigatorio'
import { primeiraFraseDaFala } from './sujeitoTodosMotores'

export const PREPARO_1_3112: 'off' | 'public' = 'public'

// Uma instância por manipularPost. Cada consumidor continua recebendo o erro
// original, inclusive se o pedido terminar sem chegar a consumir a promessa.
export function memoDoPedido3112() {
  const leituras = new Map<string, Promise<unknown>>()
  return function umaVez<T>(chave: string, ler: () => Promise<T>): Promise<T> {
    const pronta = leituras.get(chave)
    if (pronta) return pronta as Promise<T>
    const leitura = ler()
    leitura.catch(() => undefined)
    leituras.set(chave, leitura)
    return leitura
  }
}

// A rota ainda pode redistribuir um texto colado ou curto. Só antecipar
// blocos já fechados. Trabalhar em cópias sem tocar nas legendas da rota.
export function falasFixas3112(roteiro: Parameters<typeof seedanceShortMarkedScenes>[0], rubrica: boolean, rotulos: boolean) {
  const n = SEEDANCE_SHORT_CLIPS
  if (roteiro.segments.length < n) return null
  const partes = roteiro.segments.length === n ? roteiro.segments : seedanceShortMarkedScenes(roteiro, n)
  if (partes.length !== n || partes.some(p => !p.voiceover.trim())) return null
  const cenas = partes.map(p => ({ voiceover: p.voiceover, caption: '' }))
  if (rubrica) cenasSemRubrica1112(cenas, () => '')
  cenasSemRecado2712(cenas, () => '')
  const falas = cenas.map(c => c.voiceover)
  if (rotulos && rotulosDeFalante0812(falas.join('\n')).length) return null
  return falas
}

export function iniciarSujeito3112(memo3112: ReturnType<typeof memoDoPedido3112>,
  dados: Parameters<typeof pedidoOriginalDoSujeito>[0] & { falas: string[] }) {
  const texto = pedidoOriginalDoSujeito(dados).pedido || primeiraFraseDaFala(dados.falas[0])
  if (texto) void lerSujeitoDoPedido(texto, { memo3112 }).catch(() => undefined)
}
