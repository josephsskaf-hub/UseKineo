'use client'

import type { HomeFilmReturn } from '@/lib/home/watchReturn1312'
import WaitingHome from './WaitingHome3112'

// Mesmo na home antiga, só a consulta autenticada decide se ainda há filme para anunciar.
export default function HomeFilmReturnLink({ actor }: { film: HomeFilmReturn; actor: string }) {
  return <WaitingHome actor={actor} />
}
