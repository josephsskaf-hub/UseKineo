'use client'
// KINEO-PERGUNTAS-NA-ESPERA-0511 [fundador 04/11 viu na InVideo; 05/11 "faz todas"] — duas perguntas de 1 clique, puláveis, enquanto o filme fica pronto.
// Nunca antes de gerar: a pessoa já apertou o botão e está esperando. Mede o que a origem do cadastro não vê (boca a boca, indicação) e acha empresa para o B2B.
// Uma vez por navegador. Sem storage (janela privada), simplesmente não aparece: melhor não perguntar do que perguntar duas vezes.
// Guardião: scripts/test-perguntas-na-espera-0511.mjs.
import { useEffect, useState } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'

export const PERGUNTAS_KEY = 'kineo:espera-perguntas:v1'
export const PERGUNTAS_EVENT = 'entry_survey_answered'
export const PERGUNTAS_0511 = [
  { id: 'role', q: 'What best describes you?', a: ['Creator', 'Business owner', 'Agency or marketing', 'Student or teacher', 'Just trying it'] },
  { id: 'source', q: 'How did you hear about Kineo?', a: ['ChatGPT or another AI', 'Google', 'TikTok or Instagram', 'YouTube', 'A friend', 'Somewhere else'] },
] as const

export default function EsperaPerguntas0511() {
  const [passo, setPasso] = useState<number | null>(null)
  useEffect(() => {
    try { if (window.localStorage.getItem(PERGUNTAS_KEY) === null) setPasso(0) } catch { /* sem storage: não pergunta */ }
  }, [])
  if (passo === null || passo >= PERGUNTAS_0511.length) return null
  const atual = PERGUNTAS_0511[passo]
  const fechar = (valor: string) => { try { window.localStorage.setItem(PERGUNTAS_KEY, valor) } catch { /* já respondida nesta tela */ } }
  const responder = (resposta: string) => {
    void trackEvent(PERGUNTAS_EVENT, { question: atual.id, answer: resposta })
    if (passo + 1 >= PERGUNTAS_0511.length) fechar('done')
    setPasso(passo + 1)
  }
  const pular = () => { void trackEvent(PERGUNTAS_EVENT, { question: atual.id, answer: 'skipped' }); fechar('skipped'); setPasso(PERGUNTAS_0511.length) }
  return (
    // KINEO-UM-QUADRO-3011 [dono 30/11] — uma linha pequena abaixo da prévia (era um cartão próprio, maior que o filme). "Skip" virou
    // "Not now": o dono leu "Skip" como pular o filme, que ainda não terminou.
    <section data-kineo="espera-perguntas" style={{ margin: 0, padding: 0, textAlign: 'start', flex: '1 1 320px', minWidth: 0 }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 600, color: 'var(--muted, #5A5F67)' }}><UiLabel>{atual.q}</UiLabel></p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {atual.a.map((r) => <button key={r} type="button" onClick={() => responder(r)} style={{ padding: '4px 10px', minHeight: 44, border: '1px solid var(--border, #D2D2CD)', borderRadius: 999, background: 'transparent', color: 'var(--text, #0E1116)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}><UiLabel>{r}</UiLabel></button>)}
        <button type="button" onClick={pular} style={{ padding: '4px 6px', minHeight: 44, border: 0, background: 'transparent', color: 'var(--muted, #5A5F67)', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}><UiLabel>Not now</UiLabel></button>
      </div>
    </section>
  )
}
