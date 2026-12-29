'use client'

import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import NaoExiste from '@/components/support/NaoExiste'

export default function NotFound() {
  return (
    <main className="kpl" data-nao-existe="">
      <PaginaClaraTopo conta />
      <NaoExiste />
    </main>
  )
}
