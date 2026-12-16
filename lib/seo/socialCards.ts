import type { Metadata } from 'next'
import { BRAND_URL } from '@/lib/brandIdentity'

type Card = { title: string, description: string, alt: string, path: '/' | '/perrengue' | '/originals', locale: 'en_US' | 'pt_BR', art: string }

// Short, fixed copy for social previews. Never include input, cookies, tracking
// parameters or partner identifiers in the shared card or its canonical URL.
function socialCard({ title, description, alt, path, locale, art }: Card): Pick<Metadata, 'openGraph' | 'twitter'> {
  const image = { url: BRAND_URL + '/social/' + art + '.jpg', alt, width: 1200, height: 630, type: 'image/jpeg' }
  return {
    openGraph: { type: 'website', siteName: 'Kineo (usekineo.com)', locale, title, description, url: BRAND_URL + path, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

const filmsArt = {
  art: 'kineo-films-v1',
  alt: 'Kineo films and cartoons with a fox, a little dragon and a sailing ship.',
}

export const homeSocial = socialCard({
  path: '/', locale: 'en_US', ...filmsArt,
  title: 'Kineo — Make AI films and cartoons',
  description: 'Start with a story. Turn it into a film, then choose what happens in the next episode.',
})

export const originalsSocial = socialCard({
  path: '/originals', locale: 'en_US', ...filmsArt,
  title: 'Kineo Originals · What happens next?',
  description: 'Watch a short film or cartoon, choose what happens next and edit your own version.',
})

export const perrengueSocial = socialCard({
  path: '/perrengue', locale: 'pt_BR', art: 'kineo-perrengue-v1',
  title: 'Seu perrengue daria um filme? | Kineo',
  description: 'O que deu errado pode virar a melhor cena. Crie um filme ou desenho com IA a partir da sua história.',
  alt: 'Uma capivara dançando no parque, um dragãozinho e uma chuva de confetes. Kineo.',
})
