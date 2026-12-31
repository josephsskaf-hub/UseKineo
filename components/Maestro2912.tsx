'use client'

import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { UiLabel } from './InterfaceLanguage'
import { useAccountActor } from './AccountActorContext'

const telas = new Set(['/library', '/create/film', '/create/cartoon', '/pricing', '/account',
  '/studio/film-ready', '/studio/create', '/generate'])

// Dinheiro tem passagem livre. Não disputa a vez com a entrega nem com os
// próximos passos do filme. Só impede a entrada de publicidade e recuperação.
const ordem = [
  'dinheiro', 'entrega', 'andamento', 'render', 'retorno', 'pilula', 'completo',
  'retomada', 'teste', 'episodio', 'ideia', 'previa', 'regiao', 'gratis', 'chatgpt', 'anual', 'convite',
] as const
type Tipo = typeof ordem[number]
type Pedido = { tipo: Tipo; espera: boolean }
type Token = object
type Mesa = {
  inscrever: (id: Token, pedido: Pedido) => () => void
  inicial: boolean
  vez?: Token
  rota: string
}
const Contexto = createContext<Mesa | null>(null)
const comFilme = new Set<Tipo>(['entrega', 'andamento', 'render', 'retorno', 'pilula', 'completo', 'episodio', 'ideia'])
const porVisita = new Set<Tipo>(['gratis', 'chatgpt', 'anual', 'convite'])

// Só os cartões sem região de anúncio própria. O leitor recebe a nova
// ação uma vez, sem ler o relógio a cada segundo nem mover o foco.
const anuncios: Partial<Record<Tipo, string>> = {
  completo: 'Full film', episodio: 'Next video ready to film', teste: 'Your trial ended',
  chatgpt: 'Continue from ChatGPT', gratis: 'First film free', anual: 'See plans',
}

export function useTelaCoordenada() {
  return useContext(Contexto) !== null
}

export function usePrimeiroHTML() {
  return useContext(Contexto)?.inicial === true
}

export function useMensagem(tipo: Tipo, estado: boolean | 'aguarde') {
  const mesa = useContext(Contexto)
  // Em Planos, topo, relógios e pedido do filme são partes da própria
  // vitrine. A elegibilidade continua sendo decidida por PricingClient.
  const vitrine = mesa?.rota === '/pricing' && (tipo === 'anual' || tipo === 'completo' || tipo === 'retomada')
  const inscrever = vitrine ? undefined : mesa?.inscrever
  const id = useRef<Token>({}).current
  const entrega = tipo === 'entrega' || (tipo === 'completo' && mesa?.rota === '/studio/film-ready')
  const grupo = entrega ? 'entrega' : tipo
  useEffect(() => {
    if (inscrever && estado) return inscrever(id, { tipo: grupo, espera: estado === 'aguarde' })
  }, [inscrever, id, grupo, estado])
  return estado === true && (!mesa || vitrine || mesa.inicial || tipo === 'dinheiro' || entrega || mesa.vez === id)
}

export function Mensagem({ tipo, children }: { tipo: Tipo; children: ReactNode }) {
  return useMensagem(tipo, true) ? <>{children}</> : null
}

const intervalo = 30 * 60_000
async function reservarVisita(chave: string, vigente: () => boolean) {
  function reservar() {
    if (!vigente() || document.hidden) return false
    const agora = Date.now()
    let ocupada = false
    // Uma política de privacidade pode bloquear só um dos dois depósitos.
    try {
      const anterior = localStorage.getItem(chave)
      ocupada = anterior !== null && agora - Number(anterior) < intervalo
      localStorage.setItem(chave, String(agora))
    } catch {}
    try {
      ocupada ||= sessionStorage.getItem(chave) === '1'
      sessionStorage.setItem(chave, '1')
    } catch {}
    return !ocupada
  }
  try {
    if (navigator.locks) return await navigator.locks.request(chave, reservar)
  } catch { /* WebView com a API exposta mas sem permissão */ }
  return reservar()
}

// O primeiro render do navegador reproduz o HTML do servidor. Só as montagens
// hidratadas participam da fila, inclusive ao navegar sem recarregar.
const assinar = () => () => {}
const cliente = () => false
const servidor = () => true
const pausa = 20_000

export default function Maestro({ children }: { children: ReactNode }) {
  const rota = usePathname().replace(/\/$/, '')
  const conta = useAccountActor()
  // A home pública não participa da fila. Só a home com a entrega autorizada
  // pelo servidor precisa que os avisos de venda cedam a vez.
  const [home, marcarHome] = useState<string | null>(null)
  useEffect(() => {
    marcarHome(!rota && conta && document.querySelector('[data-entrega-3112]') ? conta : null)
  }, [rota, conta])
  const coordenar = telas.has(rota) || (!rota && !!home && home === conta)
  const html = useSyncExternalStore(assinar, cliente, servidor)
  // TELA-PRETA-3012 — trocar o contexto enquanto o editor baixa jogaria fora a página pronta (React 421).
  const adiado = useDeferredValue(html)
  const inicial = rota === '/create/film' || rota === '/create/cartoon' ? adiado : html
  const [pedidos, atualizar] = useState(new Map<Token, Pedido>())
  const inscrever = useCallback((id: Token, pedido: Pedido) => {
    atualizar(antes => new Map(antes).set(id, pedido))
    return () => atualizar(antes => {
      const depois = new Map(antes)
      depois.delete(id)
      return depois
    })
  }, [rota, conta])

  const lista = Array.from(pedidos)
  const dinheiro = lista.some(([, p]) => p.tipo === 'dinheiro')
  const primeiro = lista
    .filter(([, p]) => p.tipo !== 'dinheiro' && (!dinheiro || comFilme.has(p.tipo)))
    .sort(([, a], [, b]) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo))[0]

  // Só a saída do vencedor abre a pausa. Uma consulta pendente, uma troca
  // de prioridade ou a mudança de conta/rota não equivalem a fechar um aviso.
  const [anterior, lembrar] = useState<{ id: Token; pagina: typeof inscrever; tipo: Tipo }>()
  const saiu = anterior && anterior.pagina === inscrever && !pedidos.has(anterior.id)
    && anterior.tipo !== 'andamento' && anterior.tipo !== 'render' && anterior.tipo !== 'episodio'
  useEffect(() => {
    if (!saiu) return
    const timer = setTimeout(() => lembrar(undefined), pausa)
    return () => clearTimeout(timer)
  }, [saiu, inscrever])

  const candidato = primeiro && !primeiro[1].espera && conta !== undefined && !saiu ? primeiro[0] : undefined
  const simples = primeiro && porVisita.has(primeiro[1].tipo)
  const [permitida, permitir] = useState<{ pedido: Token; rota: string; conta: typeof conta }>()
  const pedido = simples ? candidato : undefined
  useEffect(() => {
    permitir(undefined)
    if (!pedido) return
    let vivo = true
    const tentar = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', tentar)
      void reservarVisita('kineo:uma:2912:' + (conta ?? 'guest'), () => vivo).then(ok => {
        if (ok && vivo) permitir({ pedido, rota, conta })
      })
    }
    const timer = setTimeout(() => {
      document.addEventListener('visibilitychange', tentar)
      tentar()
    }, 0)
    return () => {
      vivo = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tentar)
    }
  }, [pedido, conta, rota])

  const autorizada = permitida && permitida.pedido === pedido && permitida.rota === rota && permitida.conta === conta
  const vez = simples && !autorizada ? undefined : candidato
  const exibido = vez ?? lista.find(([, p]) => p.tipo === 'dinheiro' && !p.espera)?.[0]
  const tipo = exibido && pedidos.get(exibido)?.tipo
  useEffect(() => {
    if (exibido && tipo && !saiu && tipo !== 'entrega') {
      lembrar({ id: exibido, pagina: inscrever, tipo })
    }
  }, [exibido, tipo, saiu, inscrever])
  const anuncio = tipo && anuncios[tipo]
  const mesa = useMemo(() => coordenar ? { inscrever, vez, inicial, rota } : null, [coordenar, inscrever, vez, inicial, rota])
  return <Contexto.Provider value={mesa}>
    {children}
    {coordenar && !inicial && <span className="sr-only" aria-live="polite" aria-atomic="true">
      {anuncio && <UiLabel>{anuncio}</UiLabel>}
    </span>}
  </Contexto.Provider>
}
