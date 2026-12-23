'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import HomeIdeaBox from '@/components/home/HomeIdeaBox'
import { CENAS_ZERO, capaZero, exemploDaCena, miniZero, videoZero, type CenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { SHOWCASE_FREE_FILM_LINE, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import { celular, useEmCena, useMovimento } from './emCena'

const doTipo = (tipo: ShowcaseKind) => CENAS_ZERO.filter(c => c.tipo === tipo)

type Papel = 'atual' | 'sai' | 'espera'

/** Uma cena. Só a atual toca; a que espera fica escondida, com o arquivo chegando. */
function Capa({ cena, papel, toca, primeira, aoTocar }: { cena: CenaZero; papel: Papel; toca: boolean; primeira: boolean; aoTocar: (nome: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  // O arquivo só é escolhido no navegador, e só quando a cena já tem vídeo: capa sem vídeo não pede nada.
  const [arquivo, setArquivo] = useState('')
  const [visto, setVisto] = useState(false)
  useEffect(() => { if (cena.pronto && toca) setArquivo(a => a || videoZero(cena.nome, celular())) }, [cena, toca])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (toca && papel === 'atual') void v.play().catch(() => {})
    else v.pause()
  }, [toca, papel, arquivo])
  return <div className={'hz-capa ' + papel} style={{ '--foco': cena.foco, '--foco-p': cena.focoCelular } as CSSProperties} aria-hidden="true">
    <picture>
      <source media="(max-width: 860px)" srcSet={capaZero(cena.nome, true)} />
      {/* eslint-disable-next-line @next/next/no-img-element -- capa já no tamanho certo para cada tela */}
      <img src={capaZero(cena.nome)} alt="" decoding="async" {...(primeira ? { fetchPriority: 'high' as const } : {})} />
    </picture>
    {arquivo && <video ref={video} className={visto ? 'visto' : ''} src={arquivo} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => { setVisto(true); aoTocar(cena.nome) }} />}
  </div>
}

/** A frase de exemplo atrás do campo. Também dá ao campo a altura certa, sem medir nada. */
function Exemplo({ frase, escreve, texto, apagada }: { frase: string; escreve: boolean; texto: string; apagada: boolean }) {
  const [n, setN] = useState(frase.length)
  const primeira = useRef(frase)
  useEffect(() => {
    if (!escreve || primeira.current === frase) { setN(frase.length); return }
    primeira.current = ''
    let i = 0
    setN(0)
    const relogio = setInterval(() => { i += 1; setN(i); if (i >= frase.length) clearInterval(relogio) }, 26)
    return () => clearInterval(relogio)
  }, [frase, escreve])
  return <span className={apagada ? 'hz-exemplo apagada' : 'hz-exemplo'} aria-hidden="true">
    {texto ? <i>{texto + '\u200b'}</i> : <>{frase.slice(0, n)}<i>{frase.slice(n)}</i></>}
  </span>
}

const tamanho = (n: number) => n > 420 ? .3 : n > 180 ? .42 : n > 90 ? .62 : n > 56 ? .84 : 1

export default function Abertura({ signedIn, openingOwner, play }: {
  signedIn: boolean
  openingOwner?: string | null
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
}) {
  const t = useTextoZero()
  const raiz = useRef<HTMLElement>(null)
  const naTela = useEmCena(raiz)
  const movimento = useMovimento()
  const [tipo, setTipo] = useState<ShowcaseKind>('film')
  const [vez, setVez] = useState(0)
  const [parado, setParado] = useState(false)
  const [foco, setFoco] = useState(false)
  const [saindo, setSaindo] = useState<CenaZero | null>(null)
  const [tocou, setTocou] = useState('')
  const [pagina, setPagina] = useState(false)
  const cenas = doTipo(tipo)
  const cena = cenas[vez]
  const frase = t(cena.frase)
  const ativo = exemploDaCena(cena, frase)

  function mostra(novoTipo: ShowcaseKind, i: number) {
    const nova = doTipo(novoTipo)[i]
    if (nova.nome === cena.nome) return
    setSaindo(movimento ? cena : null)
    setTipo(novoTipo)
    setVez(i)
  }
  useEffect(() => {
    if (!saindo) return
    const fim = setTimeout(() => setSaindo(null), 1050)
    return () => clearTimeout(fim)
  }, [saindo])
  // Uma luz só para a página: a da cena aberta. O Create do menu e os planos usam a mesma.
  useEffect(() => { raiz.current?.closest('main')?.style.setProperty('--hz-luz', cena.cor) }, [cena.cor])
  // O filme só começa a baixar depois que a página carregou: a capa e o texto vêm primeiro.
  useEffect(() => {
    if (document.readyState === 'complete') { setPagina(true); return }
    const pronta = () => setPagina(true)
    window.addEventListener('load', pronta)
    return () => window.removeEventListener('load', pronta)
  }, [])
  // A capa seguinte chega antes da troca, para o filme nunca cair sobre o vazio.
  const proxima = cenas[(vez + 1) % cenas.length], seguinte = proxima.nome
  useEffect(() => {
    if (!movimento || parado || !naTela) return
    const espera = setTimeout(() => { new Image().src = capaZero(seguinte, celular()) }, 3200)
    return () => clearTimeout(espera)
  }, [seguinte, movimento, parado, naTela])

  // O próximo filme só entra na fila quando o atual já toca, e só se a tela ainda troca sozinha.
  const espera = movimento && !parado && naTela && tocou === cena.nome && proxima.pronto && proxima !== saindo ? proxima : null
  const pilha: readonly [CenaZero, Papel][] = [[cena, 'atual'], ...(saindo ? [[saindo, 'sai'] as [CenaZero, Papel]] : []), ...(espera ? [[espera, 'espera'] as [CenaZero, Papel]] : [])]
  return <HomeIdeaBox signedIn={signedIn} openingOwner={openingOwner ?? null} stage={{ head: null, story: null, rail: null, active: ativo }} exampleIdea={frase}
    opening={({ idea, changeIdea, submit, error, box, controls }): ReactNode => (
      <section ref={raiz} className="hz-abre" data-kind={cena.tipo} data-id={cena.nome} aria-labelledby="hz-titulo">
        {pilha.map(([c, papel]) => <Capa key={c.nome} cena={c} papel={papel} primeira={c === CENAS_ZERO[0]} toca={movimento && naTela && pagina} aoTocar={setTocou} />)}
        <div className="hz-sombra" aria-hidden="true" />
        <h1 className="hz-leitor" id="hz-titulo">{t('Kineo AI Video Generator: turn an idea or script into a narrated AI film')}</h1>
        <div className="hz-ideia" data-home-idea-box="" ref={box}>
          <form onSubmit={e => { e.preventDefault(); submit() }}>
            <label className="hz-leitor" htmlFor="edition-idea">{t(cena.tipo === 'cartoon' ? 'Your cartoon idea' : 'Your film idea or script')}</label>
            <div className="hz-campo" style={{ '--f': tamanho(idea.length) } as CSSProperties}>
              <Exemplo frase={frase} escreve={movimento} texto={idea} apagada={foco} />
              <textarea id="edition-idea" rows={1} value={idea} placeholder={t('Type your idea')} spellCheck={false} autoComplete="off"
                aria-describedby={error ? 'hz-erro' : undefined}
                onFocus={() => { setFoco(true); setParado(true) }} onBlur={() => setFoco(false)}
                onChange={e => { changeIdea(e.target.value); setParado(true) }}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }} />
            </div>
            {error && <p role="alert" id="hz-erro" className="hz-erro">{error}</p>}
            <div className="hz-linha">
              <button className="hz-vai" type="submit">{t('Generate video')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
              {controls}
            </div>
            {!signedIn && SHOWCASE_FREE_FILM_LINE && <p className="hz-gratis" data-home-free="">{SHOWCASE_FREE_FILM_LINE}</p>}
          </form>
        </div>
        <div className="hz-escolhe">
          <div className="hz-abas" role="group" aria-label={t('Choose a scene')}>
            {(['film', 'cartoon'] as const).map(k => <button type="button" key={k} data-kind={k} aria-pressed={tipo === k} onClick={() => { if (k !== tipo) { setParado(false); mostra(k, 0) } }}>{t(k === 'film' ? 'Realistic' : 'Cartoon')}</button>)}
            {cena.pronto && <button type="button" className="hz-ver" data-showcase-play={cena.nome} aria-label={t('Watch') + ' · ' + frase} onClick={e => play(ativo, tipo === 'film' ? 1 : 2, e.currentTarget)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>{t('Watch')}</button>}
          </div>
          <div className="hz-fitas" data-anda={movimento && !parado && naTela ? '' : undefined}>
            {cenas.map((c, i) => <button type="button" key={c.nome} data-id={c.nome} aria-pressed={i === vez} aria-label={t(c.frase)} onClick={() => { setParado(true); mostra(tipo, i) }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura leve e local */}
              <img src={miniZero(c.nome)} alt="" decoding="async" />
              {i === vez && <i aria-hidden="true" onAnimationEnd={() => mostra(tipo, (vez + 1) % cenas.length)} />}
            </button>)}
          </div>
        </div>
      </section>
    )} />
}
