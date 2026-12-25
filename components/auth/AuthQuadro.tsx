'use client'
import { useAccountCopy, useGuestReturn } from '@/components/auth/useGuestReturn'
import './entry.css'

// O desenho único de entrar e criar conta: /login, /signup, a janela da home e a janela geral. O filme ocupa a tela e as
// opções ficam sobre ele. Aqui não há autenticação: o formulário chega pronto em `children`.
import type { ReactNode } from 'react'
import Link from 'next/link'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { accountWords } from '@/lib/auth/accountWords'
import AuthVitrine from '@/components/auth/AuthVitrine'
import { ESTILO_X } from '@/components/auth/janela'

export default function AuthQuadro({ inModal, destino, aoSair, children }: { inModal: boolean; destino?: string; aoSair?: () => void; children: ReactNode }) {
  const { words } = useAccountCopy()
  const back = useGuestReturn()
  // Enquanto o dicionário não chega, o formulário está em inglês, da esquerda para a direita, mesmo com a tela em hebraico.
  const lingua = useInterfaceLanguage('avisos')
  const emIngles = lingua !== 'en' && words('create') === accountWords('en')('create')
  return (
    <div className={inModal ? 'ap ap-janela' : 'ap'}>
      <AuthVitrine destino={destino} personagem={back?.cast?.id} />
      <Link href={back?.href ?? '/originals'} data-explore="true" prefetch={false} onClick={aoSair} className="ap-volta">
        {back?.cast?.portrait && <span className="ap-retrato" aria-hidden="true" style={{ backgroundImage: 'url(' + back.cast.portrait + ')' }} />}
        <span className="ap-seta" aria-hidden="true">←</span>
        <span>{back?.cast && <strong translate="no">{back.cast.name}</strong>}{back ? words('back') : words('browse')}</span>
      </Link>
      {/* KINEO-LOGIN-X-0411 — fundador 04/11: "precisa ter um jeito pra sair do login e voltar ao site, sem a seta do navegador". Na janela, o X é dela. */}
      {!inModal && (
        <Link
          href={back?.href ?? "/"}
          prefetch={false}
          aria-label={back ? words("back") : words("close")}
          title={back ? words("back") : words("close")}
          data-auth-fechar="true"
          style={ESTILO_X}
        >
          <span aria-hidden="true">✕</span>
        </Link>
      )}
      <div className="ap-lado"><div className="ap-form" {...(emIngles ? { lang: 'en', dir: 'ltr' } : {})}>{children}</div></div>
    </div>
  )
}
