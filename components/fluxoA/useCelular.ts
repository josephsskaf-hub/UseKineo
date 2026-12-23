'use client'

import { useEffect, useState } from 'react'

/** Tela em pé: troca o filme largo pelo filme em pé. No servidor é sempre falso. */
export function useCelular() {
  const [sim, setSim] = useState(false)
  useEffect(() => {
    const regra = window.matchMedia?.('(max-width: 860px)')
    if (!regra) return
    const confere = () => setSim(regra.matches)
    confere()
    regra.addEventListener('change', confere)
    return () => regra.removeEventListener('change', confere)
  }, [])
  return sim
}
