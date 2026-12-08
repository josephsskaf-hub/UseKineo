// KINEO-HOME-MEXENDO-0112 [dono 01/12 09:50 com print da home: "quero todos os vídeos mexendo" + "E trocando"; regra do Gemini, pedido 13]
// Cenas leves (384×240, 4 s, sem som, até 350 KB) dos cartões da grade Films/Cartoons da home, em public/home-loops/.
// Filmes da casa: 3 cenas do próprio filme (cortadas acima da legenda). Prévias curtas: 2 cenas se a prévia tem 6 s ou mais, senão 1.
// O título do cartão não muda: só a cena troca.
import type { Cena } from '@/components/media/AutoLoopVideo'

const c = (nome: string): Cena => ({ webm: `/home-loops/${nome}.webm`, mp4: `/home-loops/${nome}.mp4` })

export const HOME_LOOPS_0112: Readonly<Record<string, readonly Cena[]>> = {
  volcano: [c('volcano-1'), c('volcano-2'), c('volcano-3')],
  mary: [c('mary-1'), c('mary-2'), c('mary-3')],
  tunguska: [c('tunguska-1'), c('tunguska-2'), c('tunguska-3')],
  mars: [c('mars-1')],
  // KINEO-HOME-FILMES-REAIS-0812 — os 4 filmes realistas da casa de 08/12 (o leopardo só tem 1 cena: depois dela o motor trocou o bicho)
  lamen: [c('lamen-1'), c('lamen-2'), c('lamen-3')],
  nazare: [c('nazare-1'), c('nazare-2'), c('nazare-3')],
  leopardo: [c('leopardo-1')],
  pescador: [c('pescador-1'), c('pescador-2'), c('pescador-3')],
  pumpkin: [c('pumpkin-1')],
  wolf: [c('wolf-1')],
  dragaozinho: [c('dragaozinho-1'), c('dragaozinho-2')],
  'raposa-lanterna': [c('raposa-lanterna-1'), c('raposa-lanterna-2')],
}
