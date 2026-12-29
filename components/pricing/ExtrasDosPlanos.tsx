'use client'

import dynamic from '@/components/CargaLocal'

// A compra permanece síncrona. Estes componentes só existem em entradas específicas.
export const CreateMolduraTopo = dynamic(() => import('@/components/create/CreateMolduraTopo'), 'CreateMolduraTopo', typeof window === 'undefined' ? () => require('@/components/create/CreateMolduraTopo').default : undefined)
export const ExitIntentOffer = dynamic(() => import('@/components/ExitIntentOffer'), 'ExitIntentOffer', typeof window === 'undefined' ? () => require('@/components/ExitIntentOffer').default : undefined)
export const WelcomeOfferModal = dynamic(() => import('@/components/WelcomeOfferModal'), 'WelcomeOfferModal', typeof window === 'undefined' ? () => require('@/components/WelcomeOfferModal').default : undefined)
export const AutopilotBreakEvenCalculator = dynamic(() => import('@/app/pricing/AutopilotBreakEvenCalculator'), 'AutopilotBreakEvenCalculator', typeof window === 'undefined' ? () => require('@/app/pricing/AutopilotBreakEvenCalculator').default : undefined)
export const PricingAdsBlock = dynamic(() => import('@/components/pricing/PricingAdsBlock'), 'PricingAdsBlock', typeof window === 'undefined' ? () => require('@/components/pricing/PricingAdsBlock').default : undefined)
export const PricingCreditsBlock = dynamic(() => import('@/components/pricing/PricingCreditsBlock'), 'PricingCreditsBlock', typeof window === 'undefined' ? () => require('@/components/pricing/PricingCreditsBlock').default : undefined)
export const Offer290RescueCard = dynamic(() => import('@/components/Offer290RescueCard'), 'Offer290RescueCard', typeof window === 'undefined' ? () => require('@/components/Offer290RescueCard').default : undefined)
export const RegionalFirstPack = dynamic(() => import('@/components/RegionalFirstPack'), 'RegionalFirstPack', typeof window === 'undefined' ? () => require('@/components/RegionalFirstPack').default : undefined)
export const PreviewPricingStrip = dynamic(() => import('@/components/PreviewPricingStrip'), 'PreviewPricingStrip', typeof window === 'undefined' ? () => require('@/components/PreviewPricingStrip').default : undefined)
export const CartoonPricingReturn = dynamic(() => import('@/components/kidsCartoon/CartoonPricingReturn'), 'CartoonPricingReturn', typeof window === 'undefined' ? () => require('@/components/kidsCartoon/CartoonPricingReturn').default : undefined)
export const OfertaBuscada = dynamic(() => import('@/components/temporada/Oferta').then(m => m.OfertaBuscada), 'OfertaBuscada', typeof window === 'undefined' ? () => require('@/components/temporada/Oferta').OfertaBuscada : undefined)
export const PlanValueCard = dynamic(() => import('./PlanValueStage').then(m => m.PlanValueCard), 'PlanValueCard', typeof window === 'undefined' ? () => require('./PlanValueStage').PlanValueCard : undefined)
export const StudioFilmCounts = dynamic(() => import('./PlanValueStage').then(m => m.StudioFilmCounts), 'StudioFilmCounts', typeof window === 'undefined' ? () => require('./PlanValueStage').StudioFilmCounts : undefined)
export const PricingJourneyProof = dynamic(() => import('@/components/growth/PricingJourneyProof'), 'PricingJourneyProof', typeof window === 'undefined' ? () => require('@/components/growth/PricingJourneyProof').default : undefined)
export const OneTimeItemOffer = dynamic(() => import('@/components/OneTimeItemOffer'), 'OneTimeItemOffer', typeof window === 'undefined' ? () => require('@/components/OneTimeItemOffer').default : undefined)
export const Bf2026PricingBadge = dynamic(() => import('@/components/BlackFridayBanner').then(m => m.Bf2026PricingBadge), 'Bf2026PricingBadge', typeof window === 'undefined' ? () => require('@/components/BlackFridayBanner').Bf2026PricingBadge : undefined)
export const AnnualEarlyOfferBadge = dynamic(() => import('@/components/ads/KitBfBuyCard').then(m => m.AnnualEarlyOfferBadge), 'AnnualEarlyOfferBadge', typeof window === 'undefined' ? () => require('@/components/ads/KitBfBuyCard').AnnualEarlyOfferBadge : undefined)
export const FilmsLikeThisNote = dynamic(() => import('@/components/checkout/ValorNoCheckout').then(m => m.FilmsLikeThisNote), 'FilmsLikeThisNote', typeof window === 'undefined' ? () => require('@/components/checkout/ValorNoCheckout').FilmsLikeThisNote : undefined)
export const PlanFilmExample = dynamic(() => import('@/components/pricing/PlanFilmExample'), 'PlanFilmExample', typeof window === 'undefined' ? () => require('@/components/pricing/PlanFilmExample').default : undefined)
export const ConversionPlanCapacity = dynamic(() => import('@/components/offers/ConversionUpgrade').then(m => m.ConversionPlanCapacity), 'ConversionPlanCapacity', typeof window === 'undefined' ? () => require('@/components/offers/ConversionUpgrade').ConversionPlanCapacity : undefined)
export const FolhasDaPrevia = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhasDaPrevia), 'FolhasDaPrevia', typeof window === 'undefined' ? () => require('./FolhasDaPrevia').FolhasDaPrevia : undefined)
export const FolhaDaEdicao = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDaEdicao), 'FolhaDaEdicao', typeof window === 'undefined' ? () => require('./FolhasDaPrevia').FolhaDaEdicao : undefined)
export const FolhaDosCartoes = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDosCartoes), 'FolhaDosCartoes', typeof window === 'undefined' ? () => require('./FolhasDaPrevia').FolhaDosCartoes : undefined)
export const FolhaDosMotores = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDosMotores), 'FolhaDosMotores', typeof window === 'undefined' ? () => require('./FolhasDaPrevia').FolhaDosMotores : undefined)
