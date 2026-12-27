'use client'

// KINEO-CORTINA-SAIDA-0112 [Gemini 12E Sprint 1 · Fix 2, dono 01/12 pela CEO] — a cortina "Writing your script" do Studio
// ganha uma saída: se a mesma fase segura a tela por 15 s, aparece "Back to Film" (para a caixa do /create/film).
// Quem usa passa key={phase}: mudar de fase reinicia a contagem.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

export const CORTINA_SAIDA_MS = 15_000

/** SAIDA-DA-PAREDE-2712 — a cortina diz que o roteiro está sendo escrito. Se o pedido já foi gasto e nada anda (`parado`), em dois segundos a pessoa volta ao texto dela.
 *  Voltar no navegador também pode trazer esta tela congelada, com os relógios parados: aí é na hora. */
export function NadaAndando({ parado, sair }: { parado: () => boolean; sair: () => void }) {
  const agora = useRef({ parado, sair })
  agora.current = { parado, sair }
  useEffect(() => {
    let seguidas = 0
    const t = window.setInterval(() => {
      seguidas = agora.current.parado() ? seguidas + 1 : 0
      if (seguidas === 2) agora.current.sair()
    }, 1000)
    const congelada = (e: PageTransitionEvent) => { if (e.persisted) agora.current.sair() }
    window.addEventListener('pageshow', congelada)
    return () => { window.clearInterval(t); window.removeEventListener('pageshow', congelada) }
  }, [])
  return null
}

export default function CortinaSaida() {
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setVisivel(true), CORTINA_SAIDA_MS)
    return () => window.clearTimeout(t)
  }, [])
  if (!visivel) return null
  return (
    <p className="ff-sub" data-cortina-saida="" style={{ marginTop: 12 }}>
      Taking longer than usual?{' '}
      <Link href="/create/film" prefetch={false} style={{ color: 'var(--rc-primary)', fontWeight: 600 }}>
        Back to Film
      </Link>
    </p>
  )
}
