'use client'

// FALA-GRATIS-ANTES-2312 — a história da pessoa não cabe no filme grátis de 15 s. Aparece antes do plano de cenas: encurtamos a pedido (ela lê a versão
// e só então filma), ela edita, ou filma o texto como está. Nada é gerado nem cobrado antes do clique.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { trackEvent } from '@/lib/analytics'
import { CSS_DO_AVISO, useRoteiroCopy } from '@/components/create/RoteiroLongo'
import type { FalaLongaDoGratis } from '@/lib/create/falaDoFilmeGratis'

/** `reescrita` = as palavras são nossas, e a folha diz isso antes de filmar. `frases` = são dela, mas ficaram frases de fora: a folha pede que confira o sentido. */
export type VersaoNaFolha = { texto: string; reescrita: boolean; frases?: boolean }
type Escolha = 'shorten_for_me' | 'film_short_version' | 'edit' | 'as_written'

export default function FalaLongaGratis({ fala, creditos, encurtar, aoFilmar, aoEditar, recusada = false }: {
  fala: FalaLongaDoGratis
  /** null = é o primeiro filme, grátis: nenhum número de créditos no botão. */
  creditos: number | null
  /** Pede a versão curta. null = não deu. */
  encurtar: () => Promise<VersaoNaFolha | null>
  /** Filma este texto; sem texto, o que a pessoa escreveu. */
  aoFilmar: (versao?: string) => void; aoEditar: () => void
  /** PEDIDO-FECHADO-2412: o servidor mediu a voz e já recusou este texto (os créditos voltaram). "Usar como está" pararia no mesmo lugar: não aparece. Quem chega aqui
   *  já apertou "Shorten it for me" na tela da recusa: a folha abre encurtando, sem pedir o mesmo toque outra vez. */
  recusada?: boolean
}) {
  const t = useRoteiroCopy()
  const [pronto, setPronto] = useState(false)
  const [passo, setPasso] = useState<'aviso' | 'espera' | 'versao' | 'falhou'>(recusada ? 'espera' : 'aviso')
  const [versao, setVersao] = useState<VersaoNaFolha | null>(null)
  const folha = useRef<HTMLDivElement>(null), saiu = useRef(false), editar = useRef(aoEditar)
  editar.current = aoEditar
  const contar = (nome: 'shown' | 'clicked', extra: Record<string, unknown> = {}) => void trackEvent(`script_too_long_offer_${nome}`, {
    surface: recusada ? 'server_refusal' : 'free_15s', offer: 'free_15s', speech_seconds: fala.segundos, requested_seconds: 15, words: fala.palavras, words_that_fit: fala.palavrasQueCabem, ...extra })
  const sair = (escolha: Escolha, acao: () => void) => {
    if (saiu.current) return
    saiu.current = true
    contar('clicked', { choice: escolha, ...(versao ? { rewritten: versao.reescrita } : {}) })
    acao()
  }
  useEffect(() => { setPronto(true); return () => { saiu.current = true } }, [])
  useEffect(() => { if (pronto) { saiu.current = false; contar('shown'); if (recusada) void pedir() } }, [pronto]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pronto) (folha.current?.querySelector('button') ?? folha.current)?.focus() }, [pronto, passo])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); sair('edit', editar.current) }
      if (e.key !== 'Tab') return
      const botoes = [...(folha.current?.querySelectorAll('button') ?? [])], ultimo = botoes[botoes.length - 1]
      if (document.activeElement === (e.shiftKey ? botoes[0] : ultimo)) { e.preventDefault(); (e.shiftKey ? ultimo : botoes[0])?.focus() }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }) // cada desenho: a tecla usa sempre as ações atuais
  async function pedir() {
    contar('clicked', { choice: 'shorten_for_me' })
    setPasso('espera')
    const curta = await encurtar().catch(() => null)
    if (saiu.current) return
    if (curta) setVersao(curta)
    setPasso(curta ? 'versao' : 'falhou')
  }
  if (!pronto) return null
  const n = { s: fala.segundos, p: fala.palavras, w: fala.palavrasQueCabem, n: creditos ?? 0 }
  return createPortal(
    <div className="rl-fundo" data-fala-longa-gratis={passo}>
      <style dangerouslySetInnerHTML={{ __html: CSS_DO_AVISO }} />
      <div ref={folha} className="rl-folha" role="dialog" aria-modal="true" aria-labelledby="flg-titulo" tabIndex={-1}>
        <h2 id="flg-titulo">{t('gratisTitulo')}</h2>
        <p role="status">{t(({ aviso: 'gratisTempo', espera: 'gratisEspera', versao: versao?.reescrita ? 'gratisReescrita' : versao?.frases ? 'gratisFrases' : 'gratisVersao', falhou: 'gratisFalhou' } as const)[passo], n)}</p>
        {passo === 'versao' && <blockquote dir="auto">{versao?.texto}</blockquote>}
        {passo === 'aviso' && <button type="button" className="rl-ir" onClick={() => void pedir()}>{t('gratisEncurtar')}</button>}
        {passo === 'versao' && <button type="button" className="rl-ir" onClick={() => sair('film_short_version', () => aoFilmar(versao?.texto))}>{t(creditos === null ? 'gratisFilmarLivre' : 'gratisFilmar', n)}</button>}
        <button type="button" className={passo === 'falhou' ? 'rl-ir' : 'rl-voltar'} onClick={() => sair('edit', aoEditar)}>{t('gratisEditar')}</button>
        {!recusada && (passo === 'aviso' || passo === 'falhou') && <button type="button" className="rl-voltar" onClick={() => sair('as_written', () => aoFilmar())}>{t('gratisAssim')}</button>}
        <p><small>{t(recusada ? 'falaDevolvido' : 'cobranca')}</small></p>
      </div>
    </div>, document.body)
}
