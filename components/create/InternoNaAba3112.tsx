'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { internoNaAba3112 } from '@/lib/create/comoCliente3112'

// Create e Library podem abrir o editor em outra URL, já sem o parâmetro.
export function InternoNaAba3112({ dono }: { dono: string }) {
  const parametro = useSearchParams()?.get('interno') ?? null
  useEffect(() => {
    if (parametro !== null) internoNaAba3112(dono, parametro)
  }, [dono, parametro])
  return null
}
