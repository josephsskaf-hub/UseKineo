'use client'

// KINEO-FILME-PRONTO-0912 [dono 09/12: "a pessoa ir vendo os vídeos dela que estão renderizando"] — na espera, abaixo do
// filme do palco, os OUTROS filmes da pessoa que ainda renderizam. O andamento do próprio filme já existe (o palco da
// estreia: frase, barra e cenas; KINEO-UM-QUADRO-3011) e não é duplicado aqui. Só aparece quando há outro filme em voo.
// A lista vem da sonda só-leitura /api/renders/in-flight, consultada a cada 20 s só enquanto o filme do palco renderiza.

import { useEffect, useState } from 'react'
import s from '@/components/premiere/premiere.module.css'
import { minutosDesde, outrosFilmesEmVoo, type FilmeEmVoo } from '@/lib/growth/filmeProntoAviso0912'

const INTERVALO_MS = 20_000

type Lido = FilmeEmVoo & { stage?: 'scenes' | 'final_cut' }

export function useOutrosFilmesEmVoo(ativo: boolean, meuId: string | null | undefined): Lido[] {
  const [lista, setLista] = useState<Lido[]>([])
  useEffect(() => {
    if (!ativo) { setLista([]); return }
    let vivo = true
    let timer: ReturnType<typeof setTimeout> | null = null
    const ler = async () => {
      try {
        const res = await fetch('/api/renders/in-flight', { cache: 'no-store' })
        const data = res.ok ? await res.json() as { films?: unknown } : null
        const films = Array.isArray(data?.films) ? data!.films as Lido[] : []
        if (vivo) setLista(films.map((f) => ({ id: String(f.id), started_at: String(f.started_at), quality: null, stage: f.stage === 'final_cut' ? 'final_cut' : 'scenes' })))
      } catch {
        // sonda é enfeite: sem resposta, o painel some e a espera segue igual
      }
      if (vivo) timer = setTimeout(ler, INTERVALO_MS)
    }
    void ler()
    return () => { vivo = false; if (timer) clearTimeout(timer) }
  }, [ativo])
  return outrosFilmesEmVoo(lista, meuId) as Lido[]
}

export default function OutrosFilmesEmVoo({ filmes }: { filmes: Lido[] }) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])
  if (filmes.length === 0) return null
  return (
    <div className={s.outros} data-outros-em-voo={filmes.length}>
      <p className={s.outrosTitulo}>Also rendering · {filmes.length} more {filmes.length === 1 ? 'film' : 'films'}</p>
      <ul className={s.outrosLista}>
        {filmes.map((f) => {
          const min = minutosDesde(f.started_at, agora)
          return (
            <li key={f.id} className={s.outrosItem}>
              <span className={`${s.dot} ${s.dotWorking}`} aria-hidden="true" />
              <span>{f.stage === 'final_cut' ? 'Adding voice and captions' : 'Filming scenes'} · started {min < 1 ? 'just now' : `${min} min ago`}</span>
            </li>
          )
        })}
      </ul>
      <a className={s.outrosLink} href="/library">Each one lands in your Library when it&apos;s done →</a>
    </div>
  )
}
