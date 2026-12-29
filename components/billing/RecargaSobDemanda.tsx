'use client'

import dynamic from 'next/dynamic'

// A decisão e o clique ficam no botão. Só a janela espera a abertura.
export default dynamic(() => import('@/components/CreditsTopupModal'))
