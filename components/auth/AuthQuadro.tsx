'use client'
import { useAccountCopy, useGuestReturn } from '@/components/auth/useGuestReturn'
import './entry.css'


// KINEO-LOGIN-QUADRO-0411 — fundador 04/11: "eu quero que o meu login volte a ser assim, esse quadro no meio".
// O mesmo quadro em /login, /signup e no modal da home: vitrine à esquerda, formulário à direita. No celular, só o formulário.
import type { ReactNode } from 'react'
import Link from 'next/link'
import AuthVitrine from '@/components/auth/AuthVitrine'
import AuthFundo from '@/components/auth/AuthFundo'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { AUTH_EDITION_CSS } from '@/components/siteNovo/authAccountStyle'

export default function AuthQuadro({ inModal, children }: { inModal: boolean; children: ReactNode }) {
  const { words } = useAccountCopy()
  const back = useGuestReturn()
  const siteNovoActive = useSiteNovoActive()
  const quadro = (
    <div
      className={(siteNovoActive ? 'w-full grid grid-cols-1 md:grid-cols-2 edition-palette edition-auth' : 'w-full grid grid-cols-1 md:grid-cols-2') + ' k-entry'}
      style={inModal
        ? { background: 'var(--card)' }
        : { position: 'relative', zIndex: 1, maxWidth: 1024, background: 'var(--card)', border: '1px solid var(--border2)', borderRadius: 24, overflow: 'hidden', boxShadow: '0 30px 90px rgba(0, 0, 0, 0.45)' }}
    >
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + AUTH_EDITION_CSS }} />}
      {/* KINEO-LOGIN-X-0411 — fundador 04/11: "precisa ter um jeito pra sair do login e voltar ao site, sem a seta do navegador". No modal, o X já existe. */}
      {!inModal && (
        <Link
          href={back?.href ?? "/"}
          prefetch={false}
          aria-label={back ? words("back") : words("close")}
          title={back ? words("back") : words("close")}
          data-auth-fechar="true"
          style={{ position: 'absolute', top: 14, right: 14, zIndex: 20, width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--muted2)', fontSize: 15, lineHeight: 1, textDecoration: 'none' }}
        >
          <span aria-hidden="true">✕</span>
        </Link>
      )}
      <div className="hidden md:block" style={{ padding: 10, minWidth: 0 }}>
        {back?.cast?.portrait ? (
          <a className="auth-cast" href={back.href} style={{ backgroundImage: "url(" + back.cast.portrait + ")" }}>
            <div className="auth-movie">
              <small>{words("idea")}</small>
              <strong translate="no">{back.cast.name}</strong>
              <span>{words("back")} →</span>
            </div>
          </a>
        ) : <AuthVitrine />}
      </div>
      <div className="auth-form flex flex-col justify-center relative z-10 animate-fade-in-up" style={{ minWidth: 0 }}>
        {children}
      </div>
    </div>
  )
  if (inModal) return quadro
  return (
    <div className={siteNovoActive ? 'min-h-screen flex items-center justify-center p-4 md:p-8 edition-palette edition-auth-backdrop' : 'min-h-screen flex items-center justify-center p-4 md:p-8'} style={{ background: '#05060c' }}>
      <AuthFundo />
      {quadro}
    </div>
  )
}
