'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import KineoBolt from '@/components/KineoBolt'
import Scenes from './Scenes'
import { DODO_PRODUCT_BR, partner, deadline, price, rules, seconds, validate } from '@/lib/perrengue/offer'
import { call, message } from './api'
import './offer.css'

type Film = { state: 'paid' | 'filming' | 'ready' | 'failed' | 'reversed'; url?: string; video?: string; generation?: string }
type Draft = { text: string; name: string; permission: boolean; sent?: boolean; order?: string }
const empty: Draft = { text: '', name: '', permission: false }
const key = (owner?: string | null) => 'prg:0101:story:' + (owner || 'visitor')
function load(storage: string): Draft {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(storage) || '{}') } }
  catch { return empty }
}

const Visibility = createContext<'hidden' | 'open' | 'closed'>('hidden')

export function Brazil({ closed, children }: { closed: boolean; children: ReactNode }) {
  return <Visibility.Provider value={closed ? 'closed' : 'open'}>{children}</Visibility.Provider>
}

export function Campaign({ children, resume, utms }: { children: ReactNode; resume: boolean; utms: string }) {
  const visibility = useContext(Visibility)
  if (visibility === 'hidden' || (visibility === 'closed' && !resume)) return children
  return <Offer utms={utms} />
}

export default function Offer({ utms }: { utms: string }) {
  const [draft, set] = useState(empty)
  const [films, show] = useState<Film[]>([])
  const [url, link] = useState('')
  const [busy, wait] = useState('')
  const [notice, report] = useState('')
  const [wrongAccount, mismatch] = useState(false)
  const [closed, close] = useState(false)
  const [session, account] = useState<{ owner: string | null }>()
  const [poll, refresh] = useState(0)
  const [returning, resume] = useState(false)
  const priceButton = useRef<HTMLButtonElement>(null)
  const text = useRef<HTMLTextAreaElement>(null)
  const trap = useRef<HTMLInputElement>(null)
  const sentPrice = useRef(false)
  const { order, sent } = draft
  const storage = key(session?.owner)
  const save = (value: Draft) => {
    set(value)
    try { localStorage.setItem(storage, JSON.stringify(value)); return true }
    catch { report('Ative o armazenamento do navegador para guardar o texto ao sair.'); return false }
  }
  useEffect(() => {
    const query = new URLSearchParams(location.search)
    call('start').then(data => {
      const current = load(key(data.owner))
      const id = query.get('pedido')
      const pending = query.get('retomar')
      let next = current
      if (pending && data.owner && /^[a-f0-9-]{36}$/.test(pending)) {
        const transfer = load('prg:resume:' + pending)
        if (transfer.text) {
          next = transfer
          localStorage.setItem(key(data.owner), JSON.stringify(transfer))
          localStorage.removeItem('prg:resume:' + pending)
          localStorage.removeItem(key(null))
        }
        history.replaceState(null, '', '/perrengue')
      }
      if (id) next = { ...empty, order: id }
      set(next); resume(!!pending || !!next.order)
      account(data); close(data.closed)
    }).catch(err => report(message(err)))
    const restore = (event: PageTransitionEvent) => { if (event.persisted) location.reload() }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])
  useEffect(() => {
    if (!session || sentPrice.current || !priceButton.current || order) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5 && !sentPrice.current) {
        sentPrice.current = true
        void call('price').catch(() => { sentPrice.current = false })
      }
    }, { threshold: 0.5 })
    observer.observe(priceButton.current)
    return () => observer.disconnect()
  }, [session, order, sent])
  useEffect(() => {
    if (!order || !session) return
    let active = true, timer: ReturnType<typeof setTimeout>
    const check = async () => {
      try {
        const result = await call('status', { order })
        if (!active) return
        set(d => ({ ...d, text: result.text }))
        show(result.films)
        link(result.url || '')
        report('')
        if (result.films.length && result.films.every((f: Film) => !['paid','filming'].includes(f.state))) return
      } catch (err) {
        if (!active) return
        report(message(err))
        if (message(err).includes('conta usada')) { mismatch(true); show([]); link(''); return }
      }
      if (active) timer = setTimeout(check, document.hidden ? 30000 : 7000)
    }
    void check()
    return () => { active = false; clearTimeout(timer) }
  }, [order, session, poll])
  async function retry(generation?: string) {
    if (!generation || busy) return
    wait('retry')
    try {
      const result = await call('retry', { order, generation })
      show(result.films)
      refresh(n => n + 1)
    } catch (err) { report(message(err)) }
    finally { wait('') }
  }

  function edit(change: Partial<Draft>) {
    report('')
    save({ ...draft, ...change, sent: false })
  }
  function back() {
    history.replaceState(null, '', '/perrengue')
    show([]); link(''); resume(false); report('')
    mismatch(false)
    const local = load(storage)
    save({ ...local, text: local.text || (wrongAccount ? '' : draft.text), order: undefined, sent: false })
  }
  async function act(free: boolean) {
    const reason = validate(draft.text, free ? draft.name : undefined, draft.permission)
    if (reason) { report(reason); if (!draft.text.trim()) text.current?.focus(); return }
    if (busy || !session || (!free && !save(draft))) return
    wait(free ? 'send' : 'pix')
    report('')
    try {
      const result = await call(free ? 'send' : 'pix', { text: draft.text,
        ...(free ? { name: draft.name, permission: draft.permission } : { owner: session.owner }),
        website: trap.current?.value || '' })
      if (result.login) {
        const pending = crypto.randomUUID()
        localStorage.setItem('prg:resume:' + pending, JSON.stringify(draft))
        return location.assign('/signup?redirect=' + encodeURIComponent('/perrengue?retomar=' + pending))
      }
      if (free) save({ ...draft, sent: true })
      else {
        save({ ...draft, order: result.order })
        history.replaceState(null, '', '/perrengue?pedido=' + result.order)
        link(result.url)
        location.assign(result.url)
      }
    } catch (err) { report(message(err)) }
    finally { wait('') }
  }
  const alert = notice && <p className="br-error" role="alert">{notice}</p>
  const pix = !!DODO_PRODUCT_BR.trim() && <div className="br-pix">
    <button type="button" ref={priceButton} disabled={!session || !!busy || closed} onClick={() => act(false)}>
      {busy === 'pix' ? 'Preparando o Pix…' : <>Quero o meu agora · {price} no Pix</>}
    </button>
    <small>Um filme de {seconds} s com voz e legendas em português, sem marca d’água. Pagamento único, sem assinatura. Comprar o filme não aumenta suas chances.</small>
  </div>
  return <main lang="pt-BR" className="prg br">
    <div className="prg-inner">
      <nav aria-label="Kineo">
        <a className="prg-brand" href="/" aria-label="Kineo, início"><KineoBolt size="0.92em" style={{ color: '#ffb157' }} />Kineo</a>
        <a href="/pricing">Ver planos ↗</a>
      </nav>
      {order || sent ? <section className="br-receipt" aria-live="polite">
        {order ? <>
          {!films.length && <>
            <span className="prg-label">Pix · {price}</span>
            <h1>Aguardando <em>o pagamento.</em></h1>
            <p>Se já pagou, não pague de novo. Assim que o Pix for confirmado, a Kineo começa o filme.</p>
            {url && DODO_PRODUCT_BR.trim() && <a className="prg-go" href={url}>Voltar ao Pix →</a>}
            {session && (!session.owner || wrongAccount) && <a className="prg-go" href={'/login?redirect=' + encodeURIComponent('/perrengue?pedido=' + order)}>Entrar na conta da compra</a>}
          </>}
          {films.map((f, i) => <div key={i}>
            {f.state === 'ready' ? <>
              <span className="prg-label">Filme pronto</span><h1>Seu perrengue <em>ganhou vida.</em></h1>
              <video playsInline controls src={f.url} onPlaying={() => void call('watched', { order, video: f.video }).catch(() => {})} />
            </> : f.state === 'reversed' ? <h1>Pix <em>devolvido.</em></h1>
              : f.state === 'failed' ? <><h1>Não deu certo. <em>Seu crédito voltou.</em></h1>
                <button className="prg-go" disabled={!!busy} onClick={() => retry(f.generation)}>Filmar de novo</button></>
              : <><span className="prg-label">✓ Pix confirmado</span>
                <h1>{f.state === 'paid' ? 'Vamos filmar' : 'Estamos filmando'} <em>seu perrengue.</em></h1>
                <p>Você pode fechar esta aba. Quando estiver pronto, seu filme também estará na biblioteca.</p>
                <a className="prg-go" href="/library">Minha biblioteca →</a></>}
          </div>)}
        </> : <>
          <span className="prg-label">✓ Recebido</span>
          <h1>Seu perrengue <em>está na disputa.</em></h1>
          <p>O {partner} escolhe até {rules.picks} histórias por dia até {deadline}. Se escolher a sua, ele publica o filme com seu crédito.</p>
        </>}
        {!wrongAccount && draft.text && <blockquote>{draft.text}{!order && <strong>{draft.name}</strong>}</blockquote>}
        {!order && pix && <><b>Quer o filme só para você, sem esperar a seleção?</b>{pix}</>}
        {alert}
        <button className="br-back" onClick={back}>{order ? 'Voltar à página' : 'Editar minha história'}</button>
      </section> : <div className="prg-stage">
        <div className="prg-copy">
          <span className="prg-label">Réveillon · até {deadline}</span>
          <h1>Conta o seu perrengue.<br/><em>Os melhores <span style={{ whiteSpace: 'nowrap' }}>ganham vida.</span></em></h1>
          <p>O {partner} escolhe até {rules.picks} histórias por dia. A Kineo faz o filme com IA e ele posta com seu nome ou @.</p>
          <form onSubmit={e => { e.preventDefault(); void act(true) }}>
            <div className="br-box">
              <textarea aria-label="Seu perrengue de Réveillon" ref={text} rows={3} value={draft.text} disabled={!!busy || !session}
                placeholder="Na virada, eu…" onChange={e => edit({ text: Array.from(e.target.value).slice(0, 300).join('') })} />
              <div><input aria-label="Nome ou Instagram para o crédito" value={draft.name} disabled={!!busy || !session}
                placeholder="Seu nome ou @ " maxLength={48} onChange={e => edit({ name: e.target.value })} />
                <span>{Array.from(draft.text).length} de 300</span></div>
            </div>
            <input className="br-trap" tabIndex={-1} aria-hidden="true" ref={trap} name="website" autoComplete="off" />
            <label><input type="checkbox" checked={draft.permission} disabled={!!busy || !session} onChange={e => edit({ permission: e.target.checked })} />
              O {partner} pode publicar minha história em filme. Não citei nomes de outras pessoas.</label>
            {alert}
            <button type="submit" className="prg-go" disabled={!session || !!busy || closed}>
              {busy === 'send' ? 'Conferindo o texto…' : 'Mandar de graça →'}
            </button>
            <small>Nem toda história vira filme.</small>
            {returning && pix && <p className="br-resume">Confira o texto e confirme o Pix na conta atual.</p>}
            {pix}
          </form>
        </div>
        <div className="br-gallery"><Scenes utms={utms} /><div className="br-steps">
          <span><b>1</b> Você conta</span><span><b>2</b> A gente filma</span><span><b>3</b> Ele posta</span>
        </div></div>
      </div>}
    </div>
  </main>
}
