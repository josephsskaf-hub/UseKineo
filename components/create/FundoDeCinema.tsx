'use client'

import { useEffect, useState } from 'react'
import { HOME_LOOPS_0112 } from '@/lib/home/homeLoops0112'
import type { Cena } from '@/components/media/AutoLoopVideo'

// KINEO-ESTUDIO-PAREDE-0812 [dono 08/12 16:25: "Uma coisa que tem filmes passando por trás, sabe? Uma coisa que mostra que ali é o lugar
// do filme. Isso é muito importante na hora do cliente comprar." · 16:29 print do /create/film: "Essa tela exatamente é aonde a gente
// precisa estar excepcional" · 16:33 devolveu a foto da opção A (parede de filmes)]
// Parede de cenas curtas dos filmes da casa (as mesmas da home: 384×240, 4 s, mudas, até 350 KB) atrás da caixa do estúdio.
// Freios (Fable 16:27): a parede escurece quando a pessoa entra no campo; com "menos movimento" não toca vídeo; no celular só 3 cenas.
// Selo sem nome de motor: a parede mistura filmes; o que ela promete é só que foram feitos aqui.
const DESENHOS = [
  ['raposa-lanterna', 'dragaozinho', 'pumpkin', 'wolf'],
  ['pumpkin', 'wolf', 'dragaozinho', 'raposa-lanterna'],
  ['dragaozinho', 'pumpkin', 'raposa-lanterna', 'wolf'],
] as const
const FILEIRAS: readonly (readonly string[])[] = [
  ['nazare', 'mary', 'lamen', 'volcano'],
  ['pescador', 'tunguska', 'leopardo', 'mars'],
  ['wolf', 'nazare', 'mary', 'lamen'],
]

function cena(nome: string, n: number): Cena | null {
  const lista = HOME_LOOPS_0112[nome]
  return lista && lista.length ? lista[n % lista.length] : null
}

export default function FundoDeCinema({ cartoon = false }: { cartoon?: boolean }) {
  const [modo, setModo] = useState<'nada' | 'curto' | 'cheio'>('nada') // o servidor e o 1º quadro não tocam nada
  useEffect(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
      setModo(window.matchMedia('(min-width: 760px)').matches ? 'cheio' : 'curto')
    } catch { /* sem matchMedia: fica o fundo liso */ }
  }, [])

  const library = cartoon ? DESENHOS : FILEIRAS
  const fileiras = modo === 'cheio' ? library : modo === 'curto' ? [library[0].slice(0, 3)] : []
  return <div className="cx-fundo" aria-hidden="true" data-cx-fundo={modo}>
    <div className="cx-parede">
      {fileiras.map((fila, i) => <div key={i} className={`cx-parede-fila cx-parede-fila-${i}`}>
        {fila.map((nome, j) => {
          const c = cena(nome, cartoon ? i : i + j)
          if (!c) return null
          return <video key={`${nome}-${j}`} muted loop playsInline autoPlay preload="auto">
            {c.webm ? <source src={c.webm} type="video/webm" /> : null}
            <source src={c.mp4} type="video/mp4" />
          </video>
        })}
      </div>)}
    </div>
    <div className="cx-fundo-veu" />
    <p className="cx-fundo-selo"><span>Every film here</span> was made in Kineo</p>
  </div>
}
