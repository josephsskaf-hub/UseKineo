'use client'

import dynamic from '@/components/CargaLocal'

// A compra permanece síncrona. Estes componentes só existem em entradas específicas.
export const CreateMolduraTopo = dynamic(() => import('@/components/create/CreateMolduraTopo'), 'CreateMolduraTopo')
export const ExitIntentOffer = dynamic(() => import('@/components/ExitIntentOffer'), 'ExitIntentOffer')
export const WelcomeOfferModal = dynamic(() => import('@/components/WelcomeOfferModal'), 'WelcomeOfferModal')
export const AutopilotBreakEvenCalculator = dynamic(() => import('@/app/pricing/AutopilotBreakEvenCalculator'), 'AutopilotBreakEvenCalculator')
export const PricingAdsBlock = dynamic(() => import('@/components/pricing/PricingAdsBlock'), 'PricingAdsBlock')
export const PricingCreditsBlock = dynamic(() => import('@/components/pricing/PricingCreditsBlock'), 'PricingCreditsBlock')
export const Offer290RescueCard = dynamic(() => import('@/components/Offer290RescueCard'), 'Offer290RescueCard')
export const RegionalFirstPack = dynamic(() => import('@/components/RegionalFirstPack'), 'RegionalFirstPack')
export const PreviewPricingStrip = dynamic(() => import('@/components/PreviewPricingStrip'), 'PreviewPricingStrip')
export const CartoonPricingReturn = dynamic(() => import('@/components/kidsCartoon/CartoonPricingReturn'), 'CartoonPricingReturn')
export const OfertaBuscada = dynamic(() => import('@/components/temporada/Oferta').then(m => m.OfertaBuscada), 'OfertaBuscada')
export const PlanValueCard = dynamic(() => import('./PlanValueStage').then(m => m.PlanValueCard), 'PlanValueCard')
export const StudioFilmCounts = dynamic(() => import('./PlanValueStage').then(m => m.StudioFilmCounts), 'StudioFilmCounts')
export const PricingJourneyProof = dynamic(() => import('@/components/growth/PricingJourneyProof'), 'PricingJourneyProof')
export const OneTimeItemOffer = dynamic(() => import('@/components/OneTimeItemOffer'), 'OneTimeItemOffer')
export const Bf2026PricingBadge = dynamic(() => import('@/components/BlackFridayBanner').then(m => m.Bf2026PricingBadge), 'Bf2026PricingBadge')
export const AnnualEarlyOfferBadge = dynamic(() => import('@/components/ads/KitBfBuyCard').then(m => m.AnnualEarlyOfferBadge), 'AnnualEarlyOfferBadge')
export const FilmsLikeThisNote = dynamic(() => import('@/components/checkout/ValorNoCheckout').then(m => m.FilmsLikeThisNote), 'FilmsLikeThisNote')
export const PlanFilmExample = dynamic(() => import('@/components/pricing/PlanFilmExample'), 'PlanFilmExample')
export const ConversionPlanCapacity = dynamic(() => import('@/components/offers/ConversionUpgrade').then(m => m.ConversionPlanCapacity), 'ConversionPlanCapacity')
export const FolhasDaPrevia = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhasDaPrevia), 'FolhasDaPrevia')
export const FolhaDaEdicao = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDaEdicao), 'FolhaDaEdicao')
export const FolhaDosCartoes = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDosCartoes), 'FolhaDosCartoes')
export const FolhaDosMotores = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDosMotores), 'FolhaDosMotores')
