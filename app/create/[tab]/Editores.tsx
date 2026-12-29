'use client'

import dynamic from '@/components/CargaLocal'

// A moldura acompanha a navegação antes de o editor medir os campos.
import '@/app/recreate/recreate.css'
import '@/components/create/create.css'
import '@/components/create/caixa-nova.css'
import '@/components/create/estudio-cinema.css'
import '@/components/fluxoA/fluxoA.css'
import '@/components/fluxoA/planos.css'

// Uma rota atende todas as abas. O servidor renderiza a aba escolhida e só ela pede o editor.
export const StudioNaMoldura = dynamic(() => import('@/components/create/StudioNaMoldura'), 'StudioNaMoldura')
export const KidsCartoonNaCaixa = dynamic(() => import('@/components/create/KidsCartoonNaCaixa'), 'KidsCartoonNaCaixa')
export const KidsVendaPanel = dynamic(() => import('@/components/kidsCartoon/KidsVendaPanel'), 'KidsVendaPanel')
export const PessoaFalandoPainel = dynamic(() => import('@/components/ads/PessoaFalandoPainel'), 'PessoaFalandoPainel')
export const ClipNaMoldura = dynamic(() => import('@/components/create/ClipNaMoldura'), 'ClipNaMoldura')
export const CreateShell = dynamic(() => import('@/components/create/CreateShell'), 'CreateShell')
