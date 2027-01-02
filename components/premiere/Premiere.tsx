'use client'

// KINEO-ESTREIA-3110 — "a espera vira a estreia" (fundador 31/10: "genérico, padrão… para todos os lugares onde a
// pessoa vai gerar alguma coisa, a mesma UX… não vai ficar só nos filmes").
//
// Por quê (14 dias medidos em 31/10): 263 receberam o vídeo, 167 (59%) saíram da aba durante a espera, 101 (38%)
// baixaram, 4 fizeram o filme seguinte. O produto entrega — a pessoa é que já foi embora.
//
// Três peças, as mesmas em Filme, Clipes, Imagens, Áudio, Ads, Animate, Avatar, Desenho e Espaços:
//   1. <PremiereStage>  a sala ao vivo: um cartão por cena/imagem/variação que vira o resultado real assim que fica
//      pronto, a linha "o que vem agora", barra e tempo honesto;
//   2. <PremiereNotify> "me avise quando ficar pronto": pede a permissão SÓ no clique da pessoa; quem avisa de fato é
//      o useReadyBeacon (título da aba + notificação do sistema), que já existia;
//   3. <PremiereResult> a estreia: o resultado toca sozinho, Download grande, Compartilhar e o "próximo" já sugerido.
//      O próximo só PREENCHE a tela — o crédito sai quando a pessoa confirma lá.
//
// Só tela: nenhum motor, cobrança ou rota muda. Cada tela entrega os dados que o polling dela já recebe.

import { ShareGlyph } from '../library/CinemaHero'
import '../create/cartoon-screen.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { trackEvent } from '@/lib/analytics'
import { useNaLingua } from '@/components/NaLingua'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { esperaVoltaCopy } from '@/lib/ui/esperaVolta0201'
import { aparelhoIOS, downloadVideoFile } from '@/lib/videoDownload' // KINEO-ESTREIA-DOWNLOAD-1911
import { estreiaBaixaPeloModulo, nomeDoVideoDaEstreia, superficieDaEstreia } from '@/lib/premiereDownload' // KINEO-ESTREIA-DOWNLOAD-1911
import { useReadyBeacon } from '@/components/video/useReadyBeacon'
import { inscreverAviso2712, podeInscrever2712 } from '@/lib/inscricaoDoAviso2712' // AVISO-DE-PRONTO-2712
import type { FotoDaEspera } from '@/lib/growth/fotosDaEspera2712' // FOTO-NA-ESPERA-2712
import { CONVITE_AVISO_RECUSA, CONVITE_AVISO_RECUSADO_KEY, CONVITE_AVISO_TEXTO, FILME_PRONTO_0912_VERSION, estadoDoConvite } from '@/lib/growth/filmeProntoAviso0912' // KINEO-FILME-PRONTO-0912
import s from './premiere.module.css'
import { Espera3112, type Wait } from '@/components/fluxoA/Espera3112'
import { EsperaNoFluxo } from '@/components/fluxoA/Espera'
import Pergunta from './Pergunta0201'
import { PERGUNTA_DA_IA_0201 } from '@/lib/growth/pergunta0201'
import EsperaPerguntas0511 from './EsperaPerguntas0511' // KINEO-PERGUNTAS-NA-ESPERA-0511

export type PremiereSurface =
  | 'film' | 'clip' | 'image' | 'audio' | 'ads' | 'animate' | 'avatar' | 'cartoon' | 'spaces' | 'thumbnail' | 'podcast'
export type PremiereMediaKind = 'video' | 'image' | 'audio'
export type PremiereItemStatus = 'waiting' | 'working' | 'ready' | 'failed'

export interface PremiereItem {
  key: string
  /** "Scene 2", "Image 3", "Variation B". */
  label: string
  status: PremiereItemStatus
  url?: string | null
  /** Quadro de referência antes do resultado (still da cena, foto enviada). */
  posterUrl?: string | null
  /** KINEO-CAPA-CONFERIDA-3011 — a capa passou pelo moderador (régua do filtro de nudez): no palco desfocado ela aparece nítida. */
  posterLimpo?: boolean
  kind?: PremiereMediaKind
}

export interface PremiereNext {
  /** "Episode 2 is already written". */
  label: string
  title: string
  hint?: string
  cta: string
  href?: string
  onClick?: () => void
}

const NOUN: Record<PremiereSurface, string> = {
  film: 'film', clip: 'clip', image: 'image', audio: 'audio', ads: 'ad', animate: 'animation',
  avatar: 'video', cartoon: 'cartoon', spaces: 'video', thumbnail: 'thumbnail', podcast: 'video',
}

/** Título da aba quando fica pronto — o mesmo aviso em todas as telas. */
export function usePremiereBeacon(ready: boolean, surface: PremiereSurface, steady = false) {
  useReadyBeacon(ready, `✓ Your ${NOUN[surface]} is ready`, `Your ${NOUN[surface]} is ready`, { surface, steady })
}

function useOnce(fn: () => void, when: boolean) {
  const done = useRef(false)
  useEffect(() => {
    if (!when || done.current) return
    done.current = true
    fn()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [when])
}

type Perm = 'unsupported' | 'default' | 'granted' | 'denied'
function readPerm(): Perm {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
    return Notification.permission as Perm
  } catch { return 'unsupported' }
}

// KINEO-FILME-PRONTO-0912 [dono 09/12] — o convite discreto "Notify me when it's ready", que a pessoa pode recusar
// ("No thanks" esconde e não volta). A permissão do navegador só é pedida no clique dela, nunca sozinha.
function readDeclined(): boolean {
  try { return localStorage.getItem(CONVITE_AVISO_RECUSADO_KEY) === '1' } catch { return false }
}

type Timing = { actor?: string; photoSeen?: boolean; internal?: boolean; id: string; start: number; email: boolean }
function supportsFilmPush() {
  try {
    if (!podeInscrever2712() || typeof Notification.requestPermission !== 'function') return false
    return !aparelhoIOS() || window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
  } catch { return false }
}
const shown = new Set<string>()
function timedMeta(timing?: Timing) {
  return timing ? { attempt_id: timing.id, seconds: Math.max(0, Math.floor((Date.now() - timing.start) / 1000)) } : {}
}

export function PremiereNotify({ surface, steady, timing }: { surface: PremiereSurface; steady?: boolean; timing?: Timing }) {
  const copy = esperaVoltaCopy[useInterfaceLanguage('avisos')]
  const invite = useRef<HTMLSpanElement>(null)
  const [asking, ask] = useState(false)
  const [checked, check] = useState(false)
  const [perm, setPerm] = useState<Perm>('unsupported')
  const [declined, setDeclined] = useState(false)
  // AVISO-DE-PRONTO-2712 — o aviso que chega com a página fechada depende da inscrição. Sem ela, a tela só promete o que a aba faz sozinha.
  const [inscrito, setInscrito] = useState(false)
  const inscrever = async (aoApertar: boolean) => {
    const ok = await inscreverAviso2712()
    setInscrito(ok)
    if (aoApertar) void trackEvent('premiere_notify_push', { surface, ok, version: FILME_PRONTO_0912_VERSION })
  }
  useEffect(() => {
    const confere = () => { const agora = readPerm(); setPerm(agora); if (agora === 'granted') void inscrever(false) }
    confere(); setDeclined(readDeclined())
    check(true)
    // A resposta pode vir de outro lugar da tela (a caixinha antes de gerar) com esta sala já aberta.
    let vivo = true, estado: PermissionStatus | null = null
    void navigator.permissions?.query({ name: 'notifications' as PermissionName }).then((s) => { if (vivo) { estado = s; s.addEventListener('change', confere) } }).catch(() => {})
    return () => { vivo = false; estado?.removeEventListener('change', confere) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const naLingua = useNaLingua(), noun = NOUN[surface]
  const estado = estadoDoConvite(perm, declined, inscrito)
  const canPush = !timing || (checked && supportsFilmPush())
  const visible = checked && canPush && estado === 'convite'
  useEffect(() => {
    const node = invite.current
    if (!timing || !node || !visible) return
    const key = 'kineo:invite:0201:' + timing.id
    const record = () => {
      if (document.hidden || shown.has(key)) return
      const rect = node.getBoundingClientRect()
      if (!rect.height || rect.bottom <= 0 || rect.top >= window.innerHeight) return
      shown.add(key)
      try {
        if (sessionStorage.getItem(key)) return
        sessionStorage.setItem(key, '1')
      } catch { /* in-memory deduplication still applies */ }
      void trackEvent('premiere_notify_shown', { surface, ...timedMeta(timing), version: FILME_PRONTO_0912_VERSION })
    }
    record()
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(record)
    observer?.observe(node)
    document.addEventListener('visibilitychange', record)
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', record) }
  }, [visible, surface, timing?.id, timing?.start])
  if (timing) {
    if (!checked) return null
    if (!canPush || estado !== 'convite') {
      const fallback = estado === 'ligado' ? <span className="ew-enabled" role="status">✓ {copy.on}</span>
        : estado === 'nada' ? null : <span className="ew-fallback">{copy.tab}{timing.email && <> {copy.mail}</>}</span>
      if (timing.actor && timing.photoSeen && !asking && surface === 'film' &&
          (PERGUNTA_DA_IA_0201 === 'public' || (PERGUNTA_DA_IA_0201 === 'internal' && timing.internal))) {
        return <Pergunta key={timing.actor} actor={timing.actor} fallback={fallback} />
      }
      return fallback
    }
  }
  if (estado === 'ligado') {
    return naLingua(<span className={`${s.btn} ${s.btnOn}`} role="status">✓ We&apos;ll ping you when your {noun} is ready</span>)
  }
  if (estado === 'aba') {
    if (steady) return null
    return naLingua(<span key="aba" className={s.foot}>This tab will flash when your {noun} is ready.</span>)
  }
  if (estado === 'nada') return null
  return naLingua(
    <span ref={invite} className={s.notifyInvite} data-notify-invite="">
      <button
        type="button"
        disabled={asking}
        className={s.btn}
        onClick={async () => {
          ask(true)
          let next: Perm = 'default'
          try { next = (await Notification.requestPermission()) as Perm } catch { next = readPerm() }
          setPerm(next)
          void trackEvent('premiere_notify_opted', { surface, permission: next, ...timedMeta(timing), version: FILME_PRONTO_0912_VERSION })
          if (next === 'granted') await inscrever(true)
          ask(false)
        }}
      >
        {timing ? <><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 6-2.5 8h17C20.5 15 18 15 18 9M10 20q2 2 4 0" /></svg>{copy.notify}</> : <><span aria-hidden="true">🔔</span> {CONVITE_AVISO_TEXTO}</>}
      </button>
      <button
        type="button"
        className={s.notifyDecline}
        disabled={asking}
        onClick={() => {
          try { localStorage.setItem(CONVITE_AVISO_RECUSADO_KEY, '1') } catch { /* sem storage: some só nesta tela */ }
          setDeclined(true)
          void trackEvent('premiere_notify_declined', { surface, version: FILME_PRONTO_0912_VERSION })
        }}
      >
        {timing ? copy.no : CONVITE_AVISO_RECUSA}
      </button>
    </span>
  )
}

// KINEO-ESPERA-SEM-SOM-1112 [dono 11/12: "to ouvindo varias coisas do zoologico ao mesmo tempo desse video... tira"] — no palco da espera a
// cena toca sempre muda. A miniatura mora dentro de um botão: o toque nela ligava o som do clipe e ele seguia em loop; com duas ou três
// tocadas, os clipes (o motor já grava som ambiente) tocavam juntos. O som do filme é a voz e a música, que chegam no filme pronto.
function ItemTile({ item, kind, failedLabel, mudo = false }: { item: PremiereItem; kind: PremiereMediaKind; failedLabel: string; mudo?: boolean }) {
  const [muted, setMuted] = useState(true)
  const k = item.kind ?? kind
  const cls = item.status === 'ready' ? s.itemReady : item.status === 'working' ? s.itemWorking : item.status === 'failed' ? s.itemFailed : s.itemWaiting
  const dot = item.status === 'ready' ? s.dotReady : item.status === 'working' ? s.dotWorking : item.status === 'failed' ? s.dotFailed : ''
  const word = item.status === 'ready' ? 'ready' : item.status === 'working' ? 'making…' : item.status === 'failed' ? failedLabel : 'next'
  const ready = item.status === 'ready' && item.url
  return (
    <div className={`${s.item} ${cls} ${k === 'audio' ? s.audioItem : ''}`}>
      {ready && k === 'video' ? (
        <video
          src={item.url!}
          poster={item.posterUrl ?? undefined}
          autoPlay
          loop
          muted={mudo || muted}
          playsInline
          onClick={mudo ? undefined : () => setMuted((m) => !m)}
          aria-label={mudo ? item.label : `${item.label} — tap for sound`}
        />
      ) : ready && k === 'image' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.url!} alt={item.label} loading="lazy" />
      ) : ready && k === 'audio' ? (
        <audio src={item.url!} controls preload="none" style={{ width: '100%' }} />
      ) : item.posterUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={s.poster} src={item.posterUrl} alt="" aria-hidden="true" />
      ) : null}
      {k !== 'audio' && (
        <span className={s.badge} title={`${item.label} · ${word}`}><span className={`${s.dot} ${dot}`} aria-hidden="true" /><span className={s.badgeText}><span className={s.badgeFull}>{item.label}<span className={s.badgeWord}>{' · ' + word}</span></span><span className={s.badgeShort}>{item.label.match(/\d+$/)?.[0] ?? item.label}</span></span></span>
      )}
    </div>
  )
}

export function PremiereStage(props: {
  earlyNotify?: (id: string, start: number, photoSeen: boolean) => ReactNode
  wait3112?: Wait
  firstLook?: ReactNode
  surface: PremiereSurface
  title: string
  kicker?: string
  items: PremiereItem[]
  kind?: PremiereMediaKind
  /** CSS aspect-ratio dos cartões ("9 / 16", "1 / 1", "16 / 9"). */
  ratio?: string
  wide?: boolean
  now?: { label: string; text: string } | null
  /** 0–100; null esconde a barra. */
  progress?: number | null
  /** Ex.: "About 2 min left · you can close this tab". */
  footnote?: string
  /** Só no 'fluxo': quanto costuma demorar, já na preparação, quando a nota ainda pede para manter a aba aberta. */
  wait?: string | null
  /** Só no 'fluxo': o pedido já foi aceito, então a espera diz que a página pode ser fechada e onde o filme aparece. */
  canLeave?: boolean
  notify?: boolean
  /** Palavra do cartão que falhou: "retrying" onde a tela refaz sozinha (Filme), "failed" onde não refaz. */
  failedLabel?: string
  afterTitle?: ReactNode
  children?: ReactNode
  /** KINEO-UM-QUADRO-3011 [dono 30/11] — 'palco' (só o Filme): o título vem do cartão de fora; aqui UMA frase de estado com UMA barra, a
   *  cena mais recente grande em 9:16 e as outras numa fileira de miniaturas com rolagem lateral (nunca a parede de 10 cartões grandes).
   *  As outras telas continuam na 'grade'. */
  layout?: 'grade' | 'palco' | 'fluxo'
  /** A frase única do palco ("Filming your scenes"); sem ela, o texto da linha "now". */
  status?: string | null
  /** KINEO-UM-QUADRO-3011 [CEO 30/11, segurança] — prévia desfocada: a cena solta ainda não passou pelo filtro de nudez (ele confere o filme montado). */
  desfocarPrevia?: boolean
  /** FOTO-NA-ESPERA-2712 — as fotos do próprio filme já conferidas, antes de o pedido voltar (só no layout 'fluxo'). */
  historia?: ReactNode
  pronto?: boolean
  fotos?: readonly FotoDaEspera[]
}) {
  const { surface, items, kind = 'video' } = props
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const shownAt = useRef<number>(Date.now())
  const ready = props.wait3112 ? Number(!!props.wait3112.checkedClip) : items.filter((i) => i.status === 'ready').length
  const total = items.length
  useOnce(() => { shownAt.current = Date.now(); void trackEvent('premiere_shown', { surface, items: total }) }, true)
  useOnce(() => void trackEvent('premiere_first_reveal', { surface, items: total, seconds: Math.round((Date.now() - shownAt.current) / 1000) }), ready > 0)
  // FOTO-NA-ESPERA-2712 — quando a pessoa viu a primeira imagem nítida do próprio filme, e de onde ela veio.
  const fotos = props.layout === 'fluxo' ? props.fotos ?? [] : [], comCapa = items.some((i) => Boolean(i.posterUrl && (!props.desfocarPrevia || i.posterLimpo)))
  useOnce(() => void trackEvent('premiere_first_picture', { surface, seconds: Math.round((Date.now() - shownAt.current) / 1000), pictures: fotos.length, from: fotos.length ? 'early' : comCapa ? 'cover' : 'clip' }), fotos.length > 0 || comCapa || (ready > 0 && !props.desfocarPrevia))
  const pct = props.progress == null ? null : Math.max(3, Math.min(100, Math.round(props.progress)))
  if (props.wait3112 && (surface === 'film' || surface === 'cartoon')) {
    const covers = items.flatMap((item, i) => item.posterLimpo && item.posterUrl ? [{ cena: i + 1, url: item.posterUrl }] : [])
    return <Espera3112 key={props.wait3112.id} wait={props.wait3112} surface={surface}
      photos={[...fotos, ...covers]}
      earlyNotify={props.pronto ? undefined : props.earlyNotify}
      notify={!props.pronto && !props.earlyNotify && props.notify !== false ? <PremiereNotify surface={surface} steady /> : null} />
  }
  const perguntas = <>{surface === 'film' ? <EsperaPerguntas0511 /> : null}</> // KINEO-PERGUNTAS-NA-ESPERA-0511 — 1 clique, pulável, só na espera do filme
  if (props.layout === 'fluxo') return <EsperaNoFluxo firstLook={props.firstLook} rotulo={`Your ${NOUN[surface]} is being made`} frase={props.status ?? props.now?.text ?? props.title} titulo={props.title} agora={props.status ? props.now?.text : null}
    itens={items} prontas={ready} limpa={i => Boolean(i.posterLimpo && i.posterUrl)} proteger={Boolean(props.desfocarPrevia)} aviso={props.notify !== false ? <PremiereNotify surface={surface} /> : null}
    depoisDoTitulo={props.afterTitle} perguntas={perguntas} rodape={props.footnote} tempo={props.wait} pronto={props.pronto} historia={props.historia} podeSair={props.canLeave} fotos={fotos}>{props.children}</EsperaNoFluxo>
  if (props.layout === 'palco') {
    if (props.firstLook) return <>{props.firstLook}</>
    // a cena grande: a que a pessoa tocou na fileira; senão a mais recente pronta; senão a que está sendo filmada agora
    const ultimaPronta = [...items].reverse().find((i) => i.status === 'ready')
    const grande = items.find((i) => i.key === escolhida) ?? ultimaPronta ?? items.find((i) => i.status === 'working') ?? items[0]
    const ratio = { ['--premiere-ratio' as string]: props.ratio ?? '9 / 16' }
    // [CEO 30/11, depois do Gemini] a barra acompanha o número real: "6 of 10 ready" = 60%
    const pctPalco = total > 0 ? Math.round((ready / total) * 100) : pct
    // KINEO-CAPA-CONFERIDA-3011 — com a prévia protegida, a cena aparece pela CAPA conferida (nítida); o clipe, que não foi conferido, não aparece
    const limpa = (it: PremiereItem) => Boolean(props.desfocarPrevia && it.posterLimpo && it.posterUrl)
    const vista = (it: PremiereItem): PremiereItem => (limpa(it) ? { ...it, kind: 'image', url: it.status === 'ready' ? it.posterUrl : null } : it)
    return (
      <section className={`${s.stage} ${s.palco} ${props.desfocarPrevia ? s.palcoDesfocado : ''}`} aria-label={`Your ${NOUN[surface]} is being made`} aria-live="polite" data-premiere-layout="palco" data-premiere-desfocado={props.desfocarPrevia ? '' : undefined}>
        <div className={s.palcoEstado}>
          <p className={s.palcoFrase} data-premiere-status="">{props.status ?? props.now?.text ?? ''}</p>
        </div>
        {pctPalco != null && (
          <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pctPalco} data-premiere-pct={pctPalco}>
            <div className={s.barFill} style={{ width: `${Math.max(5, pctPalco)}%` }} />{/* KINEO-PRONTO-NO-AR-0112 [Gemini 01/12] — piso de 5% (só o desenho; aria-valuenow segue o número real) */}
          </div>
        )}
        {props.notify !== false && <div className={s.palcoRodape}><PremiereNotify surface={surface} /></div>}
        {props.afterTitle}
        {grande ? (
          <div className={s.palcoGrande} style={ratio} data-capa-limpa={limpa(grande) ? '' : undefined}>
            <ItemTile key={grande.key} item={vista(grande)} kind={kind} failedLabel={props.failedLabel ?? 'retrying'} mudo />
            {props.desfocarPrevia && !limpa(grande) ? <span className={s.palcoSelo}>Clear picture after the safety check</span> : null}
          </div>
        ) : null}
        {total > 1 && (
          <ul className={s.palcoFila} aria-label="Scenes" style={ratio}>
            {items.map((it) => (
              <li key={it.key}>
                <button type="button" className={s.palcoMini} data-capa-limpa={limpa(it) ? '' : undefined} data-atual={grande?.key === it.key ? '' : undefined} aria-pressed={grande?.key === it.key}
                  aria-label={`${it.label} · ${it.status === 'ready' ? 'ready' : it.status === 'working' ? 'filming' : it.status === 'failed' ? (props.failedLabel ?? 'retrying') : 'next'}`}
                  onClick={() => setEscolhida(it.key)}>
                  <ItemTile item={vista(it)} kind={kind} failedLabel={props.failedLabel ?? 'retrying'} mudo />
                </button>
              </li>
            ))}
          </ul>
        )}
        {props.children}
        {props.footnote ? <p className={s.foot}>{props.footnote}</p> : null}
      </section>
    )
  }
  return (
    <section className={s.stage} aria-label={`Your ${NOUN[surface]} is being made`} aria-live="polite">
      <div className={s.head}>
        <div style={{ minWidth: 0 }}>
          <p className={s.kicker}>{props.kicker ?? `Your ${NOUN[surface]} is being made`}</p>
          <h2 className={s.title}>{props.title}</h2>
        </div>
        {total > 1 && (
          <span key={ready} className={`${s.count} ${ready === total ? s.countReady : ''}`}>{ready} of {total} ready</span>
        )}
      </div>
      {props.afterTitle}
      {total > 0 && (
        // Todas as cenas numa fileira só (até 6; imagens largas até 4) — o cartão que sobra sozinho na 2ª linha parecia esquecido.
        <div
          className={s.grid}
          style={{
            ['--premiere-ratio' as string]: props.ratio ?? '9 / 16',
            gridTemplateColumns: `repeat(${Math.min(total, props.wide ? 4 : 6)}, minmax(0, 1fr))`,
          }}
        >
          {items.map((it) => <ItemTile key={it.key} item={it} kind={kind} failedLabel={props.failedLabel ?? 'retrying'} />)}
        </div>
      )}
      {props.now?.text ? (
        <div className={s.now}>
          <p className={s.nowLabel}>{props.now.label}</p>
          <p className={s.nowText}>{props.now.text}</p>
        </div>
      ) : null}
      {props.children}
      {perguntas}
      {props.notify !== false && <div className={s.actions}><PremiereNotify surface={surface} /></div>}
      {pct != null && (
        <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div className={s.barFill} style={{ width: `${pct}%` }} />
        </div>
      )}
      {props.footnote ? <p className={s.foot}>{props.footnote}</p> : null}
    </section>
  )
}

export function PremiereNextCard({ surface, next }: { surface: PremiereSurface; next: PremiereNext }) {
  const go = () => { void trackEvent('premiere_next_clicked', { surface }); next.onClick?.() }
  return (
    <div className={s.next}>
      <p className={s.nextLabel}>{next.label}</p>
      <p className={s.nextTitle}>{next.title}</p>
      {next.href ? (
        <a className={`${s.btn} ${s.btnAccent}`} href={next.href} onClick={go}>{next.cta}</a>
      ) : (
        <button type="button" className={`${s.btn} ${s.btnAccent}`} onClick={go}>{next.cta}</button>
      )}
      {next.hint ? <p className={s.nextHint}>{next.hint}</p> : null}
    </div>
  )
}

export function PremiereResult(props: {
  surface: PremiereSurface
  kind: PremiereMediaKind
  url: string
  posterUrl?: string | null
  title?: string
  /** "Ready · 61 s". */
  meta?: string
  onDownload?: () => void
  downloadHref?: string
  downloadLabel?: string
  shareLabel?: string
  premiereLabel?: string
  copiedLabel?: string
  cinemaTitle?: string
  cinemaLabel?: string
  next?: PremiereNext | null
  /** Coisas próprias da tela (variações, legenda, opções) entre o player e o próximo. */
  children?: ReactNode
  autoPlay?: boolean
  /** Há uma oferta logo abaixo: o download fica à vista, sem disputar o destaque com ela. */
  quietDownload?: boolean
}) {
  const { surface } = props
  const downloadClass = props.quietDownload ? s.btn : `${s.btn} ${s.btnPrimary}`
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [shared, setShared] = useState(false)
  useOnce(() => void trackEvent('premiere_ready_seen', { surface, kind: props.kind }), true)
  useEffect(() => {
    const v = videoRef.current
    if (!v || props.autoPlay === false) return
    // A estreia começa com som quando o navegador deixa (a pessoa acabou de clicar em gerar); senão, mudo.
    v.muted = false
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}) })
  }, [props.url, props.autoPlay])
  const download = () => {
    void trackEvent('premiere_download_clicked', { surface, kind: props.kind })
    props.onDownload?.()
  }
  // KINEO-ESTREIA-DOWNLOAD-1911 — o vídeo com link (clipe do Studio, desenho, podcast) baixa pelo módulo único: folha "Salvar vídeo" no iPhone, blob com
  // nome no computador e no Android, eventos video_download_*. Os eventos da tela (onDownload) continuam saindo como antes.
  const peloModulo = estreiaBaixaPeloModulo(props.kind, props.downloadHref)
  const baixarVideo = () => {
    download()
    if (!props.downloadHref) return
    void downloadVideoFile({ url: props.downloadHref, filename: nomeDoVideoDaEstreia(props.title, surface), exportType: 'current_asset', surface: superficieDaEstreia(surface), extra: { premiere: true } })
  }
  const share = async () => {
    void trackEvent('premiere_share_clicked', { surface })
    try {
      // KINEO-REMIX-PAGINAS-3110 — esta estreia compartilha o arquivo (clipe, imagem, áudio não têm página pública /v/);
      // a assinatura vai junto no texto do compartilhamento, para quem recebe saber de onde veio. O filme narrado tem
      // a página pública com "Make your own version" (tela de pronto do /generate → "Create a public watch page").
      if (navigator.share) { await navigator.share({ title: props.title ?? 'Made with Kineo', text: 'Made with Kineo — usekineo.com', url: props.url }); return }
      await navigator.clipboard.writeText(props.url)
      setShared(true)
      setTimeout(() => setShared(false), 2200)
    } catch { /* cancelado pela pessoa */ }
  }
  if (surface === 'cartoon' && props.cinemaTitle && props.kind === 'video' && peloModulo) {
    return <section className="kc-cartoon" aria-label={props.title}>
      <div className="kc-watch">
        <div className="kc-screen">
          <video key={props.url} ref={videoRef} src={props.url} controls playsInline
            preload="auto" aria-label={props.cinemaTitle} />
        </div>
        <div className="kc-save">
          <button type="button" onClick={baixarVideo}>
            <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" fill="none" aria-hidden="true">
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>{props.downloadLabel ?? 'Download'}
          </button>
          <button type="button" aria-label={props.shareLabel ?? 'Share'} onClick={share}>{shared ? '✓' : <ShareGlyph />}</button>
        </div>
      </div>
      <div className="kc-more">
        <header className="kc-premiere-id">
          {props.posterUrl && <img src={props.posterUrl} alt="" width="52" height="52" />}
          <div><span>{props.cinemaLabel} · {props.meta}</span><h2>{props.cinemaTitle}</h2></div>
        </header>
        {props.children}
        {props.next ? <PremiereNextCard surface={surface} next={props.next} /> : null}
      </div>
    </section>
  }
  return (
    <section className={s.result} aria-label="Premiere">
      <div className={s.head}>
        <div style={{ minWidth: 0 }}>
          <p className={s.kicker}>{props.premiereLabel ?? 'Premiere'}</p>
          {props.title ? <h2 className={s.title}>{props.title}</h2> : null}
        </div>
        {props.meta ? <span className={`${s.count} ${s.countReady}`}>{props.meta}</span> : null}
      </div>
      <div className={s.screen}>
        {props.kind === 'video' ? (
          <video ref={videoRef} src={props.url} poster={props.posterUrl ?? undefined} controls playsInline loop />
        ) : props.kind === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={props.url} alt={props.title ?? 'Your image'} />
        ) : (
          <audio src={props.url} controls autoPlay={props.autoPlay !== false} style={{ width: '100%', padding: 12 }} />
        )}
      </div>
      <div className={s.actions}>
        {peloModulo ? (
          <button type="button" data-film-download="" className={downloadClass} style={{ flex: 1 }} onClick={baixarVideo}>
            ⬇ {props.downloadLabel ?? 'Download'}
          </button>
        ) : props.downloadHref ? (
          <a className={downloadClass} style={{ flex: 1 }} href={props.downloadHref} download onClick={download}>
            ⬇ {props.downloadLabel ?? 'Download'}
          </a>
        ) : (
          <button type="button" className={downloadClass} style={{ flex: 1 }} onClick={download}>
            ⬇ {props.downloadLabel ?? 'Download'}
          </button>
        )}
        <button type="button" className={s.btn} onClick={share}>{shared ? '✓ ' + (props.copiedLabel ?? 'Link copied') : props.shareLabel ?? 'Share'}</button>
      </div>
      {props.children}
      {props.next ? <PremiereNextCard surface={surface} next={props.next} /> : null}
    </section>
  )
}
