'use client'

import { useEffect, useState } from 'react'
import PublicSiteHeader from '@/components/PublicSiteHeader'
import { createClient } from '@/lib/supabase/client'

/** O menu do site. A página é estática, então quem entrou é reconhecido no navegador; o resto da tela é igual para todos. */
export default function Topo({ pagina }: { pagina: string }) {
  const [signedIn, setSignedIn] = useState<boolean | undefined>()
  useEffect(() => {
    let vale = true
    createClient().auth.getSession().then(({ data }) => { if (vale) setSignedIn(Boolean(data.session)) }).catch(() => {})
    return () => { vale = false }
  }, [])
  return <PublicSiteHeader signedIn={signedIn} currentPath={pagina} signupHref="/signup?utm_source=claude_connector" />
}
