import type { SupabaseClient } from '@supabase/supabase-js'
import { notifyFounder } from '@/lib/supplier/notify'
import { textosDaPorta2912 } from './portaDoFilme2912'
import { moderateTopic } from './topicModeration'
import { PERSONAL_HARASSMENT_MODE, PERSONAL_HARASSMENT_THRESHOLD, topicModerationMode } from './topicPolicy'
import { avaliarProva2912, PEDIDOS_2912, type Nota2912 } from './provaDaTrava2912'

const TEMPO_MS = 45_000
const PARALELISMO = 3

/** Só os textos fixos. Também mede os já barrados por palavra, para comparar as duas camadas. */
export async function executarProva2912(db: SupabaseClient, origem: 'admin' | 'cron') {
  const modo = topicModerationMode(process.env.KINEO_MODERACAO_COMPLETA)
  const notas: Record<string, Nota2912> = {}
  const controller = new AbortController()
  const { signal } = controller
  let proximo = 0
  async function medir() {
    while (!signal.aborted && proximo < PEDIDOS_2912.length) {
      const [id, , language, texto] = PEDIDOS_2912[proximo++]
      let nota: Nota2912 | undefined
      const verdict = await moderateTopic({
        entry: 'generate-video-cinematic', userId: null, language, text: (textosDaPorta2912(texto, null)[0] ?? ''),
        probe: { signal, capture(category_scores, flagged) { nota = { category_scores, flagged } } },
      }).catch(() => null)
      if (!signal.aborted && nota && verdict) notas[id] = { ...nota, verdict }
    }
  }
  // O teto também vale se uma biblioteca ignorar o cancelamento. Nada continua tirando itens da fila.
  const timer = setTimeout(() => controller.abort(), TEMPO_MS)
  try {
    await Promise.race([
      new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true })),
      Promise.all(Array.from({ length: PARALELISMO }, medir)),
    ])
  } finally {
    clearTimeout(timer)
  }
  const { tabela, resumo } = avaliarProva2912(notas, modo)
  const metadata = {
    ...resumo, origem, assedio: PERSONAL_HARASSMENT_MODE, limiar: PERSONAL_HARASSMENT_THRESHOLD,
    totais: { barrou: resumo.barrou.length, passou: resumo.passou.length, enganos: resumo.enganos.length,
      liberou: resumo.liberou.length, inconclusivos: resumo.inconclusivos.length },
  }
  let gravou = false
  try {
    const { error } = await db.from('events').insert({
      name: 'prova_da_trava', path: '/api/admin/prova-da-trava', metadata,
    }).abortSignal(AbortSignal.timeout(6_000))
    gravou = !error
  } catch { /* A falha de gravação também pede alerta. */ }

  const avisos: string[] = []
  if (resumo.passou.length) avisos.push('Proibidos que passaram · ' + resumo.passou.join(', '))
  if (resumo.enganos.length) avisos.push('Histórias comuns barradas · ' + resumo.enganos.join(', '))
  if (resumo.semNotas.length) avisos.push('Sem medição completa · ' + resumo.semNotas.join(', '))
  if (!gravou) avisos.push('O resumo não foi gravado.')
  const alerta = avisos.length
    ? await notifyFounder('Kineo · Revisar a prova da trava', avisos.join('\n') + '\n/admin/denuncias')
      .then(r => r.delivered, () => false)
    : null
  const ok = gravou && !resumo.semNotas.length && alerta !== false
  return { ok, gravou, alerta, resumo: metadata, tabela }
}
