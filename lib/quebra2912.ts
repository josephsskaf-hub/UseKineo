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
    : /'(?:removeChild|insertBefore)' on 'Node'|(?:Node\.)?(?:removeChild|insertBefore): (?:The )?(?:node|child)|The object can ?not be found here\.?$|Node was not found\.?$/i.test(mensagem) ? 'dom_trocado'
      : tipo === 'ChunkLoadError' || /Loading (?:CSS )?chunk\b/.test(mensagem) ? 'pedaco_nao_veio'
        : /hydrat/i.test(mensagem) ? 'hidratacao'
          : /^Cannot read propert/.test(mensagem) || /^(?:undefined|null) is not an object/.test(mensagem) ? 'campo_vazio'
            : /is not a function/.test(mensagem) ? 'nao_e_funcao' : 'outro'
  const lugar = /\/_next\/static\/chunks\/([\w./()[\]%-]{1,120}\.js)[^\s:)]*:(\d{1,7}):(\d{1,7})/.exec(texto(erro?.stack))
  return { tipo, codigo, onde: lugar ? `${lugar[1]}:${lugar[2]}:${lugar[3]}` : null, digest: /^\d{1,12}$/.test(texto(erro?.digest)) ? texto(erro?.digest) : null }
}

const contadas = new Set<string>()
// A marca sobrevive ao reload. Sem armazenamento verificável, fica a tentativa manual.
// Uma tentativa por aba, mesmo se o erro passar de uma fronteira para a outra.
export function recuperarDom3012(erro: Erro) {
  try {
    if (codigoDaQuebra2912(erro).codigo !== 'dom_trocado') return
    const chave = 'kineo.dom.reload.3012'
    if (sessionStorage.getItem(chave)) return
    sessionStorage.setItem(chave, '1')
    if (sessionStorage.getItem(chave) === '1') location.reload()
  } catch { /* PageRecovery continua disponível */ }
}

export function iniciarProtecao3012() {
  const pagina = window as Window & { __kineoHidratou?: (avisar: (op: string) => void) => void }
  pagina.__kineoHidratou?.(operacao => {
    if (!['hidratar', 'tirar', 'inserir', 'atualizar'].includes(operacao)) return
    void trackClosedEvent('dom_break_prevented', { operacao }, rotaAntiga(location.pathname))
  })
}

export function contarQuebra2912(tela: 'pagina' | 'geral', erro: Erro): void {
  try {
    const rota = rotaAntiga(location.pathname), q = codigoDaQuebra2912(erro), chave = [tela, rota, q.tipo, q.codigo, q.onde].join('|')
    if (contadas.has(chave) || contadas.size >= 10) return
    contadas.add(chave)
    const traduzida = /\btranslated-(?:ltr|rtl)\b/.test(document.documentElement.className) || !!document.querySelector('font > font')
    void trackClosedEvent('page_crashed', { tela, ...q, traduzida }, rota)
  } catch { /* contar a quebra nunca piora a tela de erro */ }
}
