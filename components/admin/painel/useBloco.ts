'use client'
// KINEO-ADMIN-NOVO-2312 — cada bloco da tela se lê sozinho. Falhou: fica o último número bom, com a hora dele, e tenta de novo.
import { useCallback, useEffect, useRef, useState } from 'react'
import { startVisiblePolling } from '@/lib/admin/visiblePolling'
import type { Blocos, NomeDoBloco } from '@/lib/admin/painel/leitura'
import type { Leitura } from '@/lib/admin/painel/ultimoBom'

const PRAZO_MS = 32_000 // um pouco acima do teto da rota
const GUARDA_MS = 3 * 86_400_000
const chave = (nome: string) => (['visitas', 'semanas', 'publico', 'antigas'].includes(nome) ? 'kineo:painel:2:' : 'kineo:painel:1:') + nome
export const SESSAO_ENCERRADA = 'kineo:painel-sessao'

// Só somas ficam no navegador. Lista de pessoas não é guardada.
const COM_PESSOAS: NomeDoBloco[] = ['pessoas', 'agora', 'ultimas', 'quemfez', 'temporadas', 'primeiros']
function guardado<T>(nome: NomeDoBloco): Leitura<T> | null {
  if (COM_PESSOAS.includes(nome)) return null
  try {
    const lido = JSON.parse(localStorage.getItem(chave(nome)) ?? 'null') as Leitura<T> | null
    return lido && lido.dados && Number.isFinite(lido.lidoEm) && Date.now() - lido.lidoEm < GUARDA_MS ? lido : null
  } catch { return null }
}
function guardar(nome: NomeDoBloco, leitura: unknown) {
  if (COM_PESSOAS.includes(nome)) return
  try { localStorage.setItem(chave(nome), JSON.stringify(leitura)) } catch { /* navegador sem espaço: segue sem guardar */ }
}
export function esquecerTudo() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('kineo:painel:')) localStorage.removeItem(k) } catch { /* sem acesso */ }
}

export type EstadoDoBloco<T> = { dados: T | null; lidoEm: number | null; falhou: boolean; tentar: () => void }

export function useBloco<B extends NomeDoBloco>(nome: B, cadaMs?: number): EstadoDoBloco<Blocos[B]> {
  const [leitura, setLeitura] = useState<Leitura<Blocos[B]> | null>(null)
  const [falhou, setFalhou] = useState(false)
  // Quem chega no meio de uma leitura espera a mesma: assim a falha dela também conta e a nova tentativa sai em 5 s.
  const lendo = useRef<Promise<void> | null>(null)
  const umaLeitura = useCallback(async () => {
    const corte = new AbortController(), prazo = window.setTimeout(() => corte.abort(), PRAZO_MS)
    try {
      const resposta = await fetch('/api/admin/painel/' + nome, { cache: 'no-store', signal: corte.signal })
      if (resposta.status === 401 || resposta.status === 403) {
        esquecerTudo(); setLeitura(null); window.dispatchEvent(new Event(SESSAO_ENCERRADA))
        return
      }
      if (!resposta.ok) throw new Error('Bloco sem leitura')
      const nova = await resposta.json() as Leitura<Blocos[B]>
      if (!nova?.dados || !Number.isFinite(nova.lidoEm)) throw new Error('Leitura incompleta')
      // Uma cópia antiga do servidor não substitui uma leitura mais nova desta aba.
      setLeitura(atual => (atual && atual.lidoEm > nova.lidoEm ? atual : nova))
      setFalhou(nova.atrasado)
      if (!nova.atrasado) guardar(nome, nova)
    } catch (erro) {
      setFalhou(true)
      throw erro
    } finally {
      window.clearTimeout(prazo)
    }
  }, [nome])
  const ler = useCallback((): Promise<void> => {
    lendo.current ??= umaLeitura().finally(() => { lendo.current = null })
    return lendo.current
  }, [umaLeitura])
  useEffect(() => {
    setLeitura(atual => atual ?? guardado<Blocos[B]>(nome))
    return startVisiblePolling(ler, 60_000, { firstFailureRetryMs: 5_000, everyMs: cadaMs })
  }, [ler, nome, cadaMs])
  const tentar = useCallback(() => { void ler().catch(() => undefined) }, [ler])
  return { dados: leitura?.dados ?? null, lidoEm: leitura?.lidoEm ?? null, falhou, tentar }
}
