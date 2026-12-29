'use client'

import { useMensagem } from '@/components/Maestro2912'

// KINEO-DIALOGO-VIRA-FALA-2412 — quem pediu personagens falando fechou a aba, e o filme parou porque o motor não conseguiu. A Library diz isso, diz que o crédito
// voltou e faz a mesma pergunta da tela do filme. Os botões só abrem a caixa do Film com o texto da pessoa: nada é gerado nem cobrado aqui.
import { useEffect, useState } from 'react'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { useRoteiroCopy } from '@/components/create/RoteiroLongo'
import { trackEvent } from '@/lib/analytics'
import { leaveFilmForLibrary } from '@/lib/create/libraryFilmDraft'
import { lerFilmesSemFala, marcarSemFalaEscolhido, rascunhoDoFilmeSemFala, semFalaEscolhidos, type FilmeSemFala2412 } from '@/lib/library/filmeSemFala2412'

/** `sinal` muda quando um filme sai da lista dos que estão sendo feitos: é a hora de reler. */
export default function FilmeSemFala({ owner, sinal }: { owner: string | null; sinal: number }) {
  const t = useRoteiroCopy()
  const ui = useUiCopy()
  const [falha, setFalha] = useState<string | null>(null)
  const [lido, concluir] = useState(false)
  const [filme, setFilme] = useState<FilmeSemFala2412 | null>(null)
  useEffect(() => {
    if (!owner) { setFilme(null); return }
    let vivo = true
    const ler = async () => {
      if (document.visibilityState === 'hidden') return
      const lidos = await fetch('/api/renders/sem-fala', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then(lerFilmesSemFala).catch(() => null)
      if (vivo) concluir(true)
      if (vivo && lidos) { const ja = semFalaEscolhidos(); setFilme(lidos.find((f) => !ja.includes(f.id)) ?? null) }
    }
    void ler()
    document.addEventListener('visibilitychange', ler)
    return () => { vivo = false; document.removeEventListener('visibilitychange', ler) }
  }, [owner, sinal])
  const id = filme?.id
  useEffect(() => { if (id) void trackEvent('dialogue_unavailable_shown', { reason: 'engine', stage: 'library' }) }, [id])
  useMensagem('dinheiro', owner && !lido ? 'aguarde' : !!filme && !!owner)
  if (!filme || !owner) return null
  const seguir = (narrador: boolean) => {
    void trackEvent('dialogue_unavailable_clicked', { reason: 'engine', stage: 'library', choice: narrador ? 'narrator' : 'edit' })
    if (!leaveFilmForLibrary(owner, rascunhoDoFilmeSemFala(filme, narrador))) {
      setFalha(filme.id)
      return
    }
    marcarSemFalaEscolhido(filme.id)
    window.location.assign('/create/film')
  }
  return <section className="la-semfala" aria-labelledby="la-semfala-titulo" data-filme-sem-fala="">
    <div>
      <h2 id="la-semfala-titulo">{t('falaTitulo')}</h2>
      {filme.ideia && <p className="la-semfala-ideia" dir="auto" translate="no">{filme.ideia}</p>}
      <p>{t('falaFalhou')} {t('falaDevolvido')}</p>
      {falha === filme.id && <p role="alert">{ui('Allow storage to edit this idea.')}</p>}
    </div>
    <div className="la-acoes">
      <button type="button" className="la-claro" onClick={() => seguir(true)}>{t('falaNarrar')}</button>
      <button type="button" className="la-vidro" onClick={() => seguir(false)}>{t('falaEditar')}</button>
    </div>
  </section>
}
