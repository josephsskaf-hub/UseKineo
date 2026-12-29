'use client'

import dynamic from 'next/dynamic'
import NaoExiste from '@/components/support/NaoExiste'

// O Next inclui esta fronteira em todas as rotas. A barra e a vitrine só pertencem ao 404.
const PaginaClaraTopo = dynamic(() => import('@/components/seo/PaginaClara').then(m => m.PaginaClaraTopo))

export default function NotFound() {
  return (
    <main className="kpl" data-nao-existe="">
      <PaginaClaraTopo conta />
      <NaoExiste />
    </main>
  )
}
