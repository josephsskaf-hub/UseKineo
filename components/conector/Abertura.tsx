'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { capaZero, videoZero } from '@/lib/home/homeZeroCenas'
import { celular, useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { Adiciona, useAssistente } from './Assistente'
import { ABERTURA } from './pedidos'

// A conversa vira filme: o pedido se escreve, três cenas acendem, elas se abrem e viram o filme em tela cheia.
type Fase = 'pede' | 'cenas' | 'filme' | 'sai'
const LETRA = 24, CENA = 430, TOCA = 6400

/** Sem `texto`, é a abertura da página do conector. O guia usa a mesma abertura com o título e a resposta dele, e só o botão do Claude. */
export default function Abertura({ texto }: { texto?: { titulo: readonly [string, string]; linha: string } }) {
  const { assistente } = useAssistente()
  const raiz = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const naTela = useEmCena(raiz)
  const movimento = useMovimento()
  const [montada, setMontada] = useState(false)
  const [vez, setVez] = useState(0)
  const [fase, setFase] = useState<Fase>('filme')
  const [letras, setLetras] = useState<number>(ABERTURA[0].pedido.length)
  const [acesas, setAcesas] = useState(3)
  const [parado, setParado] = useState(false)
  const [visto, setVisto] = useState(false)
  const [arquivo, setArquivo] = useState('')
  const atual = ABERTURA[vez], pedido = atual.pedido

  useEffect(() => { setMontada(true) }, [])
  useEffect(() => { raiz.current?.closest<HTMLElement>('.cnx')?.style.setProperty('--luz', atual.cor) }, [atual.cor])
  useEffect(() => {
    if (!movimento || parado) { setFase('filme'); setLetras(pedido.length); setAcesas(3); return }
    if (!naTela) return
    const relogios: ReturnType<typeof setTimeout>[] = []
    const em = (ms: number, faz: () => void) => { relogios.push(setTimeout(faz, ms)) }
    setFase('pede'); setLetras(0); setAcesas(0); setVisto(false)
    setArquivo(videoZero(atual.filme, celular()))
    for (let i = 1; i <= pedido.length; i++) em(300 + i * LETRA, () => setLetras(i))
    const escrito = 300 + pedido.length * LETRA + 260
    em(escrito, () => setFase('cenas'))
    for (let i = 1; i <= 3; i++) em(escrito + i * CENA, () => setAcesas(i))
    const abre = escrito + 3 * CENA + 620
    em(abre, () => setFase('filme'))
    em(abre + 1500, () => { new Image().src = capaZero(ABERTURA[(vez + 1) % ABERTURA.length].filme, celular()) })
    em(abre + TOCA, () => setFase('sai'))
    em(abre + TOCA + 700, () => setVez(v => (v + 1) % ABERTURA.length))
    return () => relogios.forEach(clearTimeout)
  }, [vez, movimento, naTela, parado, pedido, atual.filme])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (fase === 'filme' && movimento && naTela && !parado) void v.play().catch(() => {})
    else if (fase !== 'sai') v.pause()
  }, [fase, movimento, naTela, parado, arquivo])

  return <section ref={raiz} className="cnx-abre" data-fase={fase} data-toca={montada && movimento && !parado ? '' : undefined} data-espera={montada ? undefined : ''} aria-labelledby="cnx-titulo"
    style={{ '--foco': atual.foco, '--foco-p': atual.focoCelular } as CSSProperties}>
    <div className="cnx-filme" key={atual.filme} aria-hidden="true">
      {vez === 0 && <>
        <link rel="preload" as="image" href={capaZero(atual.filme, true)} media="(max-width: 860px)" fetchPriority="high" />
        <link rel="preload" as="image" href={capaZero(atual.filme)} media="(min-width: 860.02px)" fetchPriority="high" />
      </>}
      {[0, 1, 2, 3].map(i => <picture key={i} className={!i ? 'cnx-longe' : acesas >= i ? 'acesa' : ''}>
        <source media="(max-width: 860px)" srcSet={capaZero(atual.filme, true)} width={720} height={1160} />
        {/* eslint-disable-next-line @next/next/no-img-element -- capa no tamanho certo para cada tela */}
        <img src={capaZero(atual.filme)} width={1920} height={1080} alt="" decoding="async" fetchPriority={!vez && !i ? 'high' : 'auto'} />
      </picture>)}
      {arquivo && movimento && <video ref={video} className={visto ? 'visto' : ''} src={arquivo} width={1920} height={1080} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => setVisto(true)} />}
    </div>
    <div className="cnx-sombra" aria-hidden="true" />
    <div className="cnx-conversa" aria-hidden="true">
      <p className="cnx-pede">{pedido.slice(0, letras)}{letras < pedido.length && <b />}<i>{pedido.slice(letras)}</i></p>
      <p className="cnx-responde"><span>{fase === 'filme' || fase === 'sai' ? 'Your film is ready.' : 'On it. This takes a few minutes.'}</span></p>
    </div>
    <div className="cnx-chamada">
      <h1 id="cnx-titulo"><span>{texto ? texto.titulo[0] : 'Ask for a film.'}</span> <span>{texto ? texto.titulo[1] : 'Kineo makes it.'}</span></h1>
      <p>{texto ? texto.linha : 'Tell Claude or ChatGPT what it is about. The film is made in your Kineo account, with your credits.'}</p>
      <div className="cnx-botoes">
        <Adiciona a="claude" forte={Boolean(texto) || assistente === 'claude'} lugar={texto ? 'guide_hero' : 'hero'} />
        {texto ? <a className="cnx-vidro" href="#steps">See the steps</a> : <Adiciona a="chatgpt" forte={assistente === 'chatgpt'} lugar="hero" />}
      </div>
    </div>
    {movimento && <button type="button" className="cnx-pausa" aria-label={parado ? 'Play the opening' : 'Pause the opening'} onClick={() => setParado(!parado)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={parado ? 'M8 5v14l11-7z' : 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'} /></svg>
    </button>}
  </section>
}
