'use client'

import { Component, lazy, Suspense, useEffect, useState, type Attributes, type ComponentProps, type ComponentType, type CSSProperties } from 'react'
import { ouvir, pedidoLocal, preparar, proteger, repetir, type EstadoTabela } from '@/lib/ui/cargaLocal'

const frases: Record<string, string[]> = {
  en: ['Loading', 'Try again', 'Plans'],
  es: ['Cargando', 'Intentar de nuevo', 'Planes'],
  de: ['Wird geladen', 'Erneut versuchen', 'Tarife'],
  fr: ['Chargement', 'Réessayer', 'Forfaits'],
  it: ['Caricamento', 'Riprova', 'Piani'],
  ru: ['Загрузка', 'Повторить', 'Тарифы'],
  he: ['בטעינה', 'לנסות שוב', 'תוכניות'],
  nl: ['Laden', 'Opnieuw proberen', 'Abonnementen'],
  pl: ['Ładowanie', 'Spróbuj ponownie', 'Plany'],
}
const flutuante: CSSProperties = { position: 'fixed', bottom: '12vh', insetInlineEnd: 16, zIndex: 10000, background: '#202128', color: 'white', padding: '8px 14px', borderRadius: 14, fontSize: 14 }

function Aviso({ tentar, idioma, compra, janela }: { tentar?: () => void; idioma?: string; compra?: boolean; janela: boolean }) {
  const [mostrar, mudar] = useState(false)
  useEffect(() => {
    if (tentar) return
    const id = setTimeout(() => mudar(true), 180)
    return () => clearTimeout(id)
  }, [tentar])
  const [espera, deNovo, planos] = frases[idioma || (typeof document !== 'undefined' && document.documentElement.lang) || 'en'] ?? frases.en
  if (!tentar) return <span role="status" aria-live="polite" style={mostrar ? { ...flutuante, pointerEvents: 'none' } : undefined}>{mostrar && espera + '…'}</span>
  return <span role="alert" style={janela ? flutuante : undefined}>
    <button type="button" style={{ textDecoration: 'underline', padding: 6 }} onClick={tentar}>{deNovo}</button>
    {compra && (typeof location === 'undefined' || !/^\/pricing\/?$/.test(location.pathname)) &&
      <a style={{ textDecoration: 'underline', padding: 6 }} href="/pricing">{planos}</a>}
  </span>
}

export function AvisoIdioma({ idioma }: { idioma: string }) {
  const [estado, mostrar] = useState<EstadoTabela>(null)
  useEffect(() => ouvir(idioma, mostrar), [idioma])
  return estado ? <Aviso janela idioma={idioma} tentar={estado === 'erro' ? () => repetir(idioma) : undefined} /> : null
}

// O servidor resolve a peça no próprio render, sem mandar texto escondido à
// espera de JS. O navegador hidrata o mesmo limite de Suspense com import().
export default function dynamic<C extends ComponentType<any>>(fonte: () => Promise<C | { default: C }>, codigo: string, servidor?: () => ComponentType<any>) {
  const pedir = pedidoLocal(fonte)
  const criar = () => lazy<C>(async () => {
    const m = await pedir()
    return 'default' in m ? m : { default: m }
  })
  let inicial = criar()
  type P = NonNullable<ComponentProps<typeof inicial>>
  const janela = codigo === 'Ideias' || codigo === 'Recarga'
  return class Peca extends Component<P, { erro: boolean; Conteudo: ReturnType<typeof criar> }> {
    static preparar(retomar: () => void, alvo = codigo) {
      return preparar(pedir, alvo, retomar)
    }
    static getDerivedStateFromError() { return { erro: true } }
    state = { erro: false, Conteudo: inicial }
    private saiu = false
    componentDidMount() { this.saiu = false }
    componentWillUnmount() { this.saiu = true }
    componentDidCatch(erro: unknown) {
      // A próxima montagem também precisa de uma identidade limpa.
      inicial = criar()
      const { surface } = this.props as { surface?: string }
      void proteger(codigo, erro, () => !this.saiu && this.state.erro, janela ? surface ?? codigo : '')
    }
    render() {
      if (this.state.erro) return <Aviso janela={janela} compra={codigo !== 'Ideias'} tentar={() => this.setState({ erro: false, Conteudo: criar() })} />
      const Conteudo: ComponentType<P> = servidor ? servidor() : this.state.Conteudo
      return <Suspense fallback={<Aviso janela={janela} />}><Conteudo {...this.props as P & Attributes} /></Suspense>
    }
  }
}
