'use client'

// KINEO-CRIAR-LEVE-2512 — /create/film, /create/cartoon e /create/ads são a MESMA página, e o Next põe num pacote só o que qualquer aba usa. O editor de
// anúncios, com os textos dele em 16 línguas (592 KB abertos), ia para quem abria a aba de filme ou de desenho. Aqui ele vira um pedaço à parte, pedido só
// quando a tela é a de anúncios. O servidor continua desenhando a tela inteira: quem abre os anúncios vê o mesmo, e o pedaço chega para ela responder.
import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'
import type AdsV2Client from './AdsV2Client'

const AdsV2SobDemanda = dynamic<ComponentProps<typeof AdsV2Client>>(() => import('./AdsV2Client'))
export default AdsV2SobDemanda
