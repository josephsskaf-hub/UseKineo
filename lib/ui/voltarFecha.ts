'use client'

// VOLTAR-FECHA-2812 — o "voltar" do navegador ou do aparelho fecha a camada aberta por cima da página, e mais nada. É o jeito da sala do filme na Library (components/library/SalaDoFilme.tsx), para as outras telas.
// Abrir põe uma volta a mais no histórico: o mesmo endereço, o mesmo estado do Next e uma marca. Fechar de outro modo (botão, Escape, ou a camada saiu sozinha) tira essa volta, e o próximo "voltar" leva aonde levaria antes.
import { useEffect, useRef } from 'react'

let abertas = 0, saindo: unknown

/** Sem camada aberta, a volta marcada não fica. A de outra página ninguém tira; e de cada uma se sai uma vez só: duas levariam a pessoa embora. */
function acerta() {
  const volta = window.history.state
  if (abertas || volta?.camada !== true || volta === saindo) return
  saindo = volta
  window.history.back()
}

/** Dentro da camada. `fecha` fecha a camada quando a pessoa volta. */
export function useVoltarFecha(fecha: () => void) {
  const agora = useRef(fecha)
  agora.current = fecha
  useEffect(() => {
    abertas++
    if (window.history.state?.camada !== true) window.history.pushState({ ...window.history.state, camada: true }, '')
    const voltou = () => agora.current()
    window.addEventListener('popstate', voltou)
    // Um instante depois: em desenvolvimento o React desfaz e refaz o efeito com a camada aberta.
    return () => { abertas--; window.removeEventListener('popstate', voltou); setTimeout(acerta) }
  }, [])
}

/** Na página em que a camada abre: recarregou com ela aberta, ou avançou de novo até ela, e a volta marcada também sai. */
export function useSemVoltaSobrando() {
  useEffect(() => {
    acerta()
    window.addEventListener('popstate', acerta)
    return () => window.removeEventListener('popstate', acerta)
  }, [])
}
