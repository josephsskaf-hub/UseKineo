'use client'

// KINEO-DIALOGO-VIRA-FALA-2412 — a pessoa pediu personagens falando e este filme não pode sair assim. A tela diz por quê ANTES de gerar: ela muda a ideia ou
// escolhe o narrador. O filme nunca troca de voz calado, e nada é gerado nem cobrado antes do clique.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { DUPLA_GENTE_BICHO_3112 } from '@/lib/cinematic/modoLeitor3012'
import { trackEvent } from '@/lib/analytics'
import { CSS_DO_AVISO, useRoteiroCopy } from '@/components/create/RoteiroLongo'
import { INTERFACE_LANGUAGE_KEY, interfaceLanguageIsRtl, menuLanguages } from '@/lib/ui/interfaceLanguage'
import type { EstornoDaFala2412, RazaoDaTela2412 } from '@/lib/create/dialogoIndisponivel'

const FRASE = { duration: 'falaDuracao', aspect: 'falaFormato', motor: 'falaMotor', account: 'falaConta',
  language: 'falaLingua', style: 'falaEstilo', minor: 'falaMenor', known: 'falaConhecida', adult: 'falaAdulto', animal: 'falaBicho', crowd: 'falaMuitos',
  lines: 'falaLinhas', describe: 'falaDescreva', long: 'falaLonga', blocked: 'falaBarrada', retry: 'falaDeNovo', engine: 'falaFalhou' } as const satisfies Record<Exclude<RazaoDaTela2412, 'single'>, string>

export default function DialogoNaoDeu({ linha, razao, etapa, devolvido = false, aoNarrar, aoEditar }: {
  linha?: number; razao: RazaoDaTela2412; etapa: 'script' | 'film'; devolvido?: EstornoDaFala2412; aoNarrar: () => void; aoEditar: () => void
}) {
  // Só este aviso. A preferência do menu (inclusive inglês) prevalece. A voz do filme continua seguindo o texto.
  const [idioma] = useState(() => {
    if (razao !== 'language' || typeof navigator === 'undefined') return
    try {
      if (localStorage.getItem(INTERFACE_LANGUAGE_KEY)) return
      const navegador = navigator.language.split(/[-_]/)[0].toLowerCase()
      return menuLanguages().find(l => l.code === navegador)?.code
    } catch { return }
  })
  const t = useRoteiroCopy(idioma)
  const [pronto, setPronto] = useState(false)
  const folha = useRef<HTMLDivElement>(null), saiu = useRef(false), editar = useRef(aoEditar)
  editar.current = aoEditar
  const sair = (escolha: 'narrator' | 'edit', acao: () => void) => {
    if (saiu.current) return
    saiu.current = true
    void trackEvent('dialogue_unavailable_clicked', { reason: razao, stage: etapa, choice: escolha })
    acao()
  }
  useEffect(() => { setPronto(true); return () => { saiu.current = true } }, [])
  useEffect(() => {
    if (!pronto) return
    saiu.current = false
    void trackEvent('dialogue_unavailable_shown', { reason: razao, stage: etapa })
    ;(folha.current?.querySelector('button') ?? folha.current)?.focus()
  }, [pronto]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); sair('edit', editar.current) }
      if (e.key !== 'Tab') return
      const botoes = [...(folha.current?.querySelectorAll('button') ?? [])], ultimo = botoes[botoes.length - 1]
      if (document.activeElement === (e.shiftKey ? botoes[0] : ultimo)) { e.preventDefault(); (e.shiftKey ? ultimo : botoes[0])?.focus() }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })
  if (!pronto) return null
  return createPortal(
    <div className="rl-fundo" data-dialogo-nao-deu={razao} lang={idioma} dir={idioma && (interfaceLanguageIsRtl(idioma) ? 'rtl' : 'ltr')}>
      <style dangerouslySetInnerHTML={{ __html: CSS_DO_AVISO }} />
      <div ref={folha} className="rl-folha" role="dialog" aria-modal="true" aria-labelledby="dnd-titulo" aria-describedby="dnd-motivo" tabIndex={-1}>
        <h2 id="dnd-titulo">{t('falaTitulo')}</h2>
        <p id="dnd-motivo">{razao === 'single' ? DUPLA_GENTE_BICHO_3112 === 'public' ? t('falaSoUm') : 'Only one person speaks in this story. Add who answers.' : linha && razao === 'long' ? t('falaLinhaLonga', { linha }) : t(FRASE[razao])}</p>
        <button type="button" className="rl-ir" onClick={() => sair('narrator', aoNarrar)}>{t('falaNarrar')}</button>
        <button type="button" className="rl-voltar" onClick={() => sair('edit', aoEditar)}>{t('falaEditar')}</button>
        <p><small>{t(devolvido === 'confirmando' ? 'falaConfirmando' : devolvido ? 'falaDevolvido' : 'cobranca')}</small></p>
      </div>
    </div>, document.body)
}
