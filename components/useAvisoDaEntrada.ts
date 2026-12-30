import { useEffect, useState, startTransition } from 'react'

// Estes avisos já devolviam null no servidor. Não criar uma fronteira de
// Suspense nem desmontar o aviso (e seu estado) a cada navegação do layout.
export function useAvisoDaEntrada<T>(pedir: () => Promise<T>, precisa: boolean) {
  const [modulo, guardar] = useState<T>()
  const [falhou, falha] = useState(false)
  useEffect(() => {
    if (!precisa || modulo) return
    let saiu = false
    function tentar() {
      limpar()
      falha(false)
      void pedir().then(valor => {
        if (!saiu) startTransition(() => guardar(() => valor))
      }, () => {
        if (saiu) return
        // pedidoLocal já repetiu a leitura. Liberar a fila e tentar na volta.
        falha(true)
        window.addEventListener('online', tentar)
        window.addEventListener('pageshow', tentar)
        window.addEventListener('focus', tentar)
      })
    }
    function limpar() {
      window.removeEventListener('online', tentar)
      window.removeEventListener('pageshow', tentar)
      window.removeEventListener('focus', tentar)
    }
    tentar()
    return () => { saiu = true; limpar() }
  }, [pedir, precisa, modulo])
  return { modulo, aguardando: precisa && !modulo && !falhou }
}
