'use client'

import { useContaCopy } from '@/components/conta/useContaCopy'
import '@/components/conta/conta.css'

export default function TituloDoConvite() {
  const c = useContaCopy()
  return <header className="account-heading"><h1>{c('Invite & Earn')}</h1></header>
}
