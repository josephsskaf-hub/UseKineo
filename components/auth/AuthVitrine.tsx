'use client'

// O filme atrás do login: as cenas da home passando, com a barra de tempo. A capa vem antes; só o vídeo da vez carrega, e o
// seguinte se prepara perto da troca. Aba escondida pausa. Movimento reduzido ou economia de dados: só a capa.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { celular, useMovimento } from '@/components/homeZero/emCena'
import { TEMPO_DA_CENA, cenasDaEntrada, estadoDaBarra, origemDaEntrada, proximoSlide } from '@/lib/authVitrine'
import { temFilmeDeVisitante } from '@/lib/create/publicEditor'
import { capaZero, videoZero, type CenaZero } from '@/lib/home/homeZeroCenas'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { temCartoonDeVisitante } from '@/lib/kidsCartoon/cartoonReturnDraft'

/** Só o que o login já recebe: o destino, a página de onde abriu (com a aba Cartoon da home) e o rascunho guardado. */
function origemDaqui(destino?: string) {
  const busca = new URLSearchParams(window.location.search)
  const aqui = window.location.pathname
  let pagina: string | null = aqui
  if (/^\/(login|signup)\/?$/.test(aqui)) {
    try {
      const veio = new URL(document.referrer)
      pagina = veio.origin === window.location.origin ? veio.pathname : null
    } catch { pagina = null }
  } else if (document.querySelector('.hz-abre')?.getAttribute('data-kind') === 'cartoon') pagina = '/create/cartoon'
  return origemDaEntrada({
    destino: destino ?? busca.get('redirect') ?? busca.get('next') ?? (busca.get('prompt') ? '/studio/create' : null),
    pagina,
    rascunho: temCartoonDeVisitante() ? 'cartoon' : temFilmeDeVisitante() ? 'film' : null,
  })
}

type Papel = 'atual' | 'sai' | 'espera'

function Cena({ cena, papel, escolhida, toca, prepara, aoChegar }: {
  cena: CenaZero; papel: Papel; escolhida: boolean; toca: boolean; prepara: boolean; aoChegar: (cena: CenaZero) => void
}) {
  const imagem = useRef<HTMLImageElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [arquivo, setArquivo] = useState('')
  const [visto, setVisto] = useState(false)
  const carrega = cena.pronto && (prepara || (toca && papel === 'atual'))
  useEffect(() => { if (carrega) setArquivo(a => a || videoZero(cena.nome, celular())) }, [carrega, cena.nome])
  // A cena só entra com a imagem pronta: até lá a anterior fica.
  function chegou() {
    const img = imagem.current
    if (escolhida && papel !== 'atual' && img?.complete && img.naturalWidth) aoChegar(cena)
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a imagem que já estava guardada não avisa de novo
  useEffect(chegou, [escolhida, papel])
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (!toca || papel !== 'atual') v.pause()
    else if (!v.ended) void v.play().catch(() => {})
  }, [toca, papel, arquivo])
  return (
    <div className={'ap-cena ' + papel} style={{ '--foco': cena.foco, '--foco-p': cena.focoCelular } as CSSProperties}>
      <picture>
        <source media="(max-width: 860px)" srcSet={capaZero(cena.nome, true)} />
        {/* eslint-disable-next-line @next/next/no-img-element -- capa já no tamanho certo para cada tela */}
        <img ref={imagem} src={capaZero(cena.nome)} alt="" decoding="async" onLoad={chegou} />
      </picture>
      {arquivo && <video ref={video} src={arquivo} className={visto ? 'visto' : undefined} muted playsInline preload="auto" tabIndex={-1} onPlaying={() => setVisto(true)} />}
    </div>
  )
}

export default function AuthVitrine({ destino, personagem }: { destino?: string; personagem?: string }) {
  const t = useTextoZero()
  const raiz = useRef<HTMLDivElement>(null)
  const movimento = useMovimento()
  // A origem só existe no navegador. Antes dela a tela fica escura, com o formulário já no lugar.
  const [cenas, setCenas] = useState<readonly CenaZero[]>([])
  const [vez, setVez] = useState(0)
  const [frente, setFrente] = useState<CenaZero | null>(null)
  const [saindo, setSaindo] = useState<CenaZero | null>(null)
  const [perto, setPerto] = useState(-1)
  const [paused, pause] = useState(false)
  const [escondida, setEscondida] = useState(false)
  const [pagina, setPagina] = useState(false)
  const cena: CenaZero | undefined = cenas[vez]
  const anda = movimento && !paused && !escondida
  const naTela = !!cena && frente === cena

  // eslint-disable-next-line react-hooks/exhaustive-deps -- a origem é a do momento em que a tela abriu
  useEffect(() => { setCenas(cenasDaEntrada(origemDaqui(destino))) }, [])
  // Quem volta a um cartoon começa pela cena do próprio personagem, quando ela existe.
  useEffect(() => {
    const dele = personagem ? cenas.findIndex(c => c.personagem === personagem) : -1
    if (dele >= 0) setVez(dele)
  }, [personagem, cenas])
  useEffect(() => {
    const ler = () => setEscondida(document.hidden)
    ler()
    document.addEventListener('visibilitychange', ler)
    return () => document.removeEventListener('visibilitychange', ler)
  }, [])
  // O vídeo só começa a baixar depois que a página carregou.
  useEffect(() => {
    if (document.readyState === 'complete') { setPagina(true); return }
    const pronta = () => setPagina(true)
    window.addEventListener('load', pronta)
    return () => window.removeEventListener('load', pronta)
  }, [])
  useEffect(() => {
    if (cena) raiz.current?.closest<HTMLElement>('.ap')?.style.setProperty('--ap-luz', cena.cor)
  }, [cena])
  useEffect(() => {
    if (!saindo) return
    const fim = setTimeout(() => setSaindo(null), 1000)
    return () => clearTimeout(fim)
  }, [saindo])
  useEffect(() => {
    if (!anda || !naTela) return
    const espera = setTimeout(() => setPerto(proximoSlide(vez, cenas.length)), TEMPO_DA_CENA * 0.55)
    return () => clearTimeout(espera)
  }, [anda, naTela, vez, cenas.length])

  function chegou(nova: CenaZero) {
    setSaindo(movimento ? frente : null)
    setFrente(nova)
  }

  const seguinte = perto === proximoSlide(vez, cenas.length) && perto !== vez ? cenas[perto] : undefined
  const pilha: [CenaZero, Papel][] = []
  for (const [c, papel] of [[frente, 'atual'], [saindo, 'sai'], [cena, 'espera'], [seguinte, 'espera']] as const) {
    if (c && !pilha.some(([p]) => p === c)) pilha.push([c, papel])
  }
  return (
    <div ref={raiz} className="ap-palco">
      <div className="ap-preso">
        <div aria-hidden="true">
          {pilha.map(([c, papel]) => (
            <Cena key={c.nome} cena={c} papel={papel} escolhida={c === cena} toca={anda && pagina} prepara={anda && pagina && c === seguinte} aoChegar={chegou} />
          ))}
        </div>
        <div className="ap-sombra" aria-hidden="true" />
        {cena && (
          <div className="ap-cartaz">
            <small>{t('Made with Kineo')}</small>
            <p>{t(cena.frase)}</p>
            <div className="ap-tempo">
              {movimento && (
                <button type="button" className="ap-pausa" aria-label={paused ? t('Play the films') : t('Pause the films')} onClick={() => pause(p => !p)}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">{paused ? <path d="M3 1.5v11l9-5.5z" /> : <path d="M3 2h2.8v10H3zM8.2 2H11v10H8.2z" />}</svg>
                </button>
              )}
              <div className="ap-barras" role="group" aria-label={t('Choose a scene')}>
                {cenas.map((c, i) => {
                  const barra = estadoDaBarra(i, vez)
                  return (
                    <button key={c.nome} type="button" aria-label={t(c.frase)} aria-current={i === vez ? 'true' : undefined} onClick={() => setVez(i)}>
                      <span className={barra}>
                        <i
                          key={i === vez ? 'vez-' + naTela : 'parada'}
                          style={barra === 'enchendo' && movimento ? { animation: `ap-enche ${TEMPO_DA_CENA}ms linear both`, animationPlayState: anda && naTela ? 'running' : 'paused' } : undefined}
                          onAnimationEnd={() => { if (i === vez) setVez(proximoSlide(vez, cenas.length)) }}
                        />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
