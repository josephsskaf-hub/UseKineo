'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAccountMenuScope } from '@/components/AccountMenuScope'
import CaixaDePresente0511 from '@/components/CaixaDePresente0511'
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
import { WORKSPACE_NAV, MORE_TOOLS_NAV, navItemIdFor } from '@/lib/ui/workspaceNavigation'

const links = [
  ...WORKSPACE_NAV.filter(item => item.href === '/pricing' || item.href === '/made-with-kineo'),
  ...MORE_TOOLS_NAV.filter(item => item.href === '/spaces'),
]

export default function AtalhosDaMoldura({ path, signedIn }: { path: string; signedIn: boolean }) {
  const t = useUiCopy()
  const unified = useAccountMenuScope()
  const [destination, setDestination] = useState(path)
  useEffect(() => {
    if (!signedIn) setDestination(path + window.location.search + window.location.hash)
  }, [signedIn, path])
  return <>
    {!signedIn && <Link className="ct-nav-link" href={'/login?redirect=' + encodeURIComponent(destination)}>{t('Sign in')}</Link>}
    <details className="ct-shortcuts" key={path} onKeyDown={e => {
      if (e.key !== 'Escape') return
      e.currentTarget.open = false
      e.currentTarget.querySelector('summary')?.focus()
    }} onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
    }}>
      <summary aria-label={t('More')} title={t('More')}><span aria-hidden="true">•••</span></summary>
      <nav aria-label={t('More')} onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open') }}>
        {links.map(item => <Link key={item.href} href={item.href} data-nav-item={navItemIdFor(item.href)}
          aria-current={path === item.href ? 'page' : undefined}><UiLabel>{item.label}</UiLabel></Link>)}
        {!signedIn && <Link href="/library">{t('Library')}</Link>}
        {signedIn && !unified && <Link href="/account">{t('Account')}</Link>}
      </nav>
    </details>
    {!signedIn && <SiteSettingsMenu signedIn={false} />}
    {signedIn && !unified && <CaixaDePresente0511 />}
  </>
}
