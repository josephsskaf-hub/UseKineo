'use client'

// FILME-EM-ANDAMENTO-2812 — o que a tela de criar pergunta ao servidor além da sonda da pílula: qual geração é, desde quando, e as fotos dela.
// Quem desenha é components/fluxoA/FilmeEmAndamento.tsx, que não fala com o servidor. Só leitura, com a sessão da pessoa; sem resposta, a linha segue com o que já sabe.
import { useEffect, useRef, useState } from 'react'
import { lerEmAndamento, type FilmeEmAndamento } from '@/components/library/FilmesEmAndamento'
import { confirmed3112, restorePhotos3112, vigiaDasFotos2712, type Historia2912, SEM_FOTOS_2712, fotosNitidas2712, juntaFotos2712, listaDeFotos2712, type FotoDaEspera, type FotosDoPedido } from '@/lib/growth/fotosDaEspera2712'

const le = (url: string, init?: RequestInit) => fetch(url, { cache: 'no-store', ...init }).then(r => r.ok ? r.json() : null).catch(() => null)

/** Duas respostas seguidas "rendering" podem ser de filmes diferentes. Só a troca de pedido ou montagem
 * invalida a resposta. Voltar à aba revalida mantendo o mesmo painel. */
export function useGeracao2812(andando: boolean, montando: boolean, inicio?: number, render?: string | null): FilmeEmAndamento | null | undefined {
  const [volta, setVolta] = useState(0)
  const [resposta, setResposta] = useState<{ chave: string; filme: FilmeEmAndamento | null }>()
  const chave = JSON.stringify([andando, montando, inicio, render])
  useEffect(() => {
    if (!andando) return
    const revalidar = () => {
      // Only an identified cut can keep its pictures through revalidation.
      if (!render) setResposta(undefined)
      if (document.visibilityState !== 'hidden') setVolta(n => n + 1)
    }
    const voltou = (e: PageTransitionEvent) => { if (e.persisted) revalidar() }
    document.addEventListener('visibilitychange', revalidar)
    window.addEventListener('pageshow', voltou)
    return () => {
      document.removeEventListener('visibilitychange', revalidar)
      window.removeEventListener('pageshow', voltou)
    }
  }, [andando, render])
  useEffect(() => {
    if (!andando) { setResposta(undefined); return }
    if (document.visibilityState === 'hidden') return
    let vivo = true
    void le('/api/renders/in-flight').then(r => {
      if (!vivo || document.visibilityState === 'hidden') return
      const lista = lerEmAndamento(r)
      // Sem lista: fica o que já se sabia deste filme; na primeira vez, vale a hora da sonda.
      if (!lista) setResposta(antes => antes?.chave === chave ? antes : { chave, filme: null })
      else setResposta({ chave, filme: lista.filter(g => (g.stage === 'final_cut') === montando).pop() ?? lista.pop() ?? null })
    })
    return () => { vivo = false }
  }, [andando, montando, chave, volta])
  return resposta?.chave === chave ? resposta.filme : undefined
}

/** As fotos do filme em andamento, só as que passaram nas duas conferências (a do filme e a de segurança), como na tela do gerador.
    `leitura` troca a cada resposta da sonda: é ela que marca a hora de perguntar, sem relógio próprio. */
export function useFotosDaHistoria2812(geracao: string | undefined, leitura: unknown, historia?: (h: Historia2912) => void, line = false): FotoDaEspera[] {
  const [fotos, setFotos] = useState<FotosDoPedido>(SEM_FOTOS_2712), [conferidas, setConferidas] = useState<Record<string, boolean>>({})
  const pedidas = useRef(new Set<string>())
  const recebida = useRef<string>()
  useEffect(() => {
    const saved = line && geracao ? restorePhotos3112(geracao) : undefined
    pedidas.current = new Set(saved?.photos.map(p => p.url))
    setFotos(saved && geracao ? { pedido: geracao, vistas: saved.photos } : SEM_FOTOS_2712)
    setConferidas(saved?.checked ?? {})
  }, [geracao, line])
  useEffect(() => {
    if (line && geracao && fotos.pedido === geracao) confirmed3112(geracao, fotos.vistas, conferidas)
  }, [geracao, line, fotos, conferidas])
  useEffect(() => {
    if (!geracao) return
    if (line) return vigiaDasFotos2712({
      geracao: () => geracao, line: true, cartoon: true, historia,
      recebe: (lista, pedido, fora) => setFotos(a => juntaFotos2712(a, pedido, lista, fora)),
    })
    let vivo = true
    const ouvir = historia && recebida.current !== geracao
    void le('/api/film-preview/first?g=' + encodeURIComponent(geracao), ouvir ? { headers: { 'X-Story-Preview': '1' } } : undefined).then(j => {
      if (!vivo || !j) return
      setFotos(a => juntaFotos2712(a, geracao, listaDeFotos2712(j.fotos), Array.isArray(j.fora) ? j.fora : []))
      if (ouvir && j.historia?.geracao === geracao) {
        recebida.current = geracao
        historia(j.historia)
      }
    })
    return () => { vivo = false }
  }, [geracao, leitura, historia, line])
  useEffect(() => {
    if (!geracao || fotos.pedido !== geracao) return
    const lote = pedidas.current
    const novas = fotos.vistas.map(v => v.url).filter(u => !pedidas.current.has(u))
    if (!novas.length) return
    novas.forEach(u => pedidas.current.add(u))
    void le('/api/film-preview/covers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ urls: novas }) }).then((j: { capas?: { url: string; nitida: boolean }[] } | null) => {
      if (pedidas.current !== lote) return
      const capas = j?.capas
      if (Array.isArray(capas)) setConferidas(a => ({ ...a, ...Object.fromEntries(capas.filter(c => novas.includes(c.url)).map(c => [c.url, c.nitida === true])) }))
      else novas.forEach(u => pedidas.current.delete(u)) // sem resposta, a foto não aparece, e a próxima leitura pede de novo
    })
  }, [geracao, fotos, leitura])
  if (!geracao || fotos.pedido !== geracao) return []
  return fotosNitidas2712(fotos.vistas, conferidas)
}
