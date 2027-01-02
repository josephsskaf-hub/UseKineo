// KINEO-LIBRARY-2026-08-17 — hub de assets do usuario (fundador: "a pessoa
// ver os projetos que ela tem — videos, imagens, audios — num menu so").
// KINEO-DUELO-LIBRARY-0912 — nova Library ("Screening Room · Luz de set") atrás
// da chave LIBRARY_CINEMA_0912_MODE = 'internal' (só conta da casa exata vê;
// todos os demais seguem na LibraryClient + VideoCollection atual sem mudança).
import { createClient } from '@/lib/supabase/server'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import LibraryClient from './LibraryClient'
import RecreateShelf from '@/components/library/RecreateShelf'
import VideoCollection from '@/components/library/VideoCollection'
import MrrReactivationReturn from '@/components/growth/MrrReactivationReturn'
import LibraryCinema0912 from '@/components/library/LibraryCinema0912'
import { libraryCinema0912Ativo } from '@/lib/library/libraryCinema0912'
import { loadLibraryCinemaData } from '@/lib/library/libraryEpisode2Server'
import { mostraRoteiro } from '@/lib/library/roteiroPronto0201'
import { portaAberta2612 } from '@/lib/temporada2612/portasAbertas'

export const metadata = { title: 'Library — Kineo' }

export default async function LibraryPage({ searchParams }: { searchParams?: { v?: string | string[] } }) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user && libraryCinema0912Ativo(user.email)) {
      const cinema = await loadLibraryCinemaData(supabase, user.id, isConfirmedFounder(user), searchParams?.v)
      return (
        <>
          <MrrReactivationReturn />
          <LibraryCinema0912
            writtenEnabled={mostraRoteiro(user)}
            ownerId={user.id}
            films={cinema.films}
            episode2={cinema.episode2}
            fullVersionFor={cinema.fullVersionFor}
            loadError={cinema.loadError}
            temporada={portaAberta2612('library', user.email)}
          />
          <RecreateShelf naLibrary />
        </>
      )
    }
  } catch {
    /* falha aberta para a Library atual */
  }
  return <LibraryClient videoCollection={<><MrrReactivationReturn /><div id="mrr-library-films"><VideoCollection embedded /></div></>} />
}
