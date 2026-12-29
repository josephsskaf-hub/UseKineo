'use client'

import dynamic from 'next/dynamic'

// A compra permanece síncrona. Estes componentes só existem em entradas específicas.
export const CreateMolduraTopo = dynamic(() => import('@/components/create/CreateMolduraTopo'))
export const ExitIntentOffer = dynamic(() => import('@/components/ExitIntentOffer'))
export const WelcomeOfferModal = dynamic(() => import('@/components/WelcomeOfferModal'))
export const AutopilotBreakEvenCalculator = dynamic(() => import('@/app/pricing/AutopilotBreakEvenCalculator'))
export const PricingAdsBlock = dynamic(() => import('@/components/pricing/PricingAdsBlock'))
export const PricingCreditsBlock = dynamic(() => import('@/components/pricing/PricingCreditsBlock'))
export const Offer290RescueCard = dynamic(() => import('@/components/Offer290RescueCard'))
export const RegionalFirstPack = dynamic(() => import('@/components/RegionalFirstPack'))
export const PreviewPricingStrip = dynamic(() => import('@/components/PreviewPricingStrip'))
export const CartoonPricingReturn = dynamic(() => import('@/components/kidsCartoon/CartoonPricingReturn'))
export const OfertaBuscada = dynamic(() => import('@/components/temporada/Oferta').then(m => m.OfertaBuscada))
export const PlanValueCard = dynamic(() => import('./PlanValueStage').then(m => m.PlanValueCard))
export const StudioFilmCounts = dynamic(() => import('./PlanValueStage').then(m => m.StudioFilmCounts))
export const PricingJourneyProof = dynamic(() => import('@/components/growth/PricingJourneyProof'))
export const OneTimeItemOffer = dynamic(() => import('@/components/OneTimeItemOffer'))
export const Bf2026PricingBadge = dynamic(() => import('@/components/BlackFridayBanner').then(m => m.Bf2026PricingBadge))
export const AnnualEarlyOfferBadge = dynamic(() => import('@/components/ads/KitBfBuyCard').then(m => m.AnnualEarlyOfferBadge))
export const FilmsLikeThisNote = dynamic(() => import('@/components/checkout/ValorNoCheckout').then(m => m.FilmsLikeThisNote))
export const PlanFilmExample = dynamic(() => import('@/components/pricing/PlanFilmExample'))
export const ConversionPlanCapacity = dynamic(() => import('@/components/offers/ConversionUpgrade').then(m => m.ConversionPlanCapacity))
export const FolhasDaPrevia = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhasDaPrevia))
export const FolhaDaEdicao = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDaEdicao))
export const FolhaDosCartoes = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDosCartoes))
export const FolhaDosMotores = dynamic(() => import('./FolhasDaPrevia').then(m => m.FolhaDosMotores))
