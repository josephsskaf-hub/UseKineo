import { tabelaLocal } from '@/lib/ui/cargaLocal'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import type { InterfaceReserva } from '@/lib/ui/interfaceReserva'

const vazia: InterfaceReserva = {
  es: {}, maisEs: {}, hi: {}, frasesEs: () => undefined, frasesHi: () => undefined,
  series: {}, refino: {},
}

function tabela(valor: unknown): valor is Record<string, string> {
  return !!valor && typeof valor === 'object' && !Array.isArray(valor)
    && Object.values(valor).every(traducao => typeof traducao === 'string')
}

// As duas partes são independentes. Uma resposta ausente ou demorada nunca
// bloqueia as frases já disponíveis nem força o download de outro idioma.
export async function carregarReserva(language: MenuLanguage, signal: AbortSignal, receber: (valor: InterfaceReserva) => void) {
  if (language === 'en' || language === 'he' || signal.aborted) return
  let atual = vazia
  function incluir(parte: Partial<InterfaceReserva>) {
    if (signal.aborted) return
    atual = { ...atual, ...parte }
    receber(atual)
  }

  const versao = process.env.KINEO_MONTADA_EM_MS || 'dev'
  const textos = tabelaLocal('Series', language, async () => {
    const resposta = await fetch(`/api/interface-reserva/${language}?v=${versao}`, { signal, credentials: 'omit' })
    if (!resposta.ok) throw Error()
    return resposta.json()
  }, signal).then(dados => {
    if (dados?.language !== language || !tabela(dados.series) || !tabela(dados.refino)) return
    incluir({ series: { [language]: dados.series }, refino: { [language]: dados.refino } })
  }).catch(() => { /* Sem rede ou troca de idioma. O texto original continua disponível. */ })
  const complemento = language === 'es'
    ? tabelaLocal('Frases', language, () => import('@/lib/ui/interfaceReservaEs'), signal).then(m => incluir({ es: m.INTERFACE_ES, maisEs: m.MAIS_ES, frasesEs: m.canonicalCopySpanish }))
    : language === 'hi'
      ? tabelaLocal('Frases', language, () => import('@/lib/ui/interfaceHindi'), signal).then(m => incluir({ hi: m.INTERFACE_HI, frasesHi: m.canonicalCopyHindi }))
      : null
  await Promise.all([textos, complemento?.catch(() => { /* As demais traduções seguem utilizáveis. */ })])
}
