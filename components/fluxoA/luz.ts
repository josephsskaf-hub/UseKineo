import { useEffect, useLayoutEffect, useState } from 'react'
import { PERGUNTAS, cenasDe, luzDaCena } from './cenas'

// A luz do filme acompanha a pessoa: a cena aberta em Idea segue até o filme pronto, que usa a cor do próprio quadro.
const antesDaTela = typeof window === 'undefined' ? useEffect : useLayoutEffect
const CHAVE = 'kineo_fluxo_cena'
export const LUZ_DO_FILME = luzDaCena(cenasDe('film')[0]?.nome)

export function guardarCena(nome: string) { try { sessionStorage.setItem(CHAVE, nome) } catch { /* sem storage, vale a luz de abertura */ } }
function luzGuardada() { try { const nome = sessionStorage.getItem(CHAVE); if ([...cenasDe('film'), ...PERGUNTAS].some(c => c.nome === nome)) return luzDaCena(nome) } catch { /* idem */ } return LUZ_DO_FILME }

/** A cor que mais aparece entre os pontos claros e vivos, sempre clara o bastante para o texto escuro do botão. Quadro cinza devolve null. */
export function luzDosPontos(pontos: ArrayLike<number>): string | null {
  const peso = new Array<number>(12).fill(0), soma = peso.map(() => [0, 0, 0])
  for (let i = 0; i + 3 < pontos.length; i += 4) {
    const [r, g, b] = [pontos[i], pontos[i + 1], pontos[i + 2]]
    const maior = Math.max(r, g, b), viva = maior - Math.min(r, g, b)
    if (maior < 70 || viva < 24) continue
    const h = maior === r ? ((g - b) / viva + 6) % 6 : maior === g ? (b - r) / viva + 2 : (r - g) / viva + 4
    const n = Math.floor(h * 2) % 12, p = viva * maior
    peso[n] += p
    soma[n][0] += r * p; soma[n][1] += g * p; soma[n][2] += b * p
  }
  const n = peso.indexOf(Math.max(...peso))
  if (peso[n] / (pontos.length / 4) < 260) return null
  const cor = soma[n].map(c => c / peso[n]), alto = Math.max(...cor)
  // Sobe até o brilho das luzes da casa e guarda o tom.
  return '#' + cor.map(c => Math.round(c / alto * 145 + 105).toString(16).padStart(2, '0')).join('')
}

/** `quadro`: imagem que o filme já trouxe. Sem ela, ou se o navegador não deixar ler, fica a luz da cena escolhida. */
export function useLuzDoFilme(quadro?: string | null): string {
  const [luz, setLuz] = useState(LUZ_DO_FILME)
  antesDaTela(() => setLuz(luzGuardada()), [])
  useEffect(() => {
    if (!quadro) return
    let vale = true
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const tela = document.createElement('canvas')
        tela.width = tela.height = 32
        const lapis = tela.getContext('2d')
        lapis?.drawImage(img, 0, 0, 32, 32)
        const cor = lapis && luzDosPontos(lapis.getImageData(0, 0, 32, 32).data)
        if (vale && cor) setLuz(cor)
      } catch { /* imagem que não se deixa ler: fica a luz da cena */ }
    }
    img.src = quadro
    return () => { vale = false }
  }, [quadro])
  return luz
}
