'use client'

// ROTEIRO-LONGO-2312 — o aviso do roteiro que não cabe. Um só, para /create/film, /studio e /studio/create: mostra o tempo real, o preço
// que o código cobra e as saídas. Nada é gerado nem cobrado antes do clique.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import type { LimiteDoRoteiro } from '@/lib/create/roteiroLongo'
import { useTextosCriacao } from '@/lib/ui/useTextosCriacao'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import ingles from '@/lib/ui/criacao/en.json'

type Chave = keyof typeof ingles.roteiro
export type Superficie = 'film' | 'studio' | 'studio_create' | 'server_refusal'

export function useRoteiroCopy(idioma?: MenuLanguage) {
  const lingua = useInterfaceLanguage('avisos') // com 'avisos', o hebraico do menu também vale aqui
  const dicionario = useTextosCriacao(idioma ?? lingua)?.roteiro ?? ingles.roteiro
  return (chave: Chave, valores: Record<string, string | number> = {}) =>
    dicionario[chave].replace(/\{(\w+)\}/g, (inteiro, k: string) => String(valores[k] ?? inteiro))
}

/** A frase que fica junto da caixa enquanto a pessoa encurta. */
export function useDicaDoRoteiro() {
  const t = useRoteiroCopy()
  return (l: LimiteDoRoteiro) => t('dica', { s: l.falaSegundos, w: l.palavrasQueCabem, max: l.cabemEm })
}

/** A parte 2 não foi guardada: diz o motivo de verdade. */
export const motivoSemParte2 = (conta: string | null | undefined): Chave => conta ? 'semGuarda' : 'semConta'

/** A folha do aviso, a mesma no aviso do filme grátis (FalaLongaGratis). */
export const CSS_DO_AVISO = `
.rl-fundo{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.62)}
.rl-folha{width:100%;max-width:480px;max-height:92vh;overflow:auto;box-sizing:border-box;display:grid;gap:12px;padding:22px 18px calc(20px + env(safe-area-inset-bottom,0px));border-radius:22px 22px 0 0;background:#17181b;color:#f5f5f3;font-size:15px;line-height:1.45}
.rl-folha h2{margin:0;font-size:20px;line-height:1.25;font-weight:750;color:inherit}
.rl-folha p{margin:0;color:#c9cac7}
.rl-folha blockquote{margin:0;padding:10px 12px;border-radius:12px;background:#222428;color:#f5f5f3}
.rl-folha small{display:block;margin-bottom:3px;font-size:13px;color:#a9aba7}
.rl-folha button{min-height:48px;padding:10px 16px;border-radius:14px;font:inherit;font-weight:700;cursor:pointer}
.rl-ir{border:0;background:#f5f5f3;color:#111214}
.rl-ir:disabled{opacity:.55;cursor:default}
.rl-voltar{border:1px solid #4a4d52;background:transparent;color:#f5f5f3}
.rl-folha button:focus-visible{outline:2px solid #fff;outline-offset:3px}
@media (min-width:640px){.rl-fundo{align-items:center}.rl-folha{border-radius:22px;padding:24px}}
`

export default function RoteiroLongo({ limite, superficie, conta, aoSeguir, aoEncurtar }: {
  limite: LimiteDoRoteiro; superficie: Superficie; aoSeguir: () => void; aoEncurtar: () => void
  /** Quem guarda a parte 2. undefined = a sessão ainda está sendo lida: o botão espera, em vez de falhar. */
  conta: string | null | undefined
}) {
  const t = useRoteiroCopy()
  const [pronto, setPronto] = useState(false)
  const folha = useRef<HTMLDivElement>(null)
  const encurtar = useRef(aoEncurtar)
  encurtar.current = aoEncurtar
  useEffect(() => setPronto(true), [])
  useEffect(() => {
    if (!pronto) return
    folha.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    void trackEvent('script_too_long_offer_shown', { surface: superficie, offer: limite.tipo, speech_seconds: limite.falaSegundos,
      requested_seconds: limite.pedida, offered_seconds: limite.segundos, credits: limite.creditos })
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); escolher('shorten') }
      if (e.key !== 'Tab') return
      const botoes = [...(folha.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
      const ultimo = botoes[botoes.length - 1], alvo = e.shiftKey ? botoes[0] : ultimo
      if (document.activeElement === alvo) { e.preventDefault(); (e.shiftKey ? ultimo : botoes[0])?.focus() }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto])
  const escolhido = useRef(false)
  function escolher(qual: 'continue' | 'shorten') {
    if (escolhido.current) return
    escolhido.current = true
    void trackEvent('script_too_long_offer_clicked', { surface: superficie, offer: limite.tipo, choice: qual, offered_seconds: limite.segundos, credits: limite.creditos })
    if (qual === 'continue') aoSeguir()
    else encurtar.current()
  }
  if (!pronto) return null
  const n = { s: limite.falaSegundos, d: limite.pedida, max: limite.segundos, n: limite.creditos }
  const divide = limite.tipo === 'divide' ? limite : null
  const espera = divide !== null && conta === undefined
  return createPortal(
    <div className="rl-fundo" data-roteiro-longo={limite.tipo}>
      <style dangerouslySetInnerHTML={{ __html: CSS_DO_AVISO }} />
      <div ref={folha} className="rl-folha" role="dialog" aria-modal="true" aria-labelledby="rl-titulo">
        <h2 id="rl-titulo">{t('titulo')}</h2>
        <p>{t('tempo', n)}{divide?.motivo ? ' ' + t(divide.motivo, n) : ''}</p>
        {divide && <blockquote dir="auto"><small>{t('fim')}</small>…{divide.parte1.replace(/\s+/g, ' ').slice(-110).replace(/^\S*\s/, '')}</blockquote>}
        {divide && <p>{t('resto', { s: divide.falaDaParte2 })}</p>}
        <button type="button" className="rl-ir" data-roteiro-longo-seguir="" disabled={espera} aria-busy={espera || undefined} onClick={() => escolher('continue')}>{t(divide ? 'parte1' : 'sobe', n)}</button>
        {espera && <p role="status">{t('conta')}</p>}
        <button type="button" className="rl-voltar" data-roteiro-longo-encurtar="" onClick={() => escolher('shorten')}>{t('encurtar')}</button>
        <p><small>{t('palavras', { w: limite.palavrasQueCabem, max: limite.cabemEm })} {t('cobranca')}</small></p>
      </div>
    </div>, document.body)
}
