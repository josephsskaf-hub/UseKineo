// QUEBRA-2912 — a tela de erro só escrevia no console do visitante: ninguém aqui ficava sabendo. Agora cada quebra vira um evento.
// Só códigos fechados e o lugar no nosso código. A mensagem do erro nunca sai do navegador: ela pode trazer o que a pessoa escreveu.
import { trackClosedEvent } from './analytics'
import { rotaAntiga } from './telasAntigas2912'

const TIPOS = ['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'NotFoundError', 'HierarchyRequestError', 'ChunkLoadError', 'SecurityError', 'QuotaExceededError', 'InvalidStateError', 'NotAllowedError', 'NetworkError', 'AbortError'] as const
type Erro = { name?: unknown; message?: unknown; stack?: unknown; digest?: unknown } | null | undefined

export function codigoDaQuebra2912(erro: Erro): { tipo: string; codigo: string; onde: string | null; digest: string | null } {
  const texto = (v: unknown) => (typeof v === 'string' ? v : '')
  const mensagem = texto(erro?.message), tipo = TIPOS.find((t) => t === erro?.name) ?? 'outro'
  const react = /Minified React error #(\d{1,4})\b/.exec(mensagem)?.[1]
  const codigo = react ? 'react_' + react
    : /'(?:removeChild|insertBefore)' on 'Node'/.test(mensagem) ||
      (tipo === 'NotFoundError' && mensagem === 'The object can not be found here.') ? 'dom_trocado'
      : tipo === 'ChunkLoadError' || /Loading (?:CSS )?chunk\b/.test(mensagem) ? 'pedaco_nao_veio'
        : /hydrat/i.test(mensagem) ? 'hidratacao'
          : /^Cannot read propert/.test(mensagem) || /^(?:undefined|null) is not an object/.test(mensagem) ? 'campo_vazio'
            : /is not a function/.test(mensagem) ? 'nao_e_funcao' : 'outro'
  const lugar = /\/_next\/static\/chunks\/([\w./()[\]%-]{1,120}\.js)[^\s:)]*:(\d{1,7}):(\d{1,7})/.exec(texto(erro?.stack))
  return { tipo, codigo, onde: lugar ? `${lugar[1]}:${lugar[2]}:${lugar[3]}` : null, digest: /^\d{1,12}$/.test(texto(erro?.digest)) ? texto(erro?.digest) : null }
}

type AvisoDOM = { tipo?: string; rota?: string; font?: boolean; enviar?: () => void }
declare global { interface Window { __kineoTradutor?: AvisoDOM } }

// Apenas marcas explícitas. Dividir texto, trocar o lang ou navegar em russo não prova tradução.
function paginaTraduzida() {
  return /\btranslated-(?:ltr|rtl)\b/.test(document.documentElement.className) ||
    !!document.querySelector('font > font, ya-tr-span, yandex-translate, samsung-translate, [data-apple-translated="true"]') ||
    (typeof window !== 'undefined' && window.__kineoTradutor?.font === true)
}

// O head retém a primeira ocorrência até o cliente carregar. A visita acompanha a aba, inclusive em navegações completas.
export function contarContencao3012() {
  const aviso = typeof window === 'undefined' ? undefined : window.__kineoTradutor
  if (!aviso || aviso.enviar) return
  const enviar = () => {
    const { tipo, rota } = aviso
    if (tipo !== 'removeChild' && tipo !== 'insertBefore') return
    try {
      if (sessionStorage.getItem('kineo:dom-contido')) return
      sessionStorage.setItem('kineo:dom-contido', '1')
    } catch { /* sem armazenamento a trava do head continua por documento */ }
    void trackClosedEvent('dom_trocado_contido', { tipo, traduzida: paginaTraduzida() }, rotaAntiga(rota ?? ''))
  }
  aviso.enviar = enviar
  if (aviso.tipo) enviar()
}

const contadas = new Set<string>()
export function contarQuebra2912(tela: 'pagina' | 'geral', erro: Erro): void {
  try {
    const rota = rotaAntiga(location.pathname), q = codigoDaQuebra2912(erro), chave = [tela, rota, q.tipo, q.codigo, q.onde].join('|')
    if (contadas.has(chave) || contadas.size >= 10) return
    contadas.add(chave)
    const traduzida = paginaTraduzida()
    void trackClosedEvent('page_crashed', { tela, ...q, traduzida }, rota)
  } catch { /* contar a quebra nunca piora a tela de erro */ }
}
