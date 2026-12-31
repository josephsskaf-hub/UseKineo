'use client'

// TEMPORADA-2612 (T1) — à esquerda as escolhas, já marcadas; à direita a temporada escrita, que a pessoa muda sem gastar. Nada é filmado nem cobrado aqui.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { LugarDoAviso, Palco, Topo } from '@/components/fluxoA/Palco'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { menuLanguages } from '@/lib/ui/interfaceLanguage'
import { ESCOLHAS_PADRAO, HISTORIAS, IDEIA_MAX, IDEIA_MIN, LIMITES, LINGUAS, TAMANHOS, VISUAIS, aindaNaoSeFilma, lerEscolhas, lerTemporada, nomeOcupado, podeFalar, renomear, type Episodio, type Escolhas, type Lingua, type Personagem, type Temporada } from '@/lib/temporada2612/regras'
import { aoMudarNoutraAba, guardarRascunho, rascunhoGuardado, type Rascunho } from '@/lib/temporada2612/rascunho'
import { lerPrecos, type Precos } from '@/lib/temporada2612/precos'
import { lerProntas, type Pronta } from '@/lib/temporada2612/prontas'
import { lerNascendo, type Nascendo } from '@/lib/temporada2612/nascendo'
import { lerPedidos, type PedidoMeu } from '@/lib/temporada2612/andamento'
import SeSairErrado from './SeSairErrado'
import { maisPiloto, type Piloto } from '@/lib/temporada2612/viu'
import Comprar, { fraseDaCompra, type Impede } from './Comprar'
import Prontas from './Prontas'
import { useTexto } from './texto'
import './temporada.css'

const NOME_DO_VISUAL = { photoreal: 'Real film', animated3d: '3D cartoon', anime: 'Anime', illustration: 'Storybook', noir: 'Noir' } as const
const NOME_DA_HISTORIA = { adventure: 'Adventure', mystery: 'Mystery', history: 'Real history', drama: 'Drama', romance: 'Romance', scifi: 'Sci-fi', kids: 'For kids', scary: 'Scary' } as const
const ERROS: Record<string, string> = { short_idea: 'Write your idea first.', famous: 'Use someone you made up, not a famous person, character or brand.', not_allowed: 'We can’t write this one. Try another idea.', too_many: 'You wrote a few in a row. Wait some minutes.', film: 'We couldn’t bring your character this time. Try again, or start without your film.' }
const NAO_DEU = 'It didn’t work this time. Try again.'
/** O servidor escreve por até dois minutos; passou disto, ninguém está escrevendo. */
const OLHA_MS = 1_500, DESISTE_MS = 180_000
const nativas = menuLanguages().filter(o => (LINGUAS as readonly string[]).includes(o.code))

function Escolha<T extends string | number>({ titulo, opcoes, valor, aoEscolher, nota, extra }: { titulo: string; opcoes: readonly { v: T; nome: string; fora?: boolean }[]; valor: T; aoEscolher: (v: T) => void; nota?: string | null; extra?: ReactNode }) {
  const id = useId()
  return <div className="tp-escolha" role="group" aria-labelledby={id}>
    <span id={id}>{titulo}</span>
    <div>{opcoes.map(o => <button key={String(o.v)} type="button" aria-pressed={o.v === valor} disabled={o.fora} onClick={() => aoEscolher(o.v)}>{o.nome}</button>)}{extra}</div>
    {nota && <p role="status">{nota}</p>}
  </div>
}

/** A foto da pessoa ainda não vira personagem: a escolha saiu da tela, e quem a tinha guardada volta para o elenco criado. A história já escrita com ela não muda. */
const semFoto = (x: Escolhas): Escolhas => x.elenco === 'minha_foto' ? { ...x, elenco: 'criado' } : x

type Lido = { rascunho: string | null; estado?: string; etapa?: string | null; ideia?: string; escolhas?: unknown; reason?: string | null; nascendo?: unknown; temporada?: unknown; avisos?: { episodio: number; detalhe?: string }[] }
type Aberto = { tipo: 'episodio' | 'pessoa'; i: number } | null
/** O preço de cada tamanho, já escrito, como o servidor o manda. Sem preço não há botão de comprar. */
export default function TemporadaCriar({ conta, precos: daPagina = {}, volta = null }: { conta: string | null; precos?: Precos; /** Por que a pessoa voltou do pagamento sem comprar. */ volta?: string | null }) {
  const t = useTexto(), telaEm = useInterfaceLanguage('avisos')
  const [ideia, setIdeia] = useState('')
  const [e, setE] = useState<Escolhas>(ESCOLHAS_PADRAO)
  const [temporada, setTemporada] = useState<Temporada | null>(null)
  const [feitaCom, setFeitaCom] = useState<Escolhas | null>(null)
  const [soltos, setSoltos] = useState<Record<number, string>>({})
  const [passo, setPasso] = useState<'escolha' | 'escreve'>('escolha')
  const [erro, setErro] = useState<string | null>(null)
  const [aberto, setAberto] = useState<Aberto>(null)
  const [trocar, setTrocar] = useState(false)
  const [pronto, setPronto] = useState(false)
  const [guardada, setGuardada] = useState(true)
  const [historias, setHistorias] = useState<Pronta[]>([])
  const [precos, setPrecos] = useState<Precos>(daPagina)
  // O maior trecho de piloto que a pessoa viu nesta visita: conta também para o preço da temporada dela.
  const [piloto, setPiloto] = useState<Piloto>('none')
  // Fica aqui, e não na lista: quando sai a última história, a lista some, e o motivo não pode sumir com ela.
  const [saiu, setSaiu] = useState<string | null>(null)
  const [compradas, setCompradas] = useState<PedidoMeu[]>([])
  const [nascendo, setNascendo] = useState<Nascendo | null>(null)
  const [etapa, setEtapa] = useState<string | null>(null)
  const [numero, setNumero] = useState<string | null>(null)
  const [origem, setOrigem] = useState<string | null>(null)
  const [quantos, setQuantos] = useState<number>(ESCOLHAS_PADRAO.episodios)
  const caixa = useRef<HTMLTextAreaElement>(null), resultado = useRef<HTMLElement>(null), pedido = useRef<AbortController | null>(null), linguaTocada = useRef(false), acompanhando = useRef(0), seguindo = useRef<string | null>(null), vista = useRef<Rascunho | null>(null)

  useEffect(() => {
    const r = rascunhoGuardado(conta), noCampo = caixa.current?.value ?? ''
    vista.current = r
    if (r) { setIdeia(noCampo.trim() ? noCampo : r.ideia); setE(semFoto(r.escolhas)); setTemporada(r.temporada); setFeitaCom(r.feitaCom); setOrigem(r.origem ?? null); linguaTocada.current = true; if (r.escrevendo && conta) void acompanhar(r.escrevendo, r.escolhas.episodios) } else if (noCampo) setIdeia(noCampo)
    setPronto(true)
    // A frase da volta aparece uma vez: recarregar a página não a repete.
    if (volta) window.history.replaceState(window.history.state, '', '/create/series')
    void trackEvent('season_page_viewed', { signed_in: conta !== null, restored: Boolean(r?.temporada) })
    // Outro navegador, ou o rascunho daqui se perdeu: o servidor ainda tem a última.
    if (conta && !r?.temporada && !r?.escrevendo && !r?.daPorta) void (async () => {
      const vez = acompanhando.current, d = await olhar(null)
      if (vez !== acompanhando.current || !d?.rascunho || (d.estado !== 'writing' && d.estado !== 'ready')) return
      const e2 = lerEscolhas(d.escolhas)
      if (!caixa.current?.value.trim()) setIdeia(d.ideia ?? '')
      setE(semFoto(e2)); linguaTocada.current = true
      if (d.estado === 'writing') void acompanhar(d.rascunho, e2.episodios); else receber(d, d.rascunho)
    })()
    // Duas abas da mesma conta mostram a mesma temporada: o que ela muda numa aparece na outra, e nenhuma grava por cima da outra.
    const surdo = aoMudarNoutraAba(conta, adotar)
    return () => { surdo(); acompanhando.current++; pedido.current?.abort() }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando a conta muda: acompanhar e receber não dependem do que está na tela
  }, [conta])
  useEffect(() => {
    const c = new AbortController()
    fetch('/api/temporada/historias', { signal: c.signal }).then(r => r.ok ? r.json() : null).then(d => { const l = lerProntas(d); setHistorias(l); if (l.length) void trackEvent('season_stories_shown', { stories: l.length }) }).catch(() => {})
    if (conta) fetch('/api/temporada/pedidos', { signal: c.signal, cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => setCompradas(lerPedidos(d) ?? [])).catch(() => {})
    return () => c.abort()
  }, [conta])
  // Sem escolha dela, a temporada nasce na língua da tela.
  useEffect(() => { if (pronto && !linguaTocada.current && (LINGUAS as readonly string[]).includes(telaEm)) setE(x => ({ ...x, lingua: telaEm as Lingua, voz: podeFalar(telaEm as Lingua) ? x.voz : 'narrador' })) }, [telaEm, pronto])
  useEffect(() => {
    if (!pronto || !(ideia.trim() || temporada)) return
    const g = guardarRascunho(conta, { ideia, escolhas: e, temporada, feitaCom, escrevendo: numero, origem, ...(!temporada && vista.current?.daPorta ? { daPorta: vista.current.daPorta } : {}) }, vista.current)
    if (guardada !== g.guardou) setGuardada(g.guardou)
    if (!g.guardou || g.ficou === vista.current) return
    // A outra aba mudou outra parte ao mesmo tempo: esta passa a mostrar as duas mudanças.
    const misturou = JSON.stringify([g.ficou.ideia, g.ficou.escolhas, g.ficou.temporada]) !== JSON.stringify([ideia, e, temporada])
    if (misturou) adotar(g.ficou); else vista.current = g.ficou
    // eslint-disable-next-line react-hooks/exhaustive-deps -- adotar só usa referências e gravadores de estado
  }, [pronto, conta, ideia, e, temporada, feitaCom, numero, origem])

  /** Mostra o que a outra aba guardou. O que vem de lá não se grava de volta: senão as duas ficariam se corrigindo para sempre. */
  function adotar(r: Rascunho) {
    setIdeia(r.ideia); setE(semFoto(r.escolhas)); setTemporada(r.temporada); setFeitaCom(r.feitaCom); setOrigem(r.origem ?? null); linguaTocada.current = true
    if (r.escrevendo && conta && r.escrevendo !== seguindo.current) { vista.current = r; void acompanhar(r.escrevendo, r.escolhas.episodios); return }
    // A outra já recebeu a história que esta ainda esperava.
    if (!r.escrevendo && r.temporada && seguindo.current && r.origem === seguindo.current) { acompanhando.current++; seguindo.current = null; setNumero(null); setPasso('escolha'); setNascendo(null); setErro(null) }
    vista.current = { ...r, escrevendo: seguindo.current }
  }

  const mudar = (m: Partial<Escolhas>) => setE(x => { const n = { ...x, ...m }; return podeFalar(n.lingua) ? n : { ...n, voz: 'narrador' } })
  async function escrever() {
    if (passo === 'escreve') return
    const texto = (ideia || caixa.current?.value || '').trim()
    if (texto.length < IDEIA_MIN) { setErro('Write your idea first.'); caixa.current?.focus(); return }
    // A temporada na tela pode ter o trabalho da pessoa: outra só com o sim dela.
    if (temporada && !trocar) { setTrocar(true); resultado.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); return }
    setTrocar(false); setErro(null); setAberto(null)
    if (!conta) { guardarRascunho(null, { ideia: texto, escolhas: e, temporada: null, feitaCom: null }); window.location.assign('/signup?redirect=' + encodeURIComponent('/create/series')); return }
    setPasso('escreve'); setNascendo(null); setEtapa(null); setQuantos(e.episodios)
    window.requestAnimationFrame(() => resultado.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }))
    const c = new AbortController(), relogio = setTimeout(() => c.abort(), 30_000), desta = e, vez = ++acompanhando.current
    pedido.current = c
    let falha = NAO_DEU
    try {
      const res = await fetch('/api/temporada', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ideia: texto, escolhas: desta }) })
      const d = await res.json().catch(() => null) as { rascunho?: unknown; reason?: string } | null
      if (res.ok && typeof d?.rascunho === 'string') { if (vez === acompanhando.current) void acompanhar(d.rascunho, desta.episodios); return }
      falha = ERROS[d?.reason ?? ''] ?? NAO_DEU
    } catch { /* fora do ar ou demorou: a frase de sempre */ } finally { clearTimeout(relogio) }
    if (vez === acompanhando.current) { setPasso('escolha'); setErro(falha) }
  }
  async function olhar(id: string | null): Promise<Lido | null> {
    try { const r = await fetch('/api/temporada' + (id ? '?id=' + id : ''), { cache: 'no-store' }); return r.ok ? await r.json() as Lido : r.status === 404 ? { rascunho: null } : null } catch { return null }
  }
  function receber(d: Lido, id: string): boolean {
    // Outra aba já recebeu esta mesma temporada, e a pessoa pode ter mudado alguma coisa: vale a dela.
    const daqui = rascunhoGuardado(conta)
    if (daqui?.temporada && daqui.origem === id) { setTemporada(daqui.temporada); setFeitaCom(daqui.feitaCom); setOrigem(id); return true }
    const nova = lerTemporada(d.temporada)
    if (!nova) return false
    // As escolhas são as do pedido, que o servidor guardou: a pessoa pode ter mexido nos botões enquanto esperava.
    setTemporada(nova); setFeitaCom(lerEscolhas(d.escolhas)); setOrigem(id); setSoltos(Object.fromEntries((d.avisos ?? []).flatMap(a => a.detalhe ? [[a.episodio, a.detalhe]] : [])))
    return true
  }
  /** Lê o que o servidor já escreveu, até acabar. Uma vez por tela: outro pedido, ou outra conta, encerra este. */
  async function acompanhar(id: string, episodios: number) {
    const vez = ++acompanhando.current, comecou = Date.now()
    seguindo.current = id
    setNumero(id); setPasso('escreve'); setQuantos(episodios)
    let falha: string | null = NAO_DEU, feita: Escolhas | null = null
    while (Date.now() - comecou < DESISTE_MS) {
      const d = await olhar(id)
      if (vez !== acompanhando.current) return
      // Sem resposta uma vez não é o fim: a escrita continua no servidor.
      if (d?.escolhas) { feita = lerEscolhas(d.escolhas); setQuantos(feita.episodios) }
      if (d && d.estado !== 'writing') { falha = d.estado === 'ready' && receber(d, id) ? null : ERROS[d.reason ?? ''] ?? NAO_DEU; break }
      if (d) { const n = lerNascendo(d.nascendo); if (n) setNascendo(n); setEtapa(d.etapa ?? null) }
      await new Promise(ok => setTimeout(ok, OLHA_MS))
      if (vez !== acompanhando.current) return
    }
    seguindo.current = null
    setNumero(null); setPasso('escolha'); setNascendo(null); setErro(falha)
    void trackEvent('season_written_shown', { ok: falha === null, ms: Date.now() - comecou, episodes: feita?.episodios ?? episodios, look: feita?.visual, story: feita?.historia, language: feita?.lingua })
  }
  const mudarEpisodio = (i: number, m: Partial<Episodio>) => { setSoltos(({ [i]: _, ...resto }) => resto); setTemporada(x => x && { ...x, episodios: x.episodios.map((y, k) => k === i ? { ...y, ...m } : y) }) }
  const mudarPessoa = (i: number, m: Partial<Personagem>) => setTemporada(x => x && { ...x, elenco: x.elenco.map((y, k) => k === i ? { ...y, ...m } : y) })

  /** Começar outra que se possa filmar: só marca o narrador e pergunta. A história que está na tela só sai quando a pessoa confirmar. */
  const recomecar = () => { mudar({ voz: 'narrador' }); setTrocar(true); resultado.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) }
  /** A lista e os preços de agora, sem tocar no que a pessoa escreveu: nem todo navegador guarda o rascunho. Sem resposta, fica o que já estava, e outro clique tenta de novo. */
  async function relerHistorias(id: string | null) {
    try {
      const r = await fetch('/api/temporada/historias', { cache: 'no-store' })
      if (!r.ok) return
      const d = await r.json(), l = lerProntas(d), p = lerPrecos(d)
      if (p) setPrecos(p)
      setHistorias(l); if (id && !l.some(h => h.id === id)) setSaiu('story_unavailable')
    } catch { /* fica o de antes */ }
  }
  const mostrarOnde = (o: Impede) => { setAberto(o.personagem !== undefined ? { tipo: 'pessoa', i: o.personagem } : { tipo: 'episodio', i: o.episodio! }); resultado.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) }

  const escrevendo = passo === 'escreve', cartas = escrevendo || !temporada ? null : temporada, rtl = feitaCom?.lingua === 'he', vende = !cartas && !escrevendo && historias.length > 0, falta = cartas ? aindaNaoSeFilma(feitaCom ?? e) : null
  return <Palco tela="series" luz="#f6b86b" dados={{ 'data-temporada': escrevendo ? 'escreve' : cartas ? 'pronta' : vende ? 'estoque' : 'vazia', 'data-compra': cartas && precos[cartas.episodios.length] && !falta ? '' : undefined }}>
    <Topo visitante={conta === null} />
    {compradas.length > 0 && <nav className="tp-compradas" aria-label={t('Your seasons')}><span>{t('Your seasons')}</span>{compradas.map(p => <a key={p.id} href={'/create/series?season=' + p.id} dir="auto">{p.nome} <small>{p.prontos}/{p.total}</small></a>)}</nav>}
    <section className="tp-lado">
      {volta && <p className="tp-aviso" role="status">{t(fraseDaCompra(volta))}</p>}
      {/* Cada frase inteira na sua linha: "One idea. A" sozinho não diz nada. */}
      <h1>{t('One idea. A whole season.').split(/(?<=[.!?])\s+/).map(f => <span key={f}>{f} </span>)}</h1>
      {vende && <h2 className="tp-ou">{t('Write your own')}</h2>}
      <div className="tp-caixa" data-falta={erro === 'Write your idea first.' || undefined}>
        <textarea ref={caixa} value={ideia} maxLength={IDEIA_MAX} rows={3} dir="auto" aria-label={t('What is your story about?')} placeholder={t('A lighthouse keeper finds a door under the sea.')} onChange={x => { setIdeia(x.target.value); setErro(null) }} />
      </div>
      {/* O visual é o do filme: outro visual seria outro personagem. */}
      {e.filme ? <p className="tp-dofilme" data-temporada-filme=""><span>{t('Continues your film')}</span><button type="button" disabled={escrevendo} onClick={() => { mudar({ filme: undefined }); setErro(null) }}>{t('Start without it')}</button></p>
        : <Escolha titulo={t('Look')} valor={e.visual} aoEscolher={visual => mudar({ visual })} opcoes={VISUAIS.map(v => ({ v, nome: t(NOME_DO_VISUAL[v]) }))} />}
      <Escolha titulo={t('Story')} valor={e.historia} aoEscolher={historia => mudar({ historia })} opcoes={HISTORIAS.map(v => ({ v, nome: t(NOME_DA_HISTORIA[v]) }))} />
      <div className="tp-dois">
        <Escolha titulo={t('Episodes')} valor={e.episodios} aoEscolher={episodios => mudar({ episodios })} opcoes={TAMANHOS.map(v => ({ v, nome: String(v) }))} />
        <Escolha titulo={t('Each episode ends')} valor={e.final} aoEscolher={final => mudar({ final })} opcoes={[{ v: 'gancho', nome: t('On a cliffhanger') }, { v: 'fechado', nome: t('With an ending') }]} />
        <Escolha titulo={t('Voice')} valor={e.voz} aoEscolher={voz => mudar({ voz })} nota={!podeFalar(e.lingua) ? t('Characters talk only in English for now.') : e.voz === 'personagens' ? t('You can write it, but we can’t film talking seasons yet.') : null} opcoes={[{ v: 'narrador', nome: t('Narrator') }, { v: 'personagens', nome: t('Characters talk'), fora: !podeFalar(e.lingua) }]} />
      </div>
      <label className="tp-lingua"><span>{t('Language')}</span><select value={e.lingua} onChange={x => { linguaTocada.current = true; mudar({ lingua: x.target.value as Lingua }) }}>{nativas.map(o => <option key={o.code} value={o.code}>{o.native}</option>)}</select></label>
      {erro && <p className="tp-erro" role="alert">{t(erro)}</p>}
      <button type="button" className="fa-vai tp-vai" disabled={escrevendo} data-temporada-escrever="" onClick={() => void escrever()}>{t(escrevendo ? 'Writing your season…' : cartas ? 'Write another season' : 'Show me my season')}</button>
      <LugarDoAviso />
    </section>
    <section className="tp-temporada" ref={resultado} aria-busy={escrevendo}>
      {cartas ? <>
        <p className="tp-olho">{t('Your season · nothing filmed yet')}</p>
        <input className="tp-nome" dir="auto" value={cartas.nome} maxLength={LIMITES.nome} aria-label={t('Name')} onChange={x => setTemporada({ ...cartas, nome: x.target.value })} />
        {trocar && <div className="tp-trocar" role="alertdialog" aria-label={t('Write another season')}><p>{t('This replaces your season. Write another?')}</p><button type="button" onClick={() => void escrever()}>{t('Write another season')}</button><button type="button" onClick={() => setTrocar(false)}>{t('Keep this one')}</button></div>}
        <ul className="tp-elenco" role="list">{cartas.elenco.map((p, i) => <li key={i}><button type="button" aria-expanded={aberto?.tipo === 'pessoa' && aberto.i === i} onClick={() => setAberto(a => a?.tipo === 'pessoa' && a.i === i ? null : { tipo: 'pessoa', i })}><i aria-hidden="true">{Array.from(p.nome)[0]}</i><span dir="auto">{p.nome}<small>{p.doFilme ? t('From your film') : p.papel}</small></span></button></li>)}</ul>
        {aberto?.tipo === 'pessoa' && cartas.elenco[aberto.i] && <Pessoa key={aberto.i} p={cartas.elenco[aberto.i]} t={t} aoMudar={m => mudarPessoa(aberto.i, m)} ocupado={nome => nomeOcupado(cartas, aberto.i, nome)} aoNomear={nome => setTemporada(x => x && renomear(x, aberto.i, nome))} aoFechar={() => setAberto(null)} />}
        <ol className="tp-cartas" role="list" dir={rtl ? 'rtl' : undefined}>{cartas.episodios.map((x, i) => { const edita = aberto?.tipo === 'episodio' && aberto.i === i
          return <li key={i} data-edita={edita || undefined} data-solto={soltos[i] || undefined}>
            <header><b>{t('Episode')} {i + 1}</b><button type="button" aria-expanded={edita} aria-label={`${t(edita ? 'Done' : 'Change')} · ${t('Episode')} ${i + 1}`} onClick={() => setAberto(edita ? null : { tipo: 'episodio', i })}>{t(edita ? 'Done' : 'Change')}</button></header>
            {edita ? <div className="tp-campos">
              <label>{t('Title')}<input dir="auto" autoFocus value={x.titulo} maxLength={LIMITES.titulo} onChange={y => mudarEpisodio(i, { titulo: y.target.value })} /></label>
              <label>{t('On the card')}<input dir="auto" value={x.linha} maxLength={LIMITES.linha} onChange={y => mudarEpisodio(i, { linha: y.target.value })} /></label>
              {feitaCom?.final !== 'fechado' && <label>{t('Question at the end')}<input dir="auto" value={x.pergunta} maxLength={LIMITES.pergunta} onChange={y => mudarEpisodio(i, { pergunta: y.target.value })} /></label>}
              <label>{t('What happens')}<textarea dir="auto" rows={5} value={x.acontece} maxLength={LIMITES.acontece} onChange={y => mudarEpisodio(i, { acontece: y.target.value })} /></label>
            </div> : <div className="tp-dizer" dir="auto"><h2>{x.titulo}</h2><p>{x.linha}</p>{(x.pergunta || x.fim) && <q>{x.pergunta || x.fim}</q>}{soltos[i] && <em>{soltos[i]}?</em>}</div>}
          </li> })}</ol>
        <p className="tp-nota">{feitaCom?.historia === 'history' && <b>{t('Check the facts before filming.')} </b>}{t(!guardada ? 'This browser can’t save your season. Keep this page open.' : precos[cartas.episodios.length] ? 'Your season is saved here.' : 'Filming opens soon. Your season is saved here.')}</p>
        {!falta ? <><Comprar conta={conta} preco={precos[cartas.episodios.length]} onde="season" t={t} compra={{ temporada: cartas, escolhas: feitaCom ?? e }} aoImpedir={mostrarOnde} aoPreco={() => void relerHistorias(null)} vista={{ episodios: cartas.episodios.length, historia: null, piloto, filme: Boolean((feitaCom ?? e).filme) }} />{precos[cartas.episodios.length] && <SeSairErrado t={t} />}</>
          : precos[cartas.episodios.length] && !trocar && <div className="tp-trocar tp-falta" role="status"><p>{t(fraseDaCompra(falta))}</p><button type="button" onClick={recomecar}>{t('Write another season')}</button></div>}
      </> : escrevendo ? <>
        <p className="tp-olho" role="status">{t(etapa === 'confere' ? 'Reading it again, episode by episode…' : 'Writing your season…')}</p>
        {nascendo?.nome ? <h2 className="tp-nome tp-nasce" dir="auto">{nascendo.nome}</h2> : <p className="tp-nome">&nbsp;</p>}
        {nascendo && nascendo.elenco.length > 0 && <ul className="tp-elenco" role="list">{nascendo.elenco.map((p, i) => <li key={i} className="tp-nasce"><div><i aria-hidden="true">{Array.from(p.nome)[0]}</i><span dir="auto">{p.nome}<small>{p.papel}</small></span></div></li>)}</ul>}
        <ol className="tp-cartas" role="list">{Array.from({ length: quantos }, (_, i) => { const x = nascendo?.episodios[i]
          return <li key={i} className={x ? 'tp-nasce' : 'tp-sombra'} style={x ? undefined : { animationDelay: `${i * 120}ms` }}><header><b>{t('Episode')} {i + 1}</b></header>{x && <div className="tp-dizer" dir="auto"><h2>{x.titulo}</h2><p>{x.linha}</p>{(x.pergunta || x.fim) && <q>{x.pergunta || x.fim}</q>}</div>}</li> })}</ol>
        <p className="tp-nota">{t('This takes up to two minutes. You can leave and come back.')}</p>
      </> : vende ? <Prontas historias={historias} t={t} conta={conta} precos={precos} aviso={saiu && t(fraseDaCompra(saiu))} aoSumir={(id, motivo) => { setSaiu(motivo); setHistorias(l => l.filter(h => h.id !== id)) }} aoMudar={id => void relerHistorias(id)} visto={piloto} aoAssistir={p => setPiloto(x => maisPiloto(p, x))} /> : <figure className="tp-leque">
        {saiu && <p className="tp-aviso" role="status">{t(fraseDaCompra(saiu))}</p>}
        <div aria-hidden="true">{[2, 1, 3].map(n => <img key={n} src={`/home-zero/serie/raposinha-${n}.webp`} alt="" loading="lazy" decoding="async" />)}</div>{/* eslint-disable-line @next/next/no-img-element -- três episódios da mesma raposinha, feitos aqui */}
        <figcaption>{t('The same faces in every episode.')}</figcaption>
      </figure>}
    </section>
  </Palco>
}

/** O nome troca quando a pessoa sai do campo: letra por letra, ele mudaria a temporada inteira a cada tecla. Abrir outro painel também sai do campo. */
function Pessoa({ p, t, ocupado, aoMudar, aoNomear, aoFechar }: { p: Personagem; t: (en: string) => string; ocupado: (nome: string) => boolean; aoMudar: (m: Partial<Personagem>) => void; aoNomear: (nome: string) => void; aoFechar: () => void }) {
  // null = a pessoa não mexeu: mostra o nome de agora, mesmo que outra aba o tenha trocado, e sair do campo não muda nada.
  const [escrito, setEscrito] = useState<string | null>(null), nome = escrito ?? p.nome, repetido = escrito !== null && ocupado(nome)
  const sair = () => { if (escrito === null) return; aoNomear(escrito); setEscrito(null) }
  return <div className="tp-campos tp-pessoa">
    <label>{t('Name')}<input dir="auto" autoFocus value={nome} maxLength={LIMITES.personagem} aria-invalid={repetido || undefined} onChange={x => setEscrito(x.target.value)} onBlur={sair} />{repetido && <em role="alert">{t('Someone in the cast already has this name.')}</em>}</label>
    <label>{t('Who they are')}<input dir="auto" value={p.papel} maxLength={LIMITES.papel} onChange={x => aoMudar({ papel: x.target.value })} /></label>
    {!p.doFilme && <label className="tp-largo">{t('How they look (in English)')}<textarea dir="ltr" rows={2} value={p.aparencia} maxLength={LIMITES.visual} onChange={x => aoMudar({ aparencia: x.target.value })} /></label>}
    <button type="button" disabled={repetido} onClick={() => { sair(); aoFechar() }}>{t('Done')}</button>
  </div>
}
