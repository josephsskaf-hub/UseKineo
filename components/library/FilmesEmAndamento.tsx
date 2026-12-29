'use client'

// Os filmes que ainda estão sendo feitos, no alto da Library. Só lê /api/renders/in-flight, a mesma sonda da tela de espera:
// ela diz a etapa (cenas ou montagem) e a hora em que começou. Não existe porcentagem lá, então nenhuma aparece aqui.
import { useEffect, useRef, useState } from 'react'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'
import { minutosDesde } from '@/lib/growth/filmeProntoAviso0912'

export type FilmeEmAndamento = { id: string; started_at: string; stage: 'scenes' | 'final_cut' }
const DE_NOVO_MS = 20_000

/** O que a sonda respondeu, ou null quando ela falhou: falha não apaga o que já estava na tela. */
export function lerEmAndamento(resposta: unknown): FilmeEmAndamento[] | null {
  const r = resposta as { films?: unknown; degraded?: unknown } | null
  if (!r || r.degraded || !Array.isArray(r.films)) return null
  return r.films.flatMap((f: Partial<FilmeEmAndamento> | null) => f && typeof f.id === 'string' && typeof f.started_at === 'string'
    ? [{ id: f.id, started_at: f.started_at, stage: f.stage === 'final_cut' ? 'final_cut' as const : 'scenes' as const }] : [])
}

/** Uma leitura ao abrir e a cada volta à aba. Repete se a leitura falhar ou houver filme em andamento. `aoSair`: um deles saiu da lista. */
export function useFilmesEmAndamento(ativo: boolean, aoSair: () => void) {
  const [lido, concluir] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [filmes, setFilmes] = useState<FilmeEmAndamento[]>([])
  const saiu = useRef(aoSair)
  saiu.current = aoSair
  useEffect(() => {
    if (!ativo) { concluir(false); setFilmes([]); setFalhou(false); return }
    let vivo = true, lendo = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let antes: FilmeEmAndamento[] = []
    async function ler() {
      clearTimeout(timer)
      if (lendo || document.visibilityState === 'hidden') return
      lendo = true
      const lidos = await fetch('/api/renders/in-flight', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(lerEmAndamento).catch(() => null)
      lendo = false
      if (!vivo) return
      concluir(true)
      setFalhou(lidos === null)
      if (lidos) {
        const foiEmbora = antes.some(a => !lidos.some(l => l.id === a.id))
        antes = lidos
        setFilmes(lidos)
        if (foiEmbora) saiu.current()
      }
      if ((!lidos || antes.length) && !document.hidden) timer = setTimeout(ler, DE_NOVO_MS)
    }
    void ler()
    document.addEventListener('visibilitychange', ler)
    return () => { vivo = false; clearTimeout(timer); document.removeEventListener('visibilitychange', ler) }
  }, [ativo])
  return { filmes, falhou, lido }
}

export default function FilmesEmAndamento({ filmes }: { filmes: readonly FilmeEmAndamento[] }) {
  const t = useFluxoCopy()
  const [agora, setAgora] = useState(() => Date.now())
  const tem = filmes.length > 0
  useEffect(() => {
    if (!tem) return
    setAgora(Date.now())
    const relogio = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(relogio)
  }, [tem, filmes])
  if (!tem) return null
  return <section className="la-andando" aria-label={t('Film in progress')} data-em-andamento={filmes.length}>
    <h2>{t('Your film is being made')}</h2>
    <ul>
      {filmes.map(f => {
        const min = minutosDesde(f.started_at, agora)
        return <li key={f.id} data-etapa={f.stage}>
          <i aria-hidden="true"><b data-foi="" /><b data-foi={f.stage === 'final_cut' ? '' : undefined} /></i>
          <strong role="status">{t(f.stage === 'final_cut' ? 'Putting your final film together' : 'Filming')}</strong>
          <span>{t(min < 1 ? 'started just now' : `started ${min} min ago`)}</span>
        </li>
      })}
    </ul>
  </section>
}
