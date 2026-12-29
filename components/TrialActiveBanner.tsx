'use client'

import { useMensagem } from '@/components/Maestro2912'

// A linha do filme grátis, no alto das telas de quem entrou.
// Quem a vê é decidido pelo servidor: filmeGratisNaCaixa sobre GET /api/credits, a mesma regra da caixa de criar e do menu de presentes.
// Quem já fez o filme, já pagou ou não tem o teste não vê nada. Leitura que falha também não mostra.
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { trackEvent } from '@/lib/analytics'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { filmeGratisNaCaixa } from '@/lib/growth/filmeGratisNaCaixa'
import { firstFilmDetourAllowed } from '@/lib/growth/primeiroFilmeNaTela'
import './trialActiveBanner.css'

// Dispensa e impressão contam a mesma unidade: uma conta, um dia. O dia é UTC, para não mudar com o relógio do aparelho.
const DISMISSED_PREFIX = 'kineo_trial_active_banner_dismissed_v1'
const SHOWN_PREFIX = 'kineo_trial_active_banner_shown_v1'
const DESTINO = '/create/film'

/** Nas telas de criar a pessoa já está fazendo o filme: um atalho ali abandonaria a ideia dela. */
const naTelaDeCriar = (pathname: string | null) => pathname === '/studio' || !firstFilmDetourAllowed(pathname)

/** `reserve`: o servidor já sabe que a linha abre. O lugar fica guardado até a resposta chegar, e a tela não pula. */
export default function TrialActiveBanner({ userKey, reserve = false }: { userKey: string; reserve?: boolean }) {
  const t = useUiCopy()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [settled, setSettled] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  // O dia é carimbado uma vez: a chave da dispensa e a da impressão não se separam na virada da meia-noite.
  const dia = useRef(new Date(Date.now()).toISOString().slice(0, 10))
  const dismissKey = `${DISMISSED_PREFIX}:${userKey}:${dia.current}`
  const shownKey = `${SHOWN_PREFIX}:${userKey}:${dia.current}`

  // A faixa mora no layout, que não remonta: quando o saldo muda, ela pergunta de novo.
  useEffect(() => {
    const reler = () => setRefreshToken((n) => n + 1)
    window.addEventListener('creditsChanged', reler)
    return () => window.removeEventListener('creditsChanged', reler)
  }, [])

  useEffect(() => {
    let vivo = true
    try {
      if (window.localStorage.getItem(dismissKey) === '1') { setSettled(true); return }
    } catch { /* sem armazenamento a linha continua valendo */ }
    void fetch('/api/credits', { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => { if (!r.ok) throw new Error('credits_lookup_failed'); return r.json() as Promise<unknown> })
      .then((conta) => { if (vivo) { setOpen(filmeGratisNaCaixa(conta)); setSettled(true) } })
      .catch(() => { if (vivo) setSettled(true) })
    return () => { vivo = false }
  }, [dismissKey, refreshToken])

  const visivel = open && !naTelaDeCriar(pathname)
  const mostrar = useMensagem('gratis', visivel)
  useEffect(() => {
    if (!visivel) return
    if (!mostrar) return
    try {
      if (window.localStorage.getItem(shownKey) === '1') return
      window.localStorage.setItem(shownKey, '1')
    } catch { /* melhor contar duas vezes do que nenhuma */ }
    void trackEvent('trial_active_banner_shown', { variant: 'free_film_line', surface: pathname, target_duration: TRIAL_FREE_FILM_SECONDS })
  }, [visivel, mostrar, shownKey, pathname])

  const dispensar = useCallback(() => {
    void trackEvent('trial_active_banner_dismissed', { variant: 'free_film_line' })
    try { window.localStorage.setItem(dismissKey, '1') } catch { /* volta na próxima visita */ }
    setOpen(false)
  }, [dismissKey])

  if (naTelaDeCriar(pathname)) return null
  if (open && !mostrar) return null
  if (!open) return reserve && !settled ? <div aria-hidden="true" data-trial-banner-reserve="1" className="kineo-aviso-teste kfl" /> : null
  const frase = `${t('First film free')} · ${t(`${TRIAL_FREE_FILM_SECONDS} s`)}`
  return (
    <div role="region" aria-label={frase} data-free-film-line="" className="kineo-aviso-teste kfl">
      <p><KineoBrandIcon size={20} /><span>{frase}</span></p>
      <Link href={DESTINO} onClick={() => { void trackEvent('trial_first_delivery_clicked', { source: 'trial_active_banner', variant: 'free_film_line', surface: pathname, target_duration: TRIAL_FREE_FILM_SECONDS }) }}>{t('Make it')}</Link>
      <button type="button" aria-label={t('Dismiss')} onClick={dispensar}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )
}
