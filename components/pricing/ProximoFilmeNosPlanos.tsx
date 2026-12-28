'use client'

// SEGUNDO-FILME-2512 — a ideia do próximo filme no topo da página de planos, para quem veio do estúdio sem crédito. Só mostra o que já está guardado nesta aba.
import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import type { TamanhoDoFilme } from '@/lib/contaDeFilmes'
import { CARD_ENTRY_DRAFT_KEY } from '@/lib/growth/cardEntryResumeDraft'
import { lerProximoFilme2512, proximoFilmeCopy, type ProximoFilme } from '@/lib/growth/segundoFilme2512'
import { estadoDoFilmeGratis, perguntarDoFilme } from '@/lib/growth/segundaIdeia2812'
import { MARCA_DO_PROXIMO_FILME, marcaDoProximoFilme2512 } from '@/lib/growth/voltaDosPlanos2512'

export default function ProximoFilmeNosPlanos({ aoLer }: { aoLer: (tamanho: TamanhoDoFilme) => void }) {
  const dono = useAccountActor()
  const t = proximoFilmeCopy(useInterfaceLanguage('avisos'))
  const [filme, setFilme] = useState<ProximoFilme | null>(null)
  const avisa = useRef(aoLer)
  const [andamento, setAndamento] = useState<'making' | 'ready' | 'nada' | null>(null) // null = o servidor ainda não disse
  useEffect(() => {
    let lido: ProximoFilme | null = null
    try { lido = lerProximoFilme2512(window.location.search, sessionStorage.getItem(CARD_ENTRY_DRAFT_KEY), Date.now(), dono ?? null); if (lido && dono) sessionStorage.setItem(MARCA_DO_PROXIMO_FILME, marcaDoProximoFilme2512(Date.now(), dono)); else sessionStorage.removeItem(MARCA_DO_PROXIMO_FILME) } catch { /* sem armazenamento: a página de sempre */ }
    setFilme(lido)
    if (lido?.tamanho) avisa.current(lido.tamanho)
  }, [dono])
  // SEGUNDA-IDEIA-2812 — a frase do filme grátis acompanha o servidor enquanto a página está aberta: sendo feito, pronto, ou nada.
  const acompanha = filme?.sendoFeito === true
  useEffect(() => {
    if (!acompanha) return
    let vivo = true, vezes = 0
    const id = window.setInterval(() => { if (document.visibilityState !== 'hidden') void le() }, 20_000)
    const le = async () => {
      const corpo = await perguntarDoFilme(8_000)
      if (!vivo || !corpo) return
      const estado = estadoDoFilmeGratis(corpo, Date.now()) ?? 'nada'
      setAndamento(estado)
      vezes += 1
      if (estado !== 'making' || vezes >= 45) window.clearInterval(id)
    }
    void le()
    return () => { vivo = false; window.clearInterval(id) }
  }, [acompanha])
  if (!filme) return null
  const doFilme = filme.sendoFeito ? andamento ?? 'making' : null
  return <aside className="pc-proximo" data-kineo="proximo-filme">
    {(doFilme === 'making' || doFilme === 'ready') && <p className="pc-proximo-andando" data-kineo="filme-sendo-feito" data-estado={doFilme} role="status"><i aria-hidden="true" />{doFilme === 'ready' ? t.ready : t.making} <a href="/library">{t.watch}</a></p>}
    <p className="pc-proximo-rotulo">{t.label}</p>
    <p className="pc-proximo-ideia" dir="auto">{filme.ideia}</p>
    <p className="pc-proximo-nota">{t.saved} <a href="/create/film" onClick={(e) => { if (window.history.length > 1) { e.preventDefault(); window.history.back() } }}>{t.edit}</a></p>
  </aside>
}
