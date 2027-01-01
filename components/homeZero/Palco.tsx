'use client'

import { SCRIPT_LABEL } from '@/components/seo/ScriptEntry'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode, type RefObject } from 'react'
import { CENAS_ZERO, capaZero, exemploDaCena, miniZero, videoZero, type CenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { campoDaAba, ideiaDaAba } from '@/lib/create/ideiaDaAba2512'
import { SHOWCASE_FREE_FILM_LINE, type ShowcaseExample, type ShowcaseKind } from '@/lib/home/twoDoorsShowcase'
import LinhaDeJaneiro from '@/components/growth/LinhaDeJaneiro'
import { celular, useEmCena, useMovimento } from './emCena'

const doTipo = (lista: readonly CenaZero[], tipo: ShowcaseKind) => lista.filter(c => c.tipo === tipo)
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

const comecaEm = (cenas: CenaZero[], nome?: string) => { const i = cenas.findIndex(c => c.nome === nome); return i > 0 ? [...cenas.slice(i), ...cenas.slice(0, i)] : cenas }

type Papel = 'atual' | 'sai' | 'espera'

/** Uma cena. Só a atual toca; a que espera fica escondida, com o arquivo chegando. A escolhida avisa quando a imagem está pronta. */
function Capa({ cena, papel, toca, primeira, escolhida, aoChegar, aoTocar }: { cena: CenaZero; papel: Papel; toca: boolean; primeira: boolean; escolhida: boolean; aoChegar: (cena: CenaZero) => void; aoTocar: (nome: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const imagem = useRef<HTMLImageElement>(null)
  function chegou() {
    const img = imagem.current
    if (!escolhida || papel === 'atual' || !img?.complete || !img.naturalWidth) return
    // Só entra depois de aberta por inteiro na memória: nem um quadro de tela vazia.
    const entra = () => aoChegar(cena)
    if (img.decode) void img.decode().then(entra, entra)
    else entra()
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a imagem que já estava guardada não avisa de novo
  useEffect(chegou, [escolhida, papel])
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
    {/* KINEO-HOME-RAPIDA-2512 — a foto grande é pedida já na primeira linha da página, só no tamanho da tela da pessoa */}
    {primeira && <><link rel="preload" as="image" href={capaZero(cena.nome, true)} media="(max-width: 860px)" fetchPriority="high" /><link rel="preload" as="image" href={capaZero(cena.nome)} media="(min-width: 860.02px)" fetchPriority="high" /></>}
    <picture>
      <source media="(max-width: 860px)" srcSet={capaZero(cena.nome, true)} width={720} height={1160} />
      {/* eslint-disable-next-line @next/next/no-img-element -- capa já no tamanho certo para cada tela */}
      <img ref={imagem} src={capaZero(cena.nome)} width={1920} height={1080} alt="" decoding="async" onLoad={chegou} fetchPriority={primeira ? 'high' : escolhida ? 'auto' : 'low'} />
    </picture>
    {arquivo && <video ref={video} className={visto ? 'visto' : ''} src={arquivo} width={1920} height={1080} muted loop playsInline preload="auto" tabIndex={-1} onPlaying={() => { setVisto(true); aoTocar(cena.nome) }} />}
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
  return <span key={texto ? 'texto' : n} className={apagada ? 'hz-exemplo apagada' : 'hz-exemplo'} aria-hidden="true">
    {texto ? <i>{texto + '\u200b'}</i> : <>{frase.slice(0, n)}<i>{frase.slice(n)}</i></>}
  </span>
}

const tamanho = (n: number) => n > 420 ? .3 : n > 180 ? .42 : n > 90 ? .62 : n > 56 ? .84 : 1

/** O que muda quando a abertura é a de uma página de busca, com o título, a caixa e o envio que a página já tinha. */
export type PaginaDoPalco = {
  /** O título visível e a resposta em uma frase, dentro do vidro. */
  topo: ReactNode
  beforeIdea?: ReactNode
  visibleLabel?: boolean
  earlyInput?: ReactNode
  submitLabel?: string
  tituloId: string
  campoId: string
  /** Endereço (#) que a página já usava para a caixa. */
  ancora?: string
  rotulo: string
  /** Nome do campo no envio comum do navegador. Sem nome, o campo não vai no endereço. */
  nome?: string
  exige?: boolean
  acao?: string
  aoEnviar: (event: FormEvent<HTMLFormElement>) => void
  escondidos?: ReactNode
  /** No modo roteiro pronto o campo não mostra a frase da cena. */
  dica?: string
  /** false: o botão leva a uma compra, e a linha do filme grátis não aparece ao lado dele. */
  gratis?: boolean
  /** A linha do custo dos episódios, embaixo da fita. */
  custo?: string
}

/** Uma ideia pronta no lugar de uma cena: cartas iguais, com o número e a frase. Os episódios podem dividir o mesmo fundo. */
export type EpisodioDoPalco = { frase: string; cena: CenaZero; imagem?: string }

export type CampoDoPalco = {
  idea: string
  changeIdea: (value: string, scene?: string, typed?: boolean) => void
  submit: () => void
  error: ReactNode
  box: RefObject<HTMLDivElement>
  controls: ReactNode
  script?: import('@/components/seo/ScriptEntry').ScriptControls
  pagina?: PaginaDoPalco
}

/** A primeira tela: as cenas que trocam sozinhas, as miniaturas, as abas e a caixa de vidro. Quem chama traz o texto e o envio.
 *  A home usa em Abertura.tsx; as páginas de busca, em components/seo/AberturaDaPagina.tsx. */
export function usePalco({ signedIn, play, tipoInicial = 'film', abre, fixed = false, episodios, donoDaHome, lista = CENAS_ZERO }: {
  signedIn: boolean
  /** Keep a ready-to-edit example stable until the reader chooses another. */
  fixed?: boolean
  donoDaHome?: string | null
  play: (item: ShowcaseExample, position: number, button: HTMLButtonElement) => void
  tipoInicial?: ShowcaseKind
  /** A cena que abre a tela, pelo nome; as outras da aba seguem na mesma ordem. Sem ela, a ordem é a da home. */
  abre?: string
  /** Só nas páginas que abrem com uma série: ocupa a aba inicial. */
  episodios?: readonly EpisodioDoPalco[]
  /** As cenas da tela, das duas abas. A home manda a dela (cenasDaHome). */
  lista?: readonly CenaZero[]
}) {
  const t = useTextoZero()
  const raiz = useRef<HTMLElement>(null)
  const naTela = useEmCena(raiz)
  const movimento = useMovimento()
  const [tipo, setTipo] = useState<ShowcaseKind>(tipoInicial)
  const [vez, setVez] = useState(0)
  const [manual, setParado] = useState(false)
  const [pausado, setPausado] = useState(false)
  const parado = fixed || manual || pausado
  const home = donoDaHome !== undefined
  // O fim da animação pode chegar antes do redesenho. Só a pausa do ponteiro é reversível.
  const pausa = useRef<'caixa' | 'fim' | null>(null)
  function pausaHome(motivo: typeof pausa.current) {
    if (pausa.current === 'fim') return
    pausa.current = motivo
    setPausado(motivo !== null)
  }
  // Restore the selection and text in the same paint. A known scene identifies
  // both the tab and its cast. Older drafts only have the example sentence.
  const [guardada, setGuardada] = useState<{ texto: string; scene?: unknown } | null>(null)
  useBeforePaint(() => {
    if (donoDaHome === undefined) return
    const draft = ideiaDaAba(donoDaHome)
    if (!draft) { setGuardada(null); return }
    const scene = draft.tela === 'home' ? (draft.ajustes as { scene?: unknown } | undefined)?.scene
      : draft.tela === 'cartoon' || draft.tela === 'film' ? campoDaAba(donoDaHome, 'home-scene', '') : undefined
    setGuardada({ texto: draft.texto, scene })
  }, [donoDaHome])
  const savedScene = guardada?.scene
  const salva = guardada && (lista.find(c => c.nome === savedScene) ??
    lista.find(c => c.frase === guardada.texto || t(c.frase) === guardada.texto))
  useBeforePaint(() => {
    if (!salva) return
    setTipo(salva.tipo)
    setVez(doTipo(lista, salva.tipo).indexOf(salva))
    setParado(true)
    setGuardada(null)
  }, [salva, lista])
  useEffect(() => {
    if (donoDaHome === undefined) return
    const parar = () => pausaHome('fim')
    window.addEventListener('touchstart', parar, { passive: true, capture: true })
    window.addEventListener('scroll', parar, { passive: true, capture: true })
    return () => {
      window.removeEventListener('touchstart', parar, true)
      window.removeEventListener('scroll', parar, true)
    }
  }, [donoDaHome])
  const [foco, setFoco] = useState(false)
  const [saindo, setSaindo] = useState<CenaZero | null>(null)
  // A cena que está na tela. A escolhida só toma o lugar dela com a imagem pronta: até lá, a última fica.
  const daAba = (qual: ShowcaseKind): readonly CenaZero[] => episodios && qual === tipoInicial ? episodios.map(e => e.cena) : comecaEm(doTipo(lista, qual), abre)
  const inicial = daAba(tipoInicial)[0]
  const [naFrente, setNaFrente] = useState<CenaZero>(inicial)
  const [tocou, setTocou] = useState('')
  const [pagina, setPagina] = useState(false)
  const serie = tipo === tipoInicial ? episodios : undefined
  const cenas = daAba(tipo)
  const cena = cenas[vez]
  const frase = serie ? serie[vez].frase : t(cena.frase)
  const ativo = exemploDaCena(cena, frase)

  function mostra(novoTipo: ShowcaseKind, i: number) {
    if (novoTipo === tipo && i === vez) return
    setTipo(novoTipo)
    setVez(i)
  }
  const agora = useRef({ cena, naFrente, movimento })
  agora.current = { cena, naFrente, movimento }
  function chegou(nova: CenaZero) {
    const a = agora.current
    if (nova !== a.cena || nova === a.naFrente) return
    setSaindo(a.movimento ? a.naFrente : null)
    setNaFrente(nova)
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
  function avanca() {
    if (home && (pausa.current || parado || !movimento || !naTela)) return
    if (home && vez === cenas.length - 1) pausaHome('fim')
    mostra(tipo, (vez + 1) % cenas.length)
  }
  useEffect(() => {
    if (!movimento || parado || !naTela) return
    const espera = setTimeout(() => { new Image().src = capaZero(seguinte, celular()) }, 3200)
    return () => clearTimeout(espera)
  }, [seguinte, movimento, parado, naTela])

  // O próximo filme só entra na fila quando o atual já toca, e só se a tela ainda troca sozinha.
  const espera = movimento && !parado && naTela && tocou === cena.nome && proxima.pronto && proxima !== saindo && proxima !== naFrente ? proxima : null
  const pilha: [CenaZero, Papel][] = [[naFrente, 'atual']]
  for (const [c, papel] of [[saindo, 'sai'], [cena, 'espera'], [espera, 'espera']] as const) if (c && !pilha.some(([p]) => p === c)) pilha.push([c, papel])
  const [carregou, setCarregou] = useState(false)
  useEffect(() => setCarregou(true), [])
  const gratis = (daPagina?: PaginaDoPalco) => daPagina?.gratis !== false && SHOWCASE_FREE_FILM_LINE ? <p className="hz-gratis" data-home-free="">{t(SHOWCASE_FREE_FILM_LINE)}</p> : null
  const desenha = ({ idea, changeIdea, submit, error, box, controls, script, pagina: daPagina }: CampoDoPalco): ReactNode => (
    <section ref={raiz} className="hz-abre" data-kind={cena.tipo} data-id={cena.nome} aria-labelledby={daPagina?.tituloId ?? 'hz-titulo'}>
      {pilha.map(([c, papel]) => <Capa key={c.nome} cena={c} papel={papel} primeira={c === inicial} escolhida={c === cena} aoChegar={chegou} toca={movimento && naTela && pagina} aoTocar={setTocou} />)}
      <div className="hz-sombra" aria-hidden="true" />
      {!daPagina && <h1 className="hz-leitor" id="hz-titulo">{t('Kineo AI Video Generator: turn an idea or script into a narrated AI film')}</h1>}
      <div className="hz-ideia" id={daPagina?.ancora} tabIndex={fixed ? -1 : undefined} data-home-idea-box={daPagina ? undefined : ''} ref={box}
        onPointerEnter={home ? () => pausaHome('caixa') : undefined} onPointerLeave={home ? () => pausaHome(null) : undefined}>
        {daPagina?.topo}
        <form id={daPagina?.submitLabel ? daPagina.campoId + '-form' : undefined} action={daPagina ? daPagina.acao : '/create/film'} method={daPagina && !daPagina.acao ? undefined : 'post'} encType={daPagina && !daPagina.acao ? undefined : 'multipart/form-data'} noValidate={!daPagina && carregou} onSubmit={daPagina?.aoEnviar ?? (e => { e.preventDefault(); submit() })}>
          {daPagina?.beforeIdea}
          {script !== undefined ? <label className="hz-script-label" htmlFor={daPagina?.campoId ?? 'edition-idea'}>{SCRIPT_LABEL}</label> : !daPagina?.visibleLabel && <label className="hz-leitor" htmlFor={daPagina?.campoId ?? 'edition-idea'}>{daPagina?.rotulo ?? t(cena.tipo === 'cartoon' ? 'Your cartoon idea' : 'Your film idea or script')}</label>}
          <div className="hz-campo" data-longo={idea.length > 420 ? '' : undefined} style={{ '--f': tamanho(idea.length) } as CSSProperties}>
            <Exemplo frase={script !== undefined ? 'Paste your narration here' : daPagina?.dica ?? frase} escreve={movimento} texto={idea} apagada={foco} />
            <textarea id={daPagina?.campoId ?? 'edition-idea'} name={daPagina ? daPagina.nome : 'prompt'} required={daPagina ? daPagina.exige : true} minLength={fixed ? 3 : undefined} rows={1} value={idea} placeholder={script !== undefined ? 'Paste your narration here' : t('Type your idea')} spellCheck={false} autoComplete="off"
              aria-describedby={error ? 'hz-erro' : undefined}
              onFocus={() => { setFoco(true); setParado(true) }} onBlur={() => setFoco(false)}
              onChange={e => { changeIdea(e.target.value, undefined, true); setParado(true) }}
              onKeyDown={e => { if (script === undefined && e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }} />
          </div>
          {daPagina?.earlyInput}
          {daPagina ? daPagina.escondidos : <>{/* PORTA-DA-HOME-2912 · quem aperta antes de a página carregar também chega ao editor com o texto */}
            <input type="hidden" name="intent_campaign" value="home_card" />
            {cena.tipo === 'cartoon' && <input type="hidden" name="look" value="animated3d" />}</>}
          {script?.options}
          {error && <p role="alert" id="hz-erro" className="hz-erro">{error}</p>}
          <div className="hz-linha">
            <button className="hz-vai" type="submit" disabled={script?.blocked} formAction={daPagina?.acao ? '/create/film' : undefined}>{daPagina?.submitLabel ?? t('Generate video')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
            {(!script || script.free) && !signedIn && (home || fixed ? <LinhaDeJaneiro lugar={home ? 'home' : 'answer_top'}>{gratis(daPagina)}</LinhaDeJaneiro> : gratis(daPagina))}
            {controls}
          </div>
        </form>
      </div>
      <div className="hz-escolhe">
        <div className="hz-abas" role="group" aria-label={t('Choose a scene')}>
          {(['film', 'cartoon'] as const).map(k => <button type="button" key={k} data-kind={k} aria-pressed={tipo === k} onClick={() => {
            if (k === tipo) return
            const keep = home && !!idea.trim()
            if (keep) changeIdea(idea, daAba(k)[0].nome)
            setParado(keep)
            mostra(k, 0)
          }}>{t(k === 'film' ? 'Realistic' : 'Cartoon')}</button>)}
          {cena.pronto && (!serie || serie[vez].frase === cena.frase) && <button type="button" className="hz-ver" data-showcase-play={cena.nome} aria-label={t('Watch') + ' · ' + frase} onClick={e => play(ativo, tipo === 'film' ? 1 : 2, e.currentTarget)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>{t('Watch')}</button>}
        </div>
        <div className={serie ? 'hz-fitas hz-serie' : 'hz-fitas'} data-anda={movimento && !parado && naTela ? '' : undefined}>
          {serie?.map((e, i) => <button type="button" key={e.frase} data-episode={i + 1} aria-pressed={fixed ? idea === e.frase : i === vez} onClick={() => { if (fixed) changeIdea(e.frase); setParado(true); mostra(tipo, i) }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- quadro leve e local do nosso filme */}
            {e.imagem && <img src={e.imagem} alt="" loading="lazy" decoding="async" />}
            <span><small>{fixed ? 'Idea' : 'Episode'} {i + 1}</small>{e.frase}</span>
            {!fixed && i === vez && <i aria-hidden="true" onAnimationEnd={() => mostra(tipo, (vez + 1) % cenas.length)} />}
          </button>)}
          {!serie && cenas.map((c, i) => <button type="button" key={c.nome} data-id={c.nome} aria-pressed={i === vez} aria-label={t(c.frase)} onClick={() => {
            if (fixed) changeIdea(t(c.frase))
            else if (home && idea.trim()) changeIdea(idea, c.nome)
            setParado(true)
            mostra(tipo, i)
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura leve e local */}
            <img src={miniZero(c.nome)} width={640} height={360} alt="" loading="lazy" decoding="async" fetchPriority="low" />
            {i === vez && <i aria-hidden="true" onAnimationEnd={avanca} />}
          </button>)}
        </div>
        {serie && daPagina?.custo && <p className="hz-custo">{daPagina.custo}</p>}
      </div>
    </section>
  )
  return { ativo, cena, frase, indice: vez, episodio: serie ? vez + 1 : undefined, desenha }
}
