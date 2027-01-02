'use client'

// ═══ KINEO-AVISO-DE-PRONTO-2026-08-21 ══════════════════════════════════════
//
// POR QUE ISTO EXISTE, e por que NÃO é "cortar a espera":
//
// Passei a manhã tentando cortar a espera e a medição matou o plano. Da
// tabela `broll_metrics` (342 renders / 14 dias):
//     nosso código ........... 18,4s mediana
//     Creatomate ............ 182,7s mediana (p90 316,4s)
// 90% do relógio é o fornecedor renderizando 1080×1920@24. O custo dele é
// linear em pixels×fps×duração, então a ÚNICA alavanca real é baixar
// resolução — e o fundador vetou qualquer coisa que estrague o resultado.
// Otimizar os nossos 18s economizaria ~9% de uma espera de 3 minutos: trabalho
// grande, ganho invisível.
//
// ENTÃO A PERGUNTA CERTA MUDOU. Não é "quanto tempo dura?", é "quanto tempo a
// pessoa PASSA esperando?". E essas duas coisas se descolam por um motivo
// banal: em 3 minutos ninguém fica olhando uma barra. A pessoa troca de aba.
// Quando o filme fica pronto, a aba do Kineo está no fundo e ninguém avisa —
// o vídeo pronto espera pela pessoa em vez de a pessoa esperar pelo vídeo.
//
// Isso não é teoria: `send-video-ready` existe desde 03/08 porque 70% de quem
// gerava nunca baixava, e o cron nasceu justamente para alcançar quem "fechou
// a aba durante os 3-7 min de render". Só que e-mail chega em 30 MINUTOS, no
// melhor caso — a pessoa já saiu do modo de trabalho. Este aviso chega no
// SEGUNDO em que o filme existe, enquanto ela ainda está no computador, com a
// aba aberta a um clique de distância.
//
// O QUE ELE FAZ (nesta ordem de agressividade, e a ordem importa):
//   1. TÍTULO DA ABA pisca "🎬 Your film is ready" — zero permissão, zero
//      dependência, funciona em todo browser. É 90% do valor.
//   2. FAVICON ganha um ponto — reforço visual para quem tem 20 abas e não
//      lê título.
//   3. Notificação do sistema SÓ se a pessoa JÁ concedeu permissão antes.
//      NUNCA pedimos permissão aqui: um popup de permissão no meio de uma
//      espera é exatamente o tipo de atrito que faz fechar a aba, e o ganho
//      marginal sobre o título piscando é pequeno.
//
// SOM (mudou em 09/12, KINEO-FILME-PRONTO-0912). Até 08/12 a regra era "nada de
// som" (reunião, fone, filho dormindo). O dono pediu o som em 09/12 (~04h): 18 de
// 47 pessoas nunca viram o filme pronto. Ficou o meio-termo: SÓ na tela que pede
// (`som: true`, hoje a do filme), SÓ com a aba no fundo, SÓ se a pessoa já
// interagiu com a página (regra do navegador e do dono), duas notas curtas e
// baixas (lib/growth/filmeProntoAviso0912.ts, SOM_DE_PRONTO). Falhou, fica mudo.
//
// NOTIFICAÇÃO CLICADA volta à aba (window.focus), que é a tela de revelação; o
// clique grava film_ready_notification_clicked. A volta à aba depois do pronto
// grava film_ready_tab_returned (uma vez por render).
//
// ⚠️ SÓ DISPARA COM A ABA EM SEGUNDO PLANO (`document.hidden`). Quem está
// olhando a tela já viu o vídeo aparecer; piscar o título para essa pessoa é
// ruído puro. E o efeito se desfaz sozinho no primeiro foco.

import { useEffect, useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { SOM_DE_PRONTO, filmReadyEventMeta, podeTocarSom } from '@/lib/growth/filmeProntoAviso0912' // KINEO-FILME-PRONTO-0912

// KINEO-FILME-PRONTO-0912 — a marca "a pessoa já mexeu nesta página" para o navegador sem navigator.userActivation.
let marcouInteracao = false
let ouvindoInteracao = false
function ouvirInteracao() {
  if (ouvindoInteracao || typeof window === 'undefined') return
  ouvindoInteracao = true
  const marca = () => { marcouInteracao = true }
  for (const ev of ['pointerdown', 'keydown', 'touchstart'] as const) window.addEventListener(ev, marca, { capture: true, passive: true })
}

type CtxDeAudio = typeof AudioContext
export function tocarSomDePronto() {
  try {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }) : null
    if (!podeTocarSom({ hasBeenActive: nav?.userActivation?.hasBeenActive ?? null, marcouInteracao })) return
    const w = window as unknown as { AudioContext?: CtxDeAudio; webkitAudioContext?: CtxDeAudio }
    const Ctx = w.AudioContext ?? w.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    void ctx.resume().catch(() => {})
    const t0 = ctx.currentTime + 0.02
    for (const n of SOM_DE_PRONTO.notas) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = n.hz
      gain.gain.setValueAtTime(0.0001, t0 + n.inicio)
      gain.gain.exponentialRampToValueAtTime(SOM_DE_PRONTO.volume, t0 + n.inicio + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.inicio + n.duracao)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t0 + n.inicio)
      osc.stop(t0 + n.inicio + n.duracao + 0.02)
    }
    setTimeout(() => { void ctx.close().catch(() => {}) }, 1500)
  } catch {
    // som é enfeite: nunca derruba o aviso
  }
}

export interface ReadyBeaconOpcoes {
  /** Web Push owns the system notification, even if the tab is still open. */
  pushOnly?: boolean
  steady?: boolean
  /** toca o som curto de pronto (só com a aba no fundo e se a pessoa já interagiu). */
  som?: boolean
  /** qual tela avisou (vai nos eventos film_ready_*). */
  surface?: string
  badgeFavicon?: boolean
}

function addReadyFavicon(): () => void {
  const original = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  const logo = new Image()
  const icon = document.createElement('link')
  icon.rel = 'icon'
  const url = new URL(original?.href ?? '/favicon.svg', window.location.href)
  if (url.origin !== window.location.origin) return () => {}
  logo.onload = () => {
    context.drawImage(logo, 0, 0, 32, 32)
    context.beginPath()
    context.arc(25, 7, 6, 0, 2 * Math.PI)
    context.fillStyle = '#ffbf75'
    context.fill()
    icon.href = canvas.toDataURL()
    document.head.append(icon)
  }
  logo.src = url.href
  return () => { logo.onload = null; icon.remove() }
}

/** O título volta ao normal assim que a pessoa olha. Guardado fora do efeito
 *  para que uma re-renderização no meio do piscar não perca o original. */
const INTERVALO_MS = 1200

// KINEO-ESTREIA-3110 — `aviso`: o texto da notificação do sistema (cada tela diz o que ficou pronto; o padrão segue o do filme).
export function useReadyBeacon(pronto: boolean, titulo = '🎬 Your film is ready', aviso = 'Your film is ready 🎬', opcoes: ReadyBeaconOpcoes = {}) {
  const originalRef = useRef<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // Uma notificação por render. Sem isto, um re-render do React durante o
  // estado `done` dispararia o aviso de novo a cada ciclo.
  const jaAvisouRef = useRef(false)
  const somRef = useRef(Boolean(opcoes.som))
  const surfaceRef = useRef(opcoes.surface ?? 'film')
  somRef.current = Boolean(opcoes.som)
  surfaceRef.current = opcoes.surface ?? 'film'
  const badgeFavicon = opcoes.badgeFavicon === true

  useEffect(() => { ouvirInteracao() }, [])

  useEffect(() => {
    if (!pronto) {
      jaAvisouRef.current = false
      return
    }
    if (jaAvisouRef.current) return
    if (typeof document === 'undefined') return
    // Aba visível = a pessoa já está vendo. Não há nada para avisar.
    if (!document.hidden) return
    jaAvisouRef.current = true
    const prontoEm = Date.now()
    const segundosDesdePronto = () => Math.max(0, Math.round((Date.now() - prontoEm) / 1000))
    let voltou = false

    originalRef.current = opcoes.steady ? null : document.title
    const removeBadge = badgeFavicon ? addReadyFavicon() : () => {}
    if (!opcoes.steady) document.title = titulo
    let alterna = true
    if (!opcoes.steady) timerRef.current = setInterval(() => {
      alterna = !alterna
      document.title = alterna ? titulo : (originalRef.current ?? 'Kineo')
    }, INTERVALO_MS)

    // KINEO-FILME-PRONTO-0912 — som curto, só na tela que pede e só se a pessoa já interagiu (regra dentro da função).
    if (somRef.current) tocarSomDePronto()

    // Notificação do sistema — SÓ com permissão já concedida. Ver o cabeçalho:
    // pedir permissão aqui seria trocar um aviso útil por um popup irritante.
    try {
      if (!opcoes.pushOnly && 'Notification' in window && Notification.permission === 'granted') {
        const n = new Notification(aviso, {
          body: 'Kineo finished. Click to watch and download.',
          // `tag` colapsa avisos: dois renders seguidos não empilham duas
          // notificações idênticas na bandeja.
          tag: 'video-ready', // AVISO-DE-PRONTO-2712 — a mesma do aviso que vem do servidor (public/sw.js)
        })
        // KINEO-FILME-PRONTO-0912 — o clique traz a pessoa de volta a ESTA aba, que já é a tela de revelação.
        n.onclick = () => {
          try { window.focus() } catch { /* o navegador decide */ }
          try { n.close() } catch { /* já fechou */ }
          void trackEvent('film_ready_notification_clicked', filmReadyEventMeta('notificationClicked', {
            surface: surfaceRef.current,
            seconds_after_ready: segundosDesdePronto(),
          }))
        }
      }
    } catch {
      // Notification pode lançar em contexto inseguro ou em iframe. O piscar
      // do título já cobre o caso — um aviso que falha nunca pode derrubar a
      // tela que entrega o produto.
    }

    const restaurar = () => {
      if (document.hidden) return
      removeBadge()
      // KINEO-FILME-PRONTO-0912 — a volta à aba depois do pronto (uma vez por render).
      if (!voltou) {
        voltou = true
        void trackEvent('film_ready_tab_returned', filmReadyEventMeta('tabReturned', {
          surface: surfaceRef.current,
          seconds_after_ready: segundosDesdePronto(),
        }))
      }
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      if (originalRef.current !== null) {
        document.title = originalRef.current
        originalRef.current = null
      }
    }
    document.addEventListener('visibilitychange', restaurar)

    return () => {
      removeBadge()
      document.removeEventListener('visibilitychange', restaurar)
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      // Restauração incondicional na desmontagem: sair da página com o título
      // preso em "🎬 Your film is ready" seria pior que não avisar nada.
      if (originalRef.current !== null) {
        document.title = originalRef.current
        originalRef.current = null
      }
    }
  }, [pronto, titulo, aviso, badgeFavicon, opcoes.steady])
}

export default useReadyBeacon
