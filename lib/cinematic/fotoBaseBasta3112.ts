import { difere2612, esperadoDoTexto2612, lerFiguras2612, PERGUNTA_DA_FOTO_2612, type FichaLida2612 } from './figurasDaFoto2612'

export const FOTO_BASE_BASTA_3112: 'off' | 'internal' | 'public' = 'internal'

type Filme = {
  casa: boolean
  curto: boolean
  herdado: boolean
  estrela: boolean
  pessoal: boolean
  infantil: boolean
  elenco: readonly FichaLida2612[]
}

// Guardar a observação por URL. Uma nova tentativa não herda o parecer da anterior.
export function observarBase3112(f: Filme, modo = FOTO_BASE_BASTA_3112) {
  if (!(modo === 'public' || (modo === 'internal' && f.casa)) || !f.curto ||
      f.herdado || f.estrela || f.pessoal || f.infantil || f.elenco.length !== 1) return null
  const vistas = new Map<string, ReturnType<typeof lerFiguras2612>[]>()
  return {
    pergunta: PERGUNTA_DA_FOTO_2612,
    ler(url: string, raw: string) {
      vistas.set(url, [...(vistas.get(url) ?? []), lerFiguras2612(raw)])
    },
    basta(url: string, ficha: FichaLida2612, sexo: 'man' | 'woman' | null, desenho: boolean) {
      const e = esperadoDoTexto2612(ficha, sexo)
      if (e.varios || e.seres?.length !== 1) return false
      return vistas.get(url)?.every(v => {
        if (v.imagens !== 1 || v.figuras?.length !== 1) return false
        const pessoa = v.figuras[0]
        return pessoa.ser === e.seres![0] && (pessoa.ser !== 'human' || !!(pessoa.sexo && pessoa.idade)) &&
          !difere2612(pessoa, e, desenho).length
      }) === true
    },
  }
}
