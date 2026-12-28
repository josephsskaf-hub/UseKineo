'use client'

// SEGUNDO-FILME-2512 — a ideia do próximo filme no topo da página de planos, para quem veio do estúdio sem crédito. Só mostra o que já está guardado nesta aba.
import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import type { TamanhoDoFilme } from '@/lib/contaDeFilmes'
import { jaParou } from '@/lib/create/saidaDaParede2712'
import { CARD_ENTRY_DRAFT_KEY, readCardEntryDraft } from '@/lib/growth/cardEntryResumeDraft'
import { lerProximoFilme2512, proximoFilmeCopy, type ProximoFilme } from '@/lib/growth/segundoFilme2512'
import { perguntarDoFilme, voltaDoFilmeGratis } from '@/lib/growth/segundaIdeia2812'
import { MARCA_DO_PROXIMO_FILME, marcaDoProximoFilme2512 } from '@/lib/growth/voltaDosPlanos2512'

export default function ProximoFilmeNosPlanos({ aoLer }: { aoLer: (tamanho: TamanhoDoFilme) => void }) {
  const dono = useAccountActor()
  const t = proximoFilmeCopy(useInterfaceLanguage('avisos'))
  const [filme, setFilme] = useState<ProximoFilme | null>(null)
  const [editor, setEditor] = useState('/create/film')
  const avisa = useRef(aoLer)
  const [andamento, setAndamento] = useState<'making' | 'ready' | 'nada' | null>(null) // null = o servidor ainda não disse
  useEffect(() => {
    let lido: ProximoFilme | null = null
    try {
      const raw = sessionStorage.getItem(CARD_ENTRY_DRAFT_KEY)
      lido = lerProximoFilme2512(window.location.search, raw, Date.now(), dono ?? null)
      if (lido && dono) {
        // A compra pode ter vindo do gerador sem passar pela caixa de Film.
        const draft = readCardEntryDraft(raw, Date.now(), dono, true)
        setEditor(draft?.fresh && !jaParou(dono, draft.prompt) ? '/studio/create?resume=card_entry' : '/create/film')
        sessionStorage.setItem(MARCA_DO_PROXIMO_FILME, marcaDoProximoFilme2512(Date.now(), dono))
      } else sessionStorage.removeItem(MARCA_DO_PROXIMO_FILME)
    } catch { /* sem armazenamento: a página de sempre */ }
    setFilme(lido)
    if (lido?.tamanho) avisa.current(lido.tamanho)
  }, [dono])
  // SEGUNDA-IDEIA-2812 — a frase do filme grátis acompanha o servidor enquanto a página está aberta: sendo feito, pronto, ou nada.
  const acompanha = filme?.sendoFeito === true
  useEffect(() => {
    if (!acompanha) return
    let vivo = true
    const aberta = Date.now()
    const id = window.setInterval(() => { if (document.visibilityState !== 'hidden') void le() }, 20_000)
    const le = async () => {
      const corpo = await perguntarDoFilme(8_000)
      if (!vivo) return
      const { estado, para } = voltaDoFilmeGratis(corpo, Date.now() - aberta, Date.now())
      if (estado) setAndamento(estado)
      if (para) window.clearInterval(id)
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
    <p className="pc-proximo-nota">{t.saved} <a href={editor}>{t.edit}</a></p>
  </aside>
}
