'use client'

// KINEO-CORTINA-SAIDA-0112 [Gemini 12E Sprint 1 · Fix 2, dono 01/12 pela CEO] — a cortina "Writing your script" do Studio
// ganha uma saída: se a mesma fase segura a tela por 15 s, aparece "Back to Film" (para a caixa do /create/film).
// Quem usa passa key={phase}: mudar de fase reinicia a contagem.
import { useEffect, useState } from 'react'
import Link from 'next/link'

export const CORTINA_SAIDA_MS = 15_000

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
