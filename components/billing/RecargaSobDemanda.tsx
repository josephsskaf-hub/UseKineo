'use client'

import dynamic from '@/components/CargaLocal'

// A decisão e o clique ficam no botão. Só a janela espera a abertura.
export default dynamic(() => import('@/components/CreditsTopupModal'), 'Recarga')
