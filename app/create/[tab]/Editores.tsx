'use client'

import dynamic from '@/components/CargaLocal'

// A moldura acompanha a navegação antes de o editor medir os campos.
import '@/app/recreate/recreate.css'
import '@/components/create/create.css'
import '@/components/create/caixa-nova.css'
import '@/components/create/estudio-cinema.css'
import '@/components/fluxoA/fluxoA.css'
import '@/components/fluxoA/planos.css'
// ESTILO-NA-CHEGADA-3012 — sem estas três, a página chegava com os cartões do tipo de filme em tamanho cheio, empurrando a caixa e o botão para fora da tela até o código carregar.
import '@/components/fluxoA/filmeEmAndamento.css'
import '@/components/fluxoA/studioVivo.css'
import '@/components/fluxoA/desenhoNumaTela.css'
// Clip usa a moldura acima. Repete as duas folhas de AbaComChegada antes das regras do painel.
import '@/app/recreate/studio-media.css'
import '@/components/create/studio-panel.css'
import '@/app/recreate/currentFlow.css'
import '@/components/create/clip-workspace.css'

// Uma rota atende todas as abas. O servidor renderiza a aba escolhida e só ela pede o editor.
export const StudioNaMoldura = dynamic(() => import('@/components/create/StudioNaMoldura'), 'StudioNaMoldura', typeof window === 'undefined' ? () => require('@/components/create/StudioNaMoldura').default : undefined)
export const KidsCartoonNaCaixa = dynamic(() => import('@/components/create/KidsCartoonNaCaixa'), 'KidsCartoonNaCaixa', typeof window === 'undefined' ? () => require('@/components/create/KidsCartoonNaCaixa').default : undefined)
export const KidsVendaPanel = dynamic(() => import('@/components/kidsCartoon/KidsVendaPanel'), 'KidsVendaPanel', typeof window === 'undefined' ? () => require('@/components/kidsCartoon/KidsVendaPanel').default : undefined)
export const PessoaFalandoPainel = dynamic(() => import('@/components/ads/PessoaFalandoPainel'), 'PessoaFalandoPainel', typeof window === 'undefined' ? () => require('@/components/ads/PessoaFalandoPainel').default : undefined)
export const ClipNaMoldura = dynamic(() => import('@/components/create/ClipNaMoldura'), 'ClipNaMoldura', typeof window === 'undefined' ? () => require('@/components/create/ClipNaMoldura').default : undefined)
export const CreateShell = dynamic(() => import('@/components/create/CreateShell'), 'CreateShell', typeof window === 'undefined' ? () => require('@/components/create/CreateShell').default : undefined)
