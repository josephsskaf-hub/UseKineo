'use client'

// TEMPORADA-2612 (T1) — à esquerda as escolhas, já marcadas; à direita a temporada escrita, que a pessoa muda sem gastar. Nada é filmado nem cobrado aqui.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Palco, Topo } from '@/components/fluxoA/Palco'
import { useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { menuLanguages } from '@/lib/ui/interfaceLanguage'
import { ESCOLHAS_PADRAO, HISTORIAS, IDEIA_MAX, IDEIA_MIN, LIMITES, LINGUAS, TAMANHOS, VISUAIS, lerTemporada, nomeOcupado, podeFalar, renomear, type Episodio, type Escolhas, type Lingua, type Personagem, type Temporada } from '@/lib/temporada2612/regras'
import { guardarRascunho, rascunhoGuardado } from '@/lib/temporada2612/rascunho'
import { lerProntas, type Pronta } from '@/lib/temporada2612/prontas'
import textos from '@/lib/ui/temporadaCopy.json'
import Prontas from './Prontas'
import './temporada.css'

const DICIONARIO: Record<string, Record<string, string>> = textos
function useTexto() {
  const lingua = useInterfaceLanguage('avisos'), t = useUiCopy()
  return (en: string): string => DICIONARIO[lingua]?.[en] ?? t(en)
}
const NOME_DO_VISUAL = { photoreal: 'Real film', animated3d: '3D cartoon', anime: 'Anime', illustration: 'Storybook', noir: 'Noir' } as const
const NOME_DA_HISTORIA = { adventure: 'Adventure', mystery: 'Mystery', history: 'Real history', drama: 'Drama', romance: 'Romance', scifi: 'Sci-fi', kids: 'For kids', scary: 'Scary' } as const
const ERROS: Record<string, string> = { short_idea: 'Write your idea first.', famous: 'Use someone you made up, not a famous person, character or brand.', not_allowed: 'We can’t write this one. Try another idea.' }
const NAO_DEU = 'It didn’t work this time. Try again.'
const nativas = menuLanguages().filter(o => (LINGUAS as readonly string[]).includes(o.code))

function Escolha<T extends string | number>({ titulo, opcoes, valor, aoEscolher, nota, extra }: { titulo: string; opcoes: readonly { v: T; nome: string; fora?: boolean }[]; valor: T; aoEscolher: (v: T) => void; nota?: string | null; extra?: ReactNode }) {
  const id = useId()
  return <div className="tp-escolha" role="group" aria-labelledby={id}>
    <span id={id}>{titulo}</span>
    <div>{opcoes.map(o => <button key={String(o.v)} type="button" aria-pressed={o.v === valor} disabled={o.fora} onClick={() => aoEscolher(o.v)}>{o.nome}</button>)}{extra}</div>
    {nota && <p role="status">{nota}</p>}
  </div>
}

type Aberto = { tipo: 'episodio' | 'pessoa'; i: number } | null
export default function TemporadaCriar({ conta }: { conta: string | null }) {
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
  const caixa = useRef<HTMLTextAreaElement>(null), resultado = useRef<HTMLElement>(null), pedido = useRef<AbortController | null>(null), linguaTocada = useRef(false)

  useEffect(() => {
    const r = rascunhoGuardado(conta), noCampo = caixa.current?.value ?? ''
    if (r) { setIdeia(noCampo.trim() ? noCampo : r.ideia); setE(r.escolhas); setTemporada(r.temporada); setFeitaCom(r.feitaCom); linguaTocada.current = true } else if (noCampo) setIdeia(noCampo)
    setPronto(true)
    void trackEvent('season_page_viewed', { signed_in: conta !== null, restored: Boolean(r?.temporada) })
    return () => pedido.current?.abort()
  }, [conta])
  useEffect(() => {
    const c = new AbortController()
    fetch('/api/temporada/historias', { signal: c.signal }).then(r => r.ok ? r.json() : null).then(d => { const l = lerProntas(d); setHistorias(l); if (l.length) void trackEvent('season_stories_shown', { stories: l.length }) }).catch(() => {})
    return () => c.abort()
  }, [conta])
  // Sem escolha dela, a temporada nasce na língua da tela.
  useEffect(() => { if (pronto && !linguaTocada.current && (LINGUAS as readonly string[]).includes(telaEm)) setE(x => ({ ...x, lingua: telaEm as Lingua, voz: podeFalar(telaEm as Lingua) ? x.voz : 'narrador' })) }, [telaEm, pronto])
  useEffect(() => { if (pronto && (ideia.trim() || temporada)) setGuardada(guardarRascunho(conta, { ideia, escolhas: e, temporada, feitaCom })) }, [pronto, conta, ideia, e, temporada, feitaCom])

  const mudar = (m: Partial<Escolhas>) => setE(x => { const n = { ...x, ...m }; return podeFalar(n.lingua) ? n : { ...n, voz: 'narrador' } })
  async function escrever() {
    if (passo === 'escreve') return
    const texto = (ideia || caixa.current?.value || '').trim()
    if (texto.length < IDEIA_MIN) { setErro('Write your idea first.'); caixa.current?.focus(); return }
    // A temporada na tela pode ter o trabalho da pessoa: outra só com o sim dela.
    if (temporada && !trocar) { setTrocar(true); resultado.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); return }
    setTrocar(false); setErro(null); setAberto(null)
    if (!conta) { guardarRascunho(null, { ideia: texto, escolhas: e, temporada: null, feitaCom: null }); window.location.assign('/signup?redirect=' + encodeURIComponent('/create/series')); return }
    setPasso('escreve')
    window.requestAnimationFrame(() => resultado.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }))
    const c = new AbortController(), relogio = setTimeout(() => c.abort(), 55_000), comecou = Date.now(), desta = e
    pedido.current = c
    let falha = NAO_DEU
    try {
      const res = await fetch('/api/temporada', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ideia: texto, escolhas: desta }) })
      const d = await res.json().catch(() => null) as { temporada?: unknown; avisos?: { episodio: number; detalhe?: string }[]; reason?: string } | null, nova = res.ok ? lerTemporada(d?.temporada) : null
      if (nova) {
        setTemporada(nova); setFeitaCom(desta); falha = ''
        setSoltos(Object.fromEntries((d?.avisos ?? []).flatMap(a => a.detalhe ? [[a.episodio, a.detalhe]] : [])))
      } else falha = ERROS[d?.reason ?? ''] ?? NAO_DEU
    } catch { /* fora do ar ou demorou: a frase de sempre */ } finally { clearTimeout(relogio) }
    if (pedido.current !== c) return
    pedido.current = null
    setPasso('escolha'); setErro(falha || null)
    void trackEvent('season_written_shown', { ok: !falha, ms: Date.now() - comecou, episodes: desta.episodios, look: desta.visual, story: desta.historia, language: desta.lingua })
  }
  const mudarEpisodio = (i: number, m: Partial<Episodio>) => { setSoltos(({ [i]: _, ...resto }) => resto); setTemporada(x => x && { ...x, episodios: x.episodios.map((y, k) => k === i ? { ...y, ...m } : y) }) }
  const mudarPessoa = (i: number, m: Partial<Personagem>) => setTemporada(x => x && { ...x, elenco: x.elenco.map((y, k) => k === i ? { ...y, ...m } : y) })

  const escrevendo = passo === 'escreve', cartas = escrevendo || !temporada ? null : temporada, rtl = feitaCom?.lingua === 'he', vende = !cartas && !escrevendo && historias.length > 0
  return <Palco tela="series" luz="#f6b86b" dados={{ 'data-temporada': escrevendo ? 'escreve' : cartas ? 'pronta' : vende ? 'estoque' : 'vazia' }}>
    <Topo visitante={conta === null} />
    <section className="tp-lado">
      <h1>{t('One idea. A whole season.')}</h1>
      {vende && <h2 className="tp-ou">{t('Or write your own')}</h2>}
      <div className="tp-caixa" data-falta={erro === 'Write your idea first.' || undefined}>
        <textarea ref={caixa} value={ideia} maxLength={IDEIA_MAX} rows={3} dir="auto" aria-label={t('What is your story about?')} placeholder={t('A lighthouse keeper finds a door under the sea.')} onChange={x => { setIdeia(x.target.value); setErro(null) }} />
      </div>
      <Escolha titulo={t('Look')} valor={e.visual} aoEscolher={visual => mudar({ visual })} opcoes={VISUAIS.map(v => ({ v, nome: t(NOME_DO_VISUAL[v]) }))} />
      <Escolha titulo={t('Story')} valor={e.historia} aoEscolher={historia => mudar({ historia })} opcoes={HISTORIAS.map(v => ({ v, nome: t(NOME_DA_HISTORIA[v]) }))} />
      <div className="tp-dois">
        <Escolha titulo={t('Episodes')} valor={e.episodios} aoEscolher={episodios => mudar({ episodios })} opcoes={TAMANHOS.map(v => ({ v, nome: String(v) }))} />
        <Escolha titulo={t('Each episode ends')} valor={e.final} aoEscolher={final => mudar({ final })} opcoes={[{ v: 'gancho', nome: t('On a cliffhanger') }, { v: 'fechado', nome: t('With an ending') }]} />
        <Escolha titulo={t('Voice')} valor={e.voz} aoEscolher={voz => mudar({ voz })} nota={podeFalar(e.lingua) ? null : t('Characters talk only in English for now.')} opcoes={[{ v: 'narrador', nome: t('Narrator') }, { v: 'personagens', nome: t('Characters talk'), fora: !podeFalar(e.lingua) }]} />
        <Escolha titulo={t('Cast')} valor={e.elenco} aoEscolher={elenco => mudar({ elenco })} nota={e.elenco === 'minha_foto' ? t('You add the photo before filming.') : null} opcoes={[{ v: 'criado', nome: t('Create them') }, { v: 'minha_foto', nome: t('With my photo') }]} />
      </div>
      <label className="tp-lingua"><span>{t('Language')}</span><select value={e.lingua} onChange={x => { linguaTocada.current = true; mudar({ lingua: x.target.value as Lingua }) }}>{nativas.map(o => <option key={o.code} value={o.code}>{o.native}</option>)}</select></label>
      {erro && <p className="tp-erro" role="alert">{t(erro)}</p>}
      <button type="button" className="fa-vai tp-vai" disabled={escrevendo} data-temporada-escrever="" onClick={() => void escrever()}>{t(escrevendo ? 'Writing your season…' : cartas ? 'Write another season' : 'Show me my season')}</button>
    </section>
    <section className="tp-temporada" ref={resultado} aria-live="polite" aria-busy={escrevendo}>
      {cartas ? <>
        <p className="tp-olho">{t('Your season · nothing filmed yet')}</p>
        <input className="tp-nome" dir="auto" value={cartas.nome} maxLength={LIMITES.nome} aria-label={t('Name')} onChange={x => setTemporada({ ...cartas, nome: x.target.value })} />
        {trocar && <div className="tp-trocar" role="alertdialog" aria-label={t('Write another season')}><p>{t('This replaces your season. Write another?')}</p><button type="button" onClick={() => void escrever()}>{t('Write another season')}</button><button type="button" onClick={() => setTrocar(false)}>{t('Keep this one')}</button></div>}
        <ul className="tp-elenco" role="list">{cartas.elenco.map((p, i) => <li key={i}><button type="button" aria-expanded={aberto?.tipo === 'pessoa' && aberto.i === i} onClick={() => setAberto(a => a?.tipo === 'pessoa' && a.i === i ? null : { tipo: 'pessoa', i })}><i aria-hidden="true">{Array.from(p.nome)[0]}</i><span dir="auto">{p.nome}<small>{p.papel}</small></span></button></li>)}</ul>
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
        <p className="tp-nota">{feitaCom?.historia === 'history' && <b>{t('Check the facts before filming.')} </b>}{t(guardada ? 'Filming opens soon. Your season is saved here.' : 'This browser can’t save your season. Keep this page open.')}</p>
      </> : escrevendo ? <>
        <p className="tp-olho" role="status">{t('Writing your season…')}</p>
        <ol className="tp-cartas" role="list" aria-hidden="true">{Array.from({ length: e.episodios }, (_, i) => <li key={i} className="tp-sombra" style={{ animationDelay: `${i * 120}ms` }}><header><b>{t('Episode')} {i + 1}</b></header></li>)}</ol>
      </> : vende ? <Prontas historias={historias} t={t} /> : <figure className="tp-leque">
        <div aria-hidden="true">{[2, 1, 3].map(n => <img key={n} src={`/home-zero/serie/raposinha-${n}.webp`} alt="" loading="lazy" decoding="async" />)}</div>{/* eslint-disable-line @next/next/no-img-element -- três episódios da mesma raposinha, feitos aqui */}
        <figcaption>{t('The same faces in every episode.')}</figcaption>
      </figure>}
    </section>
  </Palco>
}

/** O nome troca quando a pessoa sai do campo: letra por letra, ele mudaria a temporada inteira a cada tecla. Abrir outro painel também sai do campo. */
function Pessoa({ p, t, ocupado, aoMudar, aoNomear, aoFechar }: { p: Personagem; t: (en: string) => string; ocupado: (nome: string) => boolean; aoMudar: (m: Partial<Personagem>) => void; aoNomear: (nome: string) => void; aoFechar: () => void }) {
  const [nome, setNome] = useState(p.nome), repetido = ocupado(nome)
  return <div className="tp-campos tp-pessoa">
    <label>{t('Name')}<input dir="auto" autoFocus value={nome} maxLength={LIMITES.personagem} aria-invalid={repetido || undefined} onChange={x => setNome(x.target.value)} onBlur={() => aoNomear(nome)} />{repetido && <em role="alert">{t('Someone in the cast already has this name.')}</em>}</label>
    <label>{t('Who they are')}<input dir="auto" value={p.papel} maxLength={LIMITES.papel} onChange={x => aoMudar({ papel: x.target.value })} /></label>
    <label className="tp-largo">{t('How they look (in English)')}<textarea dir="ltr" rows={2} value={p.aparencia} maxLength={LIMITES.visual} onChange={x => aoMudar({ aparencia: x.target.value })} /></label>
    <button type="button" disabled={repetido} onClick={() => { aoNomear(nome); aoFechar() }}>{t('Done')}</button>
  </div>
}
