import { trackClosedEvent } from '@/lib/analytics'

type Fonte<T> = () => Promise<T>

// Um pedido em voo por peça, inclusive quando o toque alcança o aquecimento.
export function pedidoLocal<T>(fonte: Fonte<T>) {
  let pedido: Promise<T> | undefined
  return () => pedido ??= Promise.resolve().then(fonte).catch(fonte).catch(erro => {
    pedido = undefined
    throw erro
  })
}

const chave = 'kineo:volta-peca'
type Volta = { peca: string; rota: string; abrir: string; ciclo?: string; segundos?: number }
function volta(): Volta | null {
  return JSON.parse(sessionStorage.getItem(chave) || 'null')
}

export function preparar(pedir: Fonte<unknown>, abrir: string, retomar: () => void) {
  let saiu = false
  try {
    const v = volta()
    if (v?.rota === location.pathname && v.abrir === abrir) {
      sessionStorage.setItem(chave, JSON.stringify({ ...v, abrir: '' }))
      retomar()
    }
  } catch { /* sem armazenamento, o toque ainda funciona */ }
  const livre = () => {
    const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (!saiu && !document.hidden && navigator.onLine && !rede?.saveData) void pedir().catch(() => {})
  }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (saiu) return
    if (window.requestIdleCallback) window.requestIdleCallback(livre, { timeout: 2600 })
    else setTimeout(livre, 1200)
  }))
  return () => { saiu = true }
}

// Só a ausência confirmada de um arquivo desta montagem justifica sair da tela.
async function sumiu(erro: unknown) {
  try {
    const { name, request, code } = erro as { name: string; request: string; code: string }
    if (name !== 'ChunkLoadError' && code !== 'CSS_CHUNK_LOAD_FAILED') return false
    const url = new URL(request, location.href)
    if (url.origin !== location.origin || !url.pathname.startsWith('/_next/static/')) return false
    const { status } = await fetch(url, { signal: AbortSignal.timeout?.(4000), method: 'HEAD', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer' })
    return status === 404 || status === 410
  } catch { return false }
}

// Não copiar dados pessoais. Só sair se o dono do campo já salvou o texto nesta aba.
function salvo() {
  const ideia = JSON.parse(sessionStorage.getItem('kineo:ideia-da-aba') || 'null')
  for (const campo of Array.from(document.querySelectorAll('textarea,input,[contenteditable=true]'))) {
    if (campo instanceof HTMLInputElement && /^(hidden|button|submit|checkbox|radio|range|color)$/.test(campo.type)) continue
    const texto = 'value' in campo ? String(campo.value) : campo.textContent
    if (texto && texto !== ideia?.texto) return false
  }
  return true
}

const enviados = new Set<string>()
export async function proteger(peca: string, erro: unknown, ativo: () => boolean, abrir = '') {
  const ausente = navigator.onLine && await sumiu(erro)
  if (enviados.has(peca)) return
  enviados.add(peca)
  let recarregou = false
  try {
    const anterior = volta()
    if (anterior?.peca === peca && anterior.rota === location.pathname) return
    if (!anterior && ativo() && ausente && navigator.onLine && salvo()) {
      const ciclo = document.querySelector('[data-ciclo][aria-pressed=true]')?.getAttribute('data-ciclo')
      const segundos = Number(document.querySelector('.pc-tamanho')?.getAttribute('data-film-length'))
      const valor = JSON.stringify({ peca, rota: location.pathname, abrir, ciclo, segundos })
      sessionStorage.setItem(chave, valor)
      recarregou = sessionStorage.getItem(chave) === valor
    }
  } catch { /* não recarregar sem trava persistente */ }
  const enviar = () => { void trackClosedEvent('piece_load_failed', { piece: peca, reloaded: recarregou }, '/') }
  if (navigator.onLine) enviar()
  else window.addEventListener('online', enviar, { once: true })
  if (recarregou) location.reload()
}

export function retomarEscolhas(ciclo: (v: 'monthly' | 'annual') => void, tamanho: (v: 15 | 30 | 60) => void) {
  try {
    const v = volta()
    if (v?.rota !== location.pathname) return
    sessionStorage.setItem(chave, JSON.stringify({ ...v, ciclo: undefined, segundos: undefined }))
    if (v.ciclo === 'monthly' || v.ciclo === 'annual') ciclo(v.ciclo)
    if (v.segundos === 15 || v.segundos === 30 || v.segundos === 60) tamanho(v.segundos)
  } catch { /* mantém a escolha inicial do servidor */ }
}

// A tradução original continua visível. Vários consumidores da mesma tabela
// aguardam o mesmo botão, sem armazenar uma promessa rejeitada.
const tentativas = new Map<() => void, string>()
const carregando = new Map<symbol, string>()
export type EstadoTabela = 'erro' | 'carregando' | null
const aviso = 'kineo:tabela'
function atualizar() {
  if (typeof window !== 'undefined') window.dispatchEvent?.(new Event(aviso))
}
export function ouvir(idioma: string, mostrar: (v: EstadoTabela) => void) {
  const ler = () => mostrar(Array.from(tentativas.values()).includes(idioma) ? 'erro'
    : Array.from(carregando.values()).includes(idioma) ? 'carregando' : null)
  ler()
  window.addEventListener(aviso, ler)
  return () => window.removeEventListener(aviso, ler)
}
export function repetir(idioma: string) {
  for (const [tentar, alvo] of tentativas) if (alvo === idioma) tentar()
}
export function tabelaLocal<T>(peca: string, idioma: string, fonte: Fonte<T>, sinal?: AbortSignal): Promise<T> {
  const id = Symbol()
  carregando.set(id, idioma)
  atualizar()
  return pedidoLocal(fonte)().finally(() => {
    carregando.delete(id)
    atualizar()
  }).catch(erro => new Promise<T>((resolve, reject) => {
    const limpar = () => {
      tentativas.delete(tentar)
      atualizar()
    }
    const cancelar = () => { limpar(); reject(erro) }
    const tentar = () => {
      sinal?.removeEventListener('abort', cancelar)
      limpar()
      resolve(tabelaLocal(peca, idioma, fonte, sinal))
    }
    if (sinal?.aborted || typeof window === 'undefined' || !window.dispatchEvent) return reject(erro)
    sinal?.addEventListener('abort', cancelar, { once: true })
    tentativas.set(tentar, idioma)
    atualizar()
    void proteger(peca, erro, () => tentativas.has(tentar) && document.documentElement.lang === idioma)
  }))
}
