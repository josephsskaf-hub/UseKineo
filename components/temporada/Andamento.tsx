'use client'

// TEMPORADA-2612 (T2) — a temporada comprada: o episódio tocando, o que copiar para publicar, e em que pé estão os outros. Sem hora marcada: a tela diz o que já é verdade.
import { useEffect, useRef, useState } from 'react'
import { LugarDoAviso, Palco, Topo } from '@/components/fluxoA/Palco'
import { trackEvent } from '@/lib/analytics'
import { andando, lerPedidos, type EpisodioMeu, type EstadoDoEpisodio, type PedidoMeu } from '@/lib/temporada2612/andamento'
import { useTexto } from './texto'
import './temporada.css'

const NOME: Record<EstadoDoEpisodio, string> = { waiting: 'Next in line', filming: 'Filming', ready: 'Ready', remaking: 'Filming again', paused: 'On hold', stopped: 'Not filmed' }
/** O aviso da Stripe costuma chegar em segundos. O endereço da volta não prova que houve pagamento: enquanto o pedido não aparece, a tela não afirma nada. */
const NASCE_MS = 3_000, DESISTE_MS = 120_000, OLHA_MS = 30_000, PRAZO_MS = 15_000
/** Conexão que não responde conta como falha: sem isto a tela ficaria esperando para sempre. */
async function comPrazo<T>(pede: (sinal: AbortSignal) => Promise<T>): Promise<T> {
  const c = new AbortController(); let fim: ReturnType<typeof setTimeout> | undefined
  try { return await Promise.race([pede(c.signal), new Promise<never>((_, nao) => { fim = setTimeout(() => { c.abort(); nao(new Error('slow')) }, PRAZO_MS) })]) } finally { clearTimeout(fim) }
}

export default function Andamento({ pedido, sessao, fechada = false, outras = [] }: { pedido: string | null; sessao: string | null; /** A venda está fechada: nada aqui convida a escrever outra. */ fechada?: boolean; /** As temporadas pagas da pessoa, quando esta é a única tela que ela tem. */ outras?: readonly { id: string; nome: string; prontos: number; total: number }[] }) {
  const t = useTexto()
  const [p, setP] = useState<PedidoMeu | null>(null)
  const [fase, setFase] = useState<'procura' | 'achou' | 'demora' | 'nada'>('procura')
  const [qual, setQual] = useState<number | null>(null)
  // Temporada pronta não se pergunta de novo; pedir um refeito recomeça a acompanhar.
  const [rodada, setRodada] = useState(0)
  const vez = useRef(0)

  async function olhar(): Promise<PedidoMeu[] | null> {
    try { return await comPrazo(async signal => { const r = await fetch('/api/temporada/pedidos?' + (sessao ? 'sessao=' + encodeURIComponent(sessao) : 'pedido=' + encodeURIComponent(pedido ?? '')), { cache: 'no-store', signal }); return r.ok ? lerPedidos(await r.json()) : r.status === 404 ? [] : null }) } catch { return null }
  }
  /** A resposta do refeito pode se perder, e ele já estar valendo: antes de dizer que falhou, relê o pedido. */
  async function jaRefazendo(n: number): Promise<boolean> {
    const l = await olhar()
    if (!l?.[0]) return false
    setP(l[0])
    const sim = l[0].episodios.some(e => e.n === n && e.estado === 'remaking')
    if (sim) setRodada(x => x + 1)
    return sim
  }
  useEffect(() => {
    const minha = ++vez.current, comecou = Date.now()
    void (async () => {
      let achado: PedidoMeu | null = null
      for (;;) {
        const l = await olhar()
        if (minha !== vez.current) return
        if (l?.[0]) { achado = l[0]; setP(achado); setFase('achou'); if (sessao) window.history.replaceState(window.history.state, '', '/create/series?season=' + achado.id); if (!andando(achado)) return } else if (!achado) {
          // Pagou e o pedido ainda não nasceu: espera. Pedido que não existe: diz. Sem resposta: tenta de novo.
          if (!sessao && l) { setFase('nada'); return }
          if (Date.now() - comecou >= DESISTE_MS) { setFase('demora'); return }
        }
        await new Promise(ok => setTimeout(ok, achado ? OLHA_MS : NASCE_MS))
        if (minha !== vez.current) return
      }
    })()
    return () => { vez.current++ }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- olhar só depende do pedido e da sessão
  }, [pedido, sessao, rodada])

  const prontos = p?.episodios.filter(e => e.video) ?? [], aberto = p?.episodios.find(e => e.n === qual && e.video) ?? prontos[0] ?? null
  const trocar = (n: number, m: Partial<EpisodioMeu>, restam: number) => setP(x => x && { ...x, estado: 'active', restam, episodios: x.episodios.map(e => e.n === n ? { ...e, ...m } : restam > 0 ? e : { ...e, refaz: false }) })
  return <Palco tela="series" luz="#f6b86b" dados={{ 'data-temporada': 'andamento' }}>
    <Topo />
    {outras.length > 1 && <nav className="tp-compradas" aria-label={t('Your seasons')}><span>{t('Your seasons')}</span>{outras.map(o => <a key={o.id} href={'/create/series?season=' + o.id} aria-current={o.id === p?.id ? 'page' : undefined} dir="auto">{o.nome} <small>{o.prontos}/{o.total}</small></a>)}</nav>}
    {!p ? <section className="ta-vazio" role="status">
      <h1>{t(fase === 'procura' ? (sessao ? 'Checking your payment…' : 'Opening your season…') : fase === 'demora' ? 'We can’t see your season yet.' : 'We couldn’t find this season.')}</h1>
      {fase === 'demora' && <p>{t(sessao ? 'If you just paid, don’t pay again. Reload this page in a few minutes.' : 'Reload this page in a few minutes.')}</p>}
      {fase === 'nada' && <a className="tp-link" href="/create/series">{t(fechada ? 'Your seasons' : 'Write another season')}</a>}
    </section> : <>
      <section className="ta-filme">{aberto ? <video key={aberto.video} src={aberto.video!} poster={aberto.capa ?? undefined} controls playsInline preload="metadata" aria-label={aberto.titulo} /> : <div className="ta-espera"><span>{t('Your first episode shows up here.')}</span></div>}</section>
      <section className="ta-lado">
        <p className="tp-olho" role="status">{t('{n} of {total} episodes ready').replace('{n}', String(p.prontos)).replace('{total}', String(p.total))}</p>
        <h1 dir="auto">{p.nome}</h1>
        {aberto && <Episodio key={aberto.n + (aberto.video ?? '')} pedido={p.id} e={aberto} restam={p.restam} t={t} jaRefazendo={() => jaRefazendo(aberto.n)} aoRefazer={restam => { trocar(aberto.n, { estado: 'remaking', refaz: false }, restam); setRodada(x => x + 1) }} />}
        {p.estado === 'stopped' ? <p className="tp-nota">{t('Filming stopped because the payment was returned or disputed. Your ready episodes stay here.')}</p> : p.estado === 'paused' ? <p className="tp-nota">{t('This season is on hold while we check it. Your episodes stay here.')}</p> : andando(p) && <p className="tp-nota">{t('Up to two episodes at a time. You can leave and come back.')}</p>}
        <ol className="ta-lista" role="list">{p.episodios.map(e => <li key={e.n}><button type="button" disabled={!e.video} aria-pressed={e.n === aberto?.n} data-estado={e.estado} onClick={() => { setQual(e.n); void trackEvent('season_episode_opened', { episode: e.n }) }}>
          <b>{e.n}</b><span dir="auto">{e.titulo}<small>{t(NOME[e.estado])}</small></span></button></li>)}</ol>
        <LugarDoAviso />
      </section>
    </>}
  </Palco>
}

function Episodio({ pedido, e, restam, t, jaRefazendo, aoRefazer }: { pedido: string; e: EpisodioMeu; restam: number; t: (en: string) => string; jaRefazendo: () => Promise<boolean>; aoRefazer: (restam: number) => void }) {
  const [copiou, setCopiou] = useState<'legenda' | 'tags' | 'titulo' | null>(null), [pergunta, setPergunta] = useState(false), [mandando, setMandando] = useState(false), [erro, setErro] = useState<string | null>(null)
  const copiar = async (o: 'legenda' | 'tags' | 'titulo', texto: string) => { try { await navigator.clipboard.writeText(texto); setCopiou(o) } catch { setCopiou(null) } }
  async function refazer() {
    if (mandando) return
    setMandando(true); setErro(null)
    let frase: string | null = 'It didn’t work this time. Try again.'
    try {
      const [ok, d] = await comPrazo(async signal => { const r = await fetch('/api/temporada/refazer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pedido, episodio: e.n }), signal }); return [r.ok, await r.json().catch(() => null) as { restam?: unknown; reason?: string } | null] as const })
      if (ok && Number.isInteger(d?.restam)) { frase = null; void trackEvent('season_remake_asked', { episode: e.n }); aoRefazer(d!.restam as number) } else if (d?.reason === 'none_left') frase = 'No free retakes left.'
    } catch { /* sem resposta: o pedido diz o que valeu */ }
    if (frase && await jaRefazendo()) frase = null
    setErro(frase); setMandando(false); setPergunta(false)
  }
  const linha = (o: 'legenda' | 'tags' | 'titulo', nome: string, texto: string) => texto && <div className="ta-copia"><span>{t(nome)}</span><p dir="auto">{texto}</p><button type="button" aria-label={`${t('Copy')} · ${t(nome)}`} onClick={() => void copiar(o, texto)}>{t(copiou === o ? 'Copied' : 'Copy')}</button></div>
  return <div className="ta-episodio">
    {linha('titulo', 'Title', e.titulo)}{linha('legenda', 'Caption', e.legenda)}{linha('tags', 'Hashtags', e.hashtags.join(' '))}
    <div className="ta-acoes"><a className="tp-link" href={e.video!} download target="_blank" rel="noreferrer">{t('Open the video')}</a>
      {e.estado === 'remaking' ? <p role="status">{t('We’re filming this one again. This version stays until the new one is ready.')}</p>
        : e.refaz && !pergunta && <button type="button" className="tp-link" onClick={() => setPergunta(true)}>{t('This episode came out wrong')}</button>}</div>
    {pergunta && e.refaz && <div className="tp-trocar" role="alertdialog" aria-label={t('Film it again')}><p>{t('We film it again for free. You keep this one until the new one is ready.')} <small>{t('Free retakes left: {n}').replace('{n}', String(restam))}</small></p>
      <button type="button" disabled={mandando} onClick={() => void refazer()}>{t('Film it again')}</button><button type="button" onClick={() => setPergunta(false)}>{t('Keep this one')}</button></div>}
    {erro && <p className="tp-erro" role="alert">{t(erro)}</p>}
  </div>
}
