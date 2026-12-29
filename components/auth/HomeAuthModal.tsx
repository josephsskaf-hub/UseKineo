'use client'
import { useAccountCopy } from '@/components/auth/useGuestReturn'


// KINEO-LOGIN-MODAL-1410 — fundador 14/10 ("vai"): entrar e criar conta num MODAL por cima da home, como Higgsfield e
// Krea, em vez de trocar para as páginas /login e /signup.
//
// REGRA DE OURO: este arquivo NÃO autentica ninguém. Ele abre uma moldura e renderiza DENTRO dela as mesmas telas das
// páginas (app/(auth)/login/page.tsx e app/(auth)/signup/page.tsx), carregadas sob demanda. Mesmas chamadas do
// Supabase (signInWithPassword/signUp), mesmo botão do Google (GoogleSignInButton → /auth/callback?next=…), mesma
// checagem de e-mail descartável, mesmos eventos (signup_page/login_page, conversões do Google Ads e do TikTok,
// activation-completed que concede o trial por senha) e o mesmo ?redirect. Para isso funcionar sem tocar em uma linha
// da lógica, a URL da home recebe a MESMA query que a página receberia (lib/authModal.ts: `/?auth=signup&redirect=…`)
// ANTES de a tela montar — as telas leem window.location.search como sempre leram.
//
// Como abre:
//   · URL: `/?auth=login` ou `/?auth=signup` (+ `redirect=` e o resto da query) — links, e-mails, o middleware.
//   · Clique: na home, os links /login e /signup marcados com data-auth-modal (menu do topo e do celular) abrem o
//     modal; sem JavaScript, ou com Ctrl/Cmd-clique, o link continua indo para a página de sempre.
//   · Dentro do modal, "Sign up free" / "Sign in" trocam de aba no próprio modal, levando a query que a página levaria.
// Fecha: X ou Esc (o filme ocupa a tela inteira, não sobra fundo para clicar). Foco preso dentro do modal enquanto aberto
// (components/auth/janela.ts); volta para quem abriu ao fechar.

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { trackEvent } from '@/lib/analytics'
import { resolveAuthRedirect } from '@/lib/authRedirect'
import {
  AUTH_MODAL_LINK_ATTR,
  AUTH_MODAL_OPENED_EVENT,
  AUTH_MODAL_PARAM,
  authModalEntryParams,
  authModalSearch,
  authModeFromParam,
  authModeFromPath,
  searchWithoutAuthModal,
  type AuthModalMode,
} from '@/lib/authModal'
import { AuthSurfaceProvider } from '@/components/auth/AuthSurfaceContext'
import { ESTILO_JANELA, ESTILO_X, useJanela } from '@/components/auth/janela'

function ScreenLoading() {
  return (
    <div
      aria-busy="true"
      className="flex items-center justify-center"
      style={{ minHeight: '100vh', background: '#040506' }}
    >
      <div
        className="w-6 h-6 rounded-full"
        style={{ border: '2px solid rgba(255,255,255,.25)', borderTopColor: '#fff', animation: 'spin 0.7s linear infinite' }}
      />
    </div>
  )
}

// As telas das páginas, sob demanda: a home não carrega um byte de autenticação até alguém pedir para entrar.
const LoginScreen = dynamic(() => import('@/app/(auth)/login/page'), { ssr: false, loading: ScreenLoading })
const SignupScreen = dynamic(() => import('@/app/(auth)/signup/page'), { ssr: false, loading: ScreenLoading })

type Trigger = 'url' | 'click' | 'switch'

export default function HomeAuthModal({ signedIn = false }: { signedIn?: boolean }) {
  const { words } = useAccountCopy()
  const [mode, setMode] = useState<AuthModalMode | null>(null)
  // Remonta a tela a cada abertura/troca: ela lê a query no primeiro efeito, como a página faz no carregamento.
  const [instance, setInstance] = useState(0)
  const [mounted, setMounted] = useState(false)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  // A URL da home a restaurar quando o modal fechar (null = modal aberto pela própria URL: só tira os parâmetros).
  const restoreUrlRef = useRef<string | null>(null)
  const modeRef = useRef<AuthModalMode | null>(null)
  modeRef.current = mode

  const open = useCallback((next: AuthModalMode, linkSearch: string, trigger: Trigger, opener?: HTMLElement | null) => {
    const { pathname, search, hash } = window.location
    if (modeRef.current === null) {
      restoreUrlRef.current = trigger === 'url' ? null : `${pathname}${search}${hash}`
      openerRef.current = opener ?? (document.activeElement as HTMLElement | null)
    }
    // A query entra na barra ANTES de a tela montar: é dela que a tela tira o ?redirect, o utm e o resto.
    const url = `${pathname}${authModalSearch(next, linkSearch)}${hash}`
    if (trigger === 'click' && !modeRef.current) {
      window.history.pushState({ ...window.history.state, kineoAuthOverlay: true }, '', url)
    } else window.history.replaceState(window.history.state, '', url)
    // O menu do celular é um checkbox; fecha para não ficar aberto atrás do modal.
    const navToggle = document.getElementById('nav-toggle') as HTMLInputElement | null
    if (navToggle) navToggle.checked = false
    setMode(next)
    setInstance((n) => n + 1)
    void trackEvent(AUTH_MODAL_OPENED_EVENT, { mode: next, trigger })
  }, [])

  const close = useCallback(() => {
    if (modeRef.current === null) return
    const { pathname, search, hash } = window.location
    const back = restoreUrlRef.current ?? `${pathname}${searchWithoutAuthModal(search)}${hash}`
    if (window.history.state?.kineoAuthOverlay) window.history.back()
    else window.history.replaceState(window.history.state, '', back)
    restoreUrlRef.current = null
    setMode(null)
    const opener = openerRef.current
    openerRef.current = null
    if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus()
  }, [])

  // Abertura pela URL (/?auth=login|signup), inclusive quando o middleware manda a rota protegida para cá.
  useEffect(() => {
    setMounted(true)
    const params = authModalEntryParams(window.location.search)
    const fromUrl = authModeFromParam(params.get(AUTH_MODAL_PARAM))
    if (!fromUrl) return
    if (signedIn) {
      // Quem já está logado não vê formulário: com destino, segue para ele (mesma régua do middleware em /login);
      // sem destino, só some o parâmetro.
      const redirect = params.get('redirect')
      if (redirect) {
        window.location.replace(resolveAuthRedirect(redirect, '/'))
        return
      }
      const { pathname, search, hash } = window.location
      window.history.replaceState(window.history.state, '', `${pathname}${searchWithoutAuthModal(search)}${hash}`)
      return
    }
    open(fromUrl, window.location.search, 'url')
  }, [open, signedIn])

  // Cliques: links marcados na home abrem o modal; dentro do modal, os links /login e /signup trocam de aba.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const target = e.target as Element | null
      const anchor = target && typeof target.closest === 'function' ? (target.closest('a[href]') as HTMLAnchorElement | null) : null
      if (!anchor) return
      if (anchor.target && anchor.target !== '_self') return
      const insideModal = Boolean(dialogRef.current && dialogRef.current.contains(anchor))
      if (!insideModal && !anchor.hasAttribute(AUTH_MODAL_LINK_ATTR)) return
      if (signedIn && !insideModal) return
      let url: URL
      try {
        url = new URL(anchor.href, window.location.href)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return
      const next = authModeFromPath(url.pathname)
      if (!next) return
      // Sem stopPropagation: a telemetria do menu (nav_item_clicked) continua contando o clique.
      e.preventDefault()
      open(next, url.search, insideModal ? 'switch' : 'click', anchor)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [open, signedIn])

  useJanela(dialogRef, mode, close)

  // Popstate (voltar/avançar): o estado do modal segue a URL.
  useEffect(() => {
    function onPop() {
      const fromUrl = authModeFromParam(new URLSearchParams(window.location.search).get(AUTH_MODAL_PARAM))
      if (!fromUrl && modeRef.current) {
        restoreUrlRef.current = null
        setMode(null)
        openerRef.current?.focus?.()
        openerRef.current = null
      } else if (fromUrl && fromUrl !== modeRef.current && !signedIn) {
        open(fromUrl, window.location.search, 'url')
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [open, signedIn])

  if (!mounted || !mode) return null

  return createPortal(
    <div className="kineo-auth-modal" style={ESTILO_JANELA}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'signup' ? words('create') : words('signin')}
        tabIndex={-1}
        style={{ minHeight: '100%', outline: 'none' }}
      >
        <button type="button" onClick={close} aria-label={words('close')} style={ESTILO_X}>
          <span aria-hidden="true">✕</span>
        </button>
        <AuthSurfaceProvider value={{ inModal: true }}>
          {mode === 'login' ? <LoginScreen key={`login-${instance}`} /> : <SignupScreen key={`signup-${instance}`} />}
        </AuthSurfaceProvider>
      </div>
    </div>,
    document.body,
  )
}
