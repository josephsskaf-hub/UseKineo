import { CENAS_ZERO, CURIOSIDADE_NA_HOME_2712, PERGUNTAS_ZERO, capaZero, cenaZero, videoZero, type CenaZero } from '@/lib/home/homeZeroCenas'
import { LUZ_PADRAO, type Carta, type Filme } from './Palco'

// As cenas do fluxo são as mesmas da abertura da home. Vídeo novo lá aparece aqui.
export const cenasDe = (tipo: 'film' | 'cartoon') => CENAS_ZERO.filter(c => c.tipo === tipo)
/** CURIOSIDADE-NA-HOME-2712 — as perguntas da abertura da home. Não entram na fileira daqui, mas quem chega com uma delas abre com o filme dela. */
export const PERGUNTAS: readonly CenaZero[] = CURIOSIDADE_NA_HOME_2712 === 'off' ? [] : PERGUNTAS_ZERO
export const cenaPorId = (nome?: string | null) => PERGUNTAS.find(c => c.nome === nome) ?? cenaZero(nome)
export const luzDaCena = (id?: string | null) => cenaPorId(id)?.cor ?? LUZ_PADRAO

export const filmeDaCena = (cena: CenaZero, celular = false): Filme => ({
  id: cena.nome + (celular ? '-p' : ''),
  capa: capaZero(cena.nome, celular),
  capaCelular: capaZero(cena.nome, true),
  video: cena.pronto ? videoZero(cena.nome, celular) : undefined,
  foco: celular ? cena.focoCelular : cena.foco,
})

/** A cena numa carta em pé: a versão do celular, nítida no tamanho da carta. */
export const cenaNaCarta = (cena: CenaZero): Pick<Carta, 'imagem' | 'video'> => ({ imagem: capaZero(cena.nome, true), video: cena.pronto ? videoZero(cena.nome, true) : undefined })

/** As frases da pessoa sobre cenas da Kineo. As imagens são exemplo e a tela diz isso. */
export function cartasDoTexto(frases: readonly string[], cenas: readonly CenaZero[], primeira?: Pick<Carta, 'imagem' | 'video'>): Carta[] {
  const comTexto = frases.length > 1
  const total = comTexto ? frases.length : cenas.length + (primeira ? 1 : 0)
  return Array.from({ length: total }, (_, i) => {
    const cena = cenas[(primeira ? i - 1 + cenas.length : i) % cenas.length]
    return {
      id: 'carta-' + i,
      texto: comTexto ? frases[i] : undefined,
      ...(i === 0 && primeira ? primeira : comTexto ? { imagem: cenaNaCarta(cena).imagem } : cenaNaCarta(cena)),
    }
  })
}
