'use client'

// KINEO-FILME-PRONTO-0912 — prévia de desenvolvimento (ver page.tsx). Usa os componentes de verdade com dados de exemplo.
import { useEffect, useState } from 'react'
import { PremiereStage, type PremiereItem } from '@/components/premiere/Premiere'
import OutrosFilmesEmVoo from '@/components/video/OutrosFilmesEmVoo'
import FilmReadyReveal from '@/app/(dashboard)/studio/film-ready/FilmReadyReveal'
import { tituloDaEspera } from '@/lib/growth/filmeProntoAviso0912'

const POSTERS = [
  '/posters/04189a48-45f7-45f4-b98c-27832702e837.jpg',
  '/posters/26d25419-6719-47ab-b24b-df214e007fbd.jpg',
  '/posters/33249fbf-57b6-47cf-8486-88bfb2a02db1.jpg',
  '/posters/36a04f7b-65f7-42d9-a2ab-198b5a7f115e.jpg',
  '/posters/41924eb2-d81d-4f2c-a5bb-5477c042af04.jpg',
]

export default function PreviaFilmePronto({ tela }: { tela: 'espera' | 'revelacao' }) {
  const [inicio] = useState(() => Date.now())
  useEffect(() => { if (tela === 'espera') document.title = tituloDaEspera(40) }, [tela])

  if (tela === 'revelacao') {
    return (
      <FilmReadyReveal actor="preview"
        film={{ id: '00000000-0000-4000-8000-000000000000', url: '/videos/example-cities.mp4', poster: '/videos/example-cities.jpg', title: 'The city that never sleeps', seconds: 15 }}
        requestedId={null}
        oferta="full_version"
        from={null}
      />
    )
  }

  const items: PremiereItem[] = Array.from({ length: 10 }, (_, i) => ({
    key: `s${i}`,
    label: `Scene ${i + 1}`,
    status: i < 4 ? 'ready' : i === 4 ? 'working' : 'waiting',
    url: null,
    posterUrl: POSTERS[i % POSTERS.length],
    posterLimpo: i < 4,
  }))
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <section className="gv-card render-workspace-primary rounded-2xl mb-6" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
        <PremiereStage
          surface="film"
          layout="palco"
          desfocarPrevia
          status="Filming scene 5 of 10"
          title="The city that never sleeps"
          items={items}
          now={null}
          progress={40}
          footnote="Usually ready in 5–10 minutes. Stay on this page and your film plays right here the moment it's done — if you need to leave, we'll email you the link."
        >
          <OutrosFilmesEmVoo filmes={[{ id: 'gen-exemplo-0912', started_at: new Date(inicio - 3 * 60000).toISOString(), quality: null, stage: 'final_cut' }]} />
        </PremiereStage>
      </section>
    </main>
  )
}
