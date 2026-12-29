'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { useAccountActor } from './AccountActorContext'

const telas = new Set(['/library', '/create/film', '/create/cartoon', '/pricing', '/account',
  '/studio/film-ready', '/studio/create', '/generate'])

// Recibos e ações de cobrança são obrigatórios. As outras peças só montam
// seu conteúdo e medem a impressão depois de ganhar a vez.
const ordem = [
  'dinheiro', 'entrega', 'andamento', 'render', 'retorno', 'pilula', 'completo',
  'episodio', 'retomada', 'ideia', 'previa', 'regiao', 'teste', 'gratis', 'chatgpt', 'anual', 'convite',
] as const
type Tipo = typeof ordem[number]
type Pedido = { tipo: Tipo; espera: boolean }
type Token = object
type Mesa = {
  inscrever: (id: Token, pedido: Pedido) => () => void
  vez?: Token
}
const Contexto = createContext<Mesa | null>(null)

export function useTelaCoordenada() {
  return useContext(Contexto) !== null
}

// A reserva impede uma impressão falsa enquanto uma fonte prioritária responde.
// Cada inscrição tem identidade própria, inclusive quando há dois cartões do mesmo tipo.
export function useMensagem(tipo: Tipo, estado: boolean | 'aguarde') {
  const mesa = useContext(Contexto)
  const inscrever = mesa?.inscrever
  const id = useRef<Token>({}).current
  useEffect(() => {
    if (inscrever && estado) return inscrever(id, { tipo, espera: estado === 'aguarde' })
  }, [inscrever, id, tipo, estado])
  return estado === true && (!mesa || tipo === 'dinheiro' || mesa.vez === id)
}

export function Mensagem({ tipo, children }: { tipo: Tipo; children: ReactNode }) {
  return useMensagem(tipo, true) ? <>{children}</> : null
}

// sessionStorage cobre recarga e navegação. A trava e a marca de atividade
// cobrem duas abas da mesma conta. Sem armazenamento não arriscar propaganda.
const intervalo = 30 * 60_000
async function reservarVisita(chave: string, vigente: () => boolean) {
  function reservar() {
    if (!vigente() || document.hidden) return false
    const agora = Date.now()
    const anterior = Number(localStorage.getItem(chave))
    const ocupada = sessionStorage.getItem(chave) === '1' || agora - anterior < intervalo
    localStorage.setItem(chave, String(agora))
    sessionStorage.setItem(chave, '1')
    return !ocupada
  }
  try {
    if (!navigator.locks) return false
    return await navigator.locks.request(chave, reservar)
  } catch { return false }
}

export default function Maestro({ children }: { children: ReactNode }) {
  const rota = usePathname()
  const conta = useAccountActor()
  const coordenar = telas.has(rota.replace(/\/$/, ''))
  const [pedidos, atualizar] = useState(new Map<Token, Pedido>())
  const inscrever = useCallback((id: Token, pedido: Pedido) => {
    atualizar(antes => new Map(antes).set(id, pedido))
    return () => atualizar(antes => {
      const depois = new Map(antes)
      depois.delete(id)
      return depois
    })
  }, [rota, conta])

  const primeiro = Array.from(pedidos).sort(([, a], [, b]) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo))[0]
  const candidato = primeiro && !primeiro[1].espera && conta !== undefined ? primeiro[0] : undefined
  const simples = primeiro && ordem.indexOf(primeiro[1].tipo) >= ordem.indexOf('teste')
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
    // Aguarda a inscrição dos filhos que só montam depois da leitura da sessão.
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
  const mesa = useMemo(() => coordenar ? { inscrever, vez } : null, [coordenar, inscrever, vez])
  return <Contexto.Provider value={mesa}>{children}</Contexto.Provider>
}

