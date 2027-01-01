'use client'

// KINEO-REGIAO-PAGA-1011 [fundador 10/11: "3 ações para a gente conseguir vender mais… ações sem dinheiro"]
// A faixa "seu filme + Starter": as cenas que a pessoa JÁ viu + o Starter em destaque (preço da tabela). Duas telas:
// o /pricing vindo da prévia (surface 'pricing') e a prévia recusada pelo limite (surface 'preview_limit'). O servidor decide
// tudo (app/api/scene-preview/pricing-strip); sem resposta "show" esta faixa não desenha nada — a tela de sempre.
// Na conferência da casa (qa) a faixa vem marcada "QA sample" / "only the Kineo team sees this".
import { useEffect, useState, type MouseEvent } from 'react'
import { openFilmCheckout as abrePagamento } from '@/lib/growth/openFilmCheckout2312' // SEM-TELA-NO-MEIO-2812
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { pickInterfaceCopy } from '@/lib/ui/interfaceLanguage'
import { draftForPreview, savePreviewDraft } from '@/lib/retomadaDaPrevia'
import type { PreviaResume } from '@/lib/previaDoEpisodio'
import { editorParam } from '@/lib/create/editorAttempt'
import { filmCheckoutAttempt, purchasedEditorHref } from '@/lib/create/editorAttemptClient'
import { editorDraftPath } from '@/lib/create/editorCheckoutReturn1112'
import { leaveFilmForLibrary } from '@/lib/create/libraryFilmDraft'
import { PREVIA_ENGINE_STUDIO_KEY, PREVIA_TARGET_SECONDS, previaIdentityFields, previaResumeScript, previaVoiceFields } from '@/lib/scenePreview'
import { REGIAO_PAGA_COPY, REGIAO_PAGA_STRIP_API, regiaoPagaFill, type RegiaoPagaScene, type RegiaoPagaSurface } from '@/lib/growth/regiaoPaga1011'
// KINEO-REGIAO-FILME-199-1011 [fundador 10/11: "1.99 1 filme!"] — com `film199` na resposta (o servidor decidiu: conta
// elegível com o interruptor 'public', ou a conferência da casa), o botão principal vira o filme avulso de 15 s (preço da fonte única) e o
// Starter desce para secundário. Preço, créditos e segundos vêm do servidor (fonte única lib/checkoutPricing.ts).
import { REGIAO_FILME_199_COPY, regiaoFilme199Fill, type RegiaoFilme199Offer } from '@/lib/growth/regiaoFilme199'
import { CARD_ENTRY_DRAFT_KEY, serializeCardEntryDraft } from '@/lib/growth/cardEntryResumeDraft'
import { WALL_V1_PACK_BALANCE_KEY } from '@/lib/growth/wallV1'

type Data = { show: true; qa: boolean; scenes: RegiaoPagaScene[]; idea: string; script: string; language: string; ownerId: string; previewId?: string; price: string; films: number; go: string; film199?: RegiaoFilme199Offer; /** janeiro de 2027: o 1º mês que o Starter cobra desta conta */ firstMonth?: string }

export default function PreviewPricingStrip({ surface = 'pricing' }: { surface?: RegiaoPagaSurface }) {
  const language = useInterfaceLanguage()
  const copy = pickInterfaceCopy(REGIAO_PAGA_COPY, language)
  const [data, setData] = useState<Data | null>(null)

  useEffect(() => {
    let alive = true
    const preview = surface === 'pricing' ? new URLSearchParams(window.location.search).get('preview') : null
    const selector = preview ? '&preview=' + encodeURIComponent(preview) : ''
    fetch(`${REGIAO_PAGA_STRIP_API}?surface=${surface}${selector}`, { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d && d.show === true && Array.isArray(d.scenes) && typeof d.go === 'string') setData(d as Data) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [surface])

  if (!data) return null
  const comPrimeiroMes = (frase: string) => data.firstMonth ? frase.replace('{first}', data.firstMonth).replace('{price}', data.price) : data.price
  const v = { price: comPrimeiroMes(copy.firstThen), films: data.films }
  // A retomada depois de pagar (ScenePreviewResumeBanner) lê esta chave — a mesma que o "Turn into a film" grava.
  const saveResume = () => {
    if (data.qa || !data.script.trim()) return
    if (!data.ownerId) return
    const prior = data.previewId ? draftForPreview(data.ownerId, data.previewId) : null
    const saved: PreviaResume = {
      ...(prior ?? { idea: data.idea, script: data.script, language: data.language }),
      ownerId: data.ownerId, previewId: data.previewId, t: Date.now(),
    }
    savePreviewDraft(saved)
    return saved
  }
  // KINEO-REGIAO-FILME-199-1011 — o filme avulso volta a /studio/create?resume=wall_v1 (a volta do pacote, que espera o
  // crédito cair): o rascunho dessa volta vive no sessionStorage DESTA aba, então o roteiro vai junto, no motor e na
  // duração do filme comprado. Conferência da casa nunca grava nada.
  const film = data.film199 && typeof data.film199.go === 'string' ? data.film199 : null
  const saveFilmResume = () => {
    const saved = saveResume()
    if (!film || film.qa || !saved) return
    try {
      const { voice_mode, preview_style } = previaVoiceFields(saved, film.seconds)
      sessionStorage.setItem(CARD_ENTRY_DRAFT_KEY, serializeCardEntryDraft({ prompt: previaResumeScript(saved), quality: 'cinematic_ai', duration: film.seconds, mode: 'cinematic_ai', engine: 'seedance', ownerId: saved.ownerId, at: Date.now(), voiceMode: voice_mode, previewStyle: preview_style, scriptMode: voice_mode ? 'verbatim' : undefined }))
      if (typeof film.balance === 'number' && film.balance >= 0) sessionStorage.setItem(WALL_V1_PACK_BALANCE_KEY, String(film.balance))
    } catch { /* sem armazenamento: o aviso da prévia no painel leva ao mesmo roteiro */ }
  }
  // SEM-TELA-NO-MEIO-2812 — um toque abre o pagamento; em outra aba, ou sem JavaScript, o link segue como sempre.
  const abre = (guarda: () => PreviaResume | void) => (e?: MouseEvent<HTMLAnchorElement>) => {
    const saved = guarda()
    if (!e || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    let href = e.currentTarget.getAttribute('href') ?? data.go
    // Só o Starter retorna o roteiro aqui. A compra avulsa tem a própria volta.
    if (saved && saved.ownerId) {
      try {
        const id = previaIdentityFields(saved.previewId).previewId ?? crypto.randomUUID()
        const plans = new URLSearchParams(window.location.search)
        // The editor already saved the approved script and its full settings. Only reuse a ticket
        // for this exact preview and owner, never one from another visit to the pricing page.
        const linked = surface === 'pricing' && plans.getAll('preview').length === 1 && plans.get('preview') === id &&
          purchasedEditorHref(plans, saved.ownerId) === editorDraftPath('film', id)
        const settings = { engine: PREVIA_ENGINE_STUDIO_KEY, duration: PREVIA_TARGET_SECONDS, aspect: '9:16', language: saved.language, look: saved.look, ...(saved.look_changed === true && { look_changed: true }) }
        if (linked || leaveFilmForLibrary(saved.ownerId, {
          ...settings, text: previaResumeScript(saved), verbatim: true,
          dialogue: previaVoiceFields(saved).voice_mode === 'characters' ? settings : null,
          ...(saved.parentVideoId ? { origem: { episodioDe: saved.parentVideoId } } : {}),
        }, id)) {
          const attempt = filmCheckoutAttempt(saved.ownerId, id)
          if (attempt) href += '&' + editorParam + '=' + attempt
        }
      } catch { /* sem armazenamento, continua valendo a retomada pelo aviso */ }
    }
    void abrePagamento(href)
  }
  if (film) {
    const fc = pickInterfaceCopy(REGIAO_FILME_199_COPY, language)
    const fv = { price: film.price, seconds: film.seconds, starterPrice: v.price, films: data.films }
    return (
      <section
        data-kineo="region-preview-pricing"
        data-surface={surface}
        data-offer="film199"
        data-qa={data.qa || film.qa ? '1' : undefined}
        style={{ margin: '16px auto 0', maxWidth: 1080, padding: '16px', borderRadius: 14, border: data.qa || film.qa ? '2px dashed #d93025' : '1px solid rgba(41,151,255,.4)', background: 'linear-gradient(135deg, rgba(41,151,255,.14), rgba(41,151,255,.05))', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}
      >
        {data.qa || film.qa ? <div style={{ flex: '1 1 100%', fontSize: 12, fontWeight: 800, color: '#d93025', textTransform: 'uppercase', letterSpacing: '.04em' }}>{copy.qa}</div> : null}
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: 8, flex: '0 0 auto' }}>
          {data.scenes.map((s, i) => (
            <li key={`${s.label}-${i}`} style={{ width: 62, borderRadius: 8, overflow: 'hidden', background: '#000' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt={s.text.slice(0, 120)} style={{ width: '100%', aspectRatio: '9 / 16', objectFit: 'cover', display: 'block' }} />
            </li>
          ))}
        </ul>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em', color: 'var(--text2)' }}>{fc.kicker}</div>
          <div style={{ marginTop: 2, fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{regiaoFilme199Fill(fc.title, fv)}</div>
          {data.idea ? <div style={{ marginTop: 4, fontSize: 13, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>“{data.idea}”</div> : null}
          <div style={{ marginTop: 6, fontSize: 14, lineHeight: 1.5, color: 'var(--text2)' }}>{regiaoFilme199Fill(fc.body, fv)}</div>
        </div>
        <div style={{ display: 'grid', gap: 6, justifyItems: 'start', flex: '0 0 auto' }}>
          <a href={film.go} onClick={abre(saveFilmResume)} data-testid="region-film-199-cta" style={{ background: '#2997ff', color: '#000', borderRadius: 999, padding: '12px 18px', fontSize: 15, fontWeight: 800, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            {regiaoFilme199Fill(fc.cta, fv)}
          </a>
          <a href={data.go} onClick={abre(saveResume)} data-testid="region-preview-pricing-cta" style={{ fontSize: 13, color: 'var(--text2)' }}>
            {regiaoFilme199Fill(fc.starter, fv)}
          </a>
        </div>
      </section>
    )
  }
  return (
    <section
      data-kineo="region-preview-pricing"
      data-surface={surface}
      data-qa={data.qa ? '1' : undefined}
      style={{ margin: '16px auto 0', maxWidth: 1080, padding: '16px', borderRadius: 14, border: data.qa ? '2px dashed #d93025' : '1px solid rgba(41,151,255,.4)', background: 'linear-gradient(135deg, rgba(41,151,255,.14), rgba(41,151,255,.05))', display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}
    >
      {data.qa ? <div style={{ flex: '1 1 100%', fontSize: 12, fontWeight: 800, color: '#d93025', textTransform: 'uppercase', letterSpacing: '.04em' }}>{copy.qa}</div> : null}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: 8, flex: '0 0 auto' }}>
        {data.scenes.map((s, i) => (
          <li key={`${s.label}-${i}`} style={{ width: 62, borderRadius: 8, overflow: 'hidden', background: '#000' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={s.text.slice(0, 120)} style={{ width: '100%', aspectRatio: '9 / 16', objectFit: 'cover', display: 'block' }} />
          </li>
        ))}
      </ul>
      <div style={{ flex: '1 1 300px', minWidth: 0 }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{copy.title}</div>
        {data.idea ? <div style={{ marginTop: 4, fontSize: 13, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>“{data.idea}”</div> : null}
        <div style={{ marginTop: 6, fontSize: 14, lineHeight: 1.5, color: 'var(--text2)' }}>{regiaoPagaFill(copy.body, v)}</div>
      </div>
      <div style={{ display: 'grid', gap: 6, justifyItems: 'start', flex: '0 0 auto', ...(data.firstMonth ? { maxWidth: '100%' } : {}) }}>
        <a href={data.go} onClick={abre(saveResume)} data-testid="region-preview-pricing-cta" style={{ background: '#2997ff', color: '#000', borderRadius: 999, padding: '12px 18px', fontSize: 15, fontWeight: 800, textDecoration: 'none', ...(data.firstMonth ? { textAlign: 'center' } : { whiteSpace: 'nowrap' }) }}>
          {regiaoPagaFill(copy.cta, { ...v, price: comPrimeiroMes(copy.first) })}
        </a>
        {surface === 'pricing'
          ? <span style={{ fontSize: 12, color: 'var(--muted, var(--text2))' }}>{copy.other}</span>
          : <a href="/pricing?from=scene_preview" onClick={saveResume} style={{ fontSize: 13, color: 'var(--text2)' }}>{copy.seeAll}</a>}
      </div>
    </section>
  )
}
