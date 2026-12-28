'use client'

// FILME-EM-ANDAMENTO-2812 — o que a tela de criar pergunta ao servidor além da sonda da pílula: qual geração é, desde quando, e as fotos dela.
// Quem desenha é components/fluxoA/FilmeEmAndamento.tsx, que não fala com o servidor. Só leitura, com a sessão da pessoa; sem resposta, a linha segue com o que já sabe.
import { useEffect, useRef, useState } from 'react'
import { lerEmAndamento, type FilmeEmAndamento } from '@/components/library/FilmesEmAndamento'
import { SEM_FOTOS_2712, fotosNitidas2712, juntaFotos2712, listaDeFotos2712, type FotoDaEspera, type FotosDoPedido } from '@/lib/growth/fotosDaEspera2712'

const le = (url: string, init?: RequestInit) => fetch(url, { cache: 'no-store', ...init }).then(r => r.ok ? r.json() : null).catch(() => null)

/** A sonda conta a montagem desde o começo dela. Quando o filme nasceu, e qual geração é, a lista da Library diz: uma leitura por filme. undefined = ainda não respondeu. */
export function useGeracao2812(andando: boolean, montando: boolean): FilmeEmAndamento | null | undefined {
  const [geracao, setGeracao] = useState<FilmeEmAndamento | null>()
  useEffect(() => {
    if (!andando) return
    let vivo = true
    setGeracao(undefined)
    void le('/api/renders/in-flight').then(r => {
      const lista = lerEmAndamento(r) ?? []
      if (vivo) setGeracao(lista.filter(g => (g.stage === 'final_cut') === montando).pop() ?? lista.pop() ?? null)
    })
    return () => { vivo = false }
  }, [andando]) // eslint-disable-line react-hooks/exhaustive-deps -- a etapa muda, o filme é o mesmo
  return geracao
}

/** As fotos do filme em andamento, só as que passaram nas duas conferências (a do filme e a de segurança), como na tela do gerador.
    `leitura` troca a cada resposta da sonda: é ela que marca a hora de perguntar, sem relógio próprio. */
export function useFotosDaHistoria2812(geracao: string | undefined, leitura: unknown): FotoDaEspera[] {
  const [fotos, setFotos] = useState<FotosDoPedido>(SEM_FOTOS_2712), [conferidas, setConferidas] = useState<Record<string, boolean>>({})
  const pedidas = useRef(new Set<string>())
  useEffect(() => {
    if (!geracao) return
    let vivo = true
    void le('/api/film-preview/first?g=' + encodeURIComponent(geracao)).then(j => { if (vivo && j) setFotos(a => juntaFotos2712(a, geracao, listaDeFotos2712(j.fotos), Array.isArray(j.fora) ? j.fora : [])) })
    return () => { vivo = false }
  }, [geracao, leitura])
  useEffect(() => {
    const novas = fotos.vistas.map(v => v.url).filter(u => !pedidas.current.has(u))
    if (!novas.length) return
    novas.forEach(u => pedidas.current.add(u))
    void le('/api/film-preview/covers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ urls: novas }) }).then((j: { capas?: { url: string; nitida: boolean }[] } | null) => {
      const capas = j?.capas
      if (Array.isArray(capas)) setConferidas(a => ({ ...a, ...Object.fromEntries(capas.map(c => [c.url, c.nitida === true])) }))
      else novas.forEach(u => pedidas.current.delete(u)) // sem resposta, a foto não aparece, e a próxima leitura pede de novo
    })
  }, [fotos, leitura])
  return fotosNitidas2712(fotos.vistas, conferidas)
}
