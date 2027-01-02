'use client'

// KINEO-PREVIA-CENAS-2026-10-03 — a tela da prévia grátis (regras em lib/scenePreview.ts; travas no servidor em
// app/api/scene-preview). A pessoa vê o roteiro e as cenas em imagem; "Transformar em filme" grava o clique no servidor,
// guarda ideia + roteiro no navegador (lib/scenePreview PREVIA_RESUME_STORAGE_KEY) e leva aos planos. Depois de pagar, o
// aviso ScenePreviewResumeBanner (layout) devolve a pessoa ao Studio com o roteiro, a 1 clique de Gerar.
import { useCallback, useEffect, useState } from 'react'
import { readFilmRequest, saveRequestPreview } from '@/lib/create/pedidoNaAba2912'
import { editorForDraft, leaveFilmForLibrary } from '@/lib/create/libraryFilmDraft'
import { editorPlansHref } from '@/lib/create/editorAttemptClient'
import { validEditorFilmDraft, type GuestFilmDraft } from '@/lib/create/publicEditor'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { voiceModeFields, type FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import { UiLabel, useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { pickInterfaceCopy } from '@/lib/ui/interfaceLanguage'
import { PREVIA_COPY, PREVIA_IDEA_MAX, PREVIA_IDEA_MIN, previaIdentityFields } from '@/lib/scenePreview'
import { REGION_PAID_ONLY_PLANS_HREF } from '@/lib/freeFilmPolicy'
import { trackEvent } from '@/lib/analytics' // KINEO-FLUXO2-G-0411
import { previaResumeStudioHref, type PreviaResume } from '@/lib/previaDoEpisodio'
import type { LocalPreviewResume } from '@/components/ScenePreviewResumeBanner'
import { previaVoiceFields } from '@/lib/scenePreview' // KINEO-FLUXO2-G-0411
import { TRIAL_PEDIDO_CLAIM_PATH, TRIAL_PEDIDO_COPY, TRIAL_PEDIDO_PREVIA_EVENT, TRIAL_PEDIDO_TESTE } from '@/lib/trialPedido' // KINEO-FLUXO2-G-0411

type Scene = { label: string; text: string; image: string }
type Preview = { script: string; scenes: Scene[]; idea: string; language: string; previewId?: string }
type LocalRequest = { id: string; owner: string; draft: GuestFilmDraft; language: string }

const localCopy: Record<string, { edit: string; excerpt: string; failed: string }> = {
  en: { edit: 'Edit idea', excerpt: 'The preview uses the first {n} characters. The editor keeps the full text.', failed: 'Could not save your draft. Allow session storage and try again.' },
  es: { edit: 'Editar idea', excerpt: 'La vista previa usa los primeros {n} caracteres. El editor conserva el texto completo.', failed: 'No se pudo guardar el borrador. Permite el almacenamiento de sesión e inténtalo de nuevo.' },
  de: { edit: 'Idee ändern', excerpt: 'Die Vorschau nutzt die ersten {n} Zeichen. Der vollständige Text bleibt im Editor.', failed: 'Der Entwurf konnte nicht gespeichert werden. Erlaube den Sitzungsspeicher und versuche es erneut.' },
  fr: { edit: 'Modifier l’idée', excerpt: 'L’aperçu utilise les {n} premiers caractères. L’éditeur conserve le texte intégral.', failed: 'Impossible d’enregistrer le brouillon. Autorisez le stockage de session et réessayez.' },
  it: { edit: 'Modifica idea', excerpt: 'L’anteprima usa i primi {n} caratteri. L’editor conserva il testo completo.', failed: 'Impossibile salvare la bozza. Consenti l’archiviazione di sessione e riprova.' },
  ru: { edit: 'Изменить идею', excerpt: 'Для предпросмотра используются первые {n} символов. Полный текст остаётся в редакторе.', failed: 'Не удалось сохранить черновик. Разрешите хранение данных сеанса и повторите попытку.' },
  he: { edit: 'עריכת הרעיון', excerpt: 'בתצוגה המקדימה נעשה שימוש ב־{n} התווים הראשונים. הטקסט המלא נשמר בעורך.', failed: 'שמירת הטיוטה נכשלה. יש לאפשר אחסון נתוני הפעלה ולנסות שוב.' },
  nl: { edit: 'Idee aanpassen', excerpt: 'Het voorbeeld gebruikt de eerste {n} tekens. De volledige tekst blijft in de editor staan.', failed: 'Het concept kon niet worden opgeslagen. Sta sessieopslag toe en probeer het opnieuw.' },
  pl: { edit: 'Zmień pomysł', excerpt: 'Podgląd wykorzystuje pierwsze {n} znaków. Pełny tekst pozostaje w edytorze.', failed: 'Nie udało się zapisać szkicu. Zezwól na zapisywanie danych sesji i spróbuj ponownie.' },
}

const C = { card: 'var(--card)', border: '1px solid var(--border)', text: 'var(--text)', text2: 'var(--text2)', muted: 'var(--muted)', accent: 'var(--accent)', danger: 'var(--danger, #D93025)' }
const btn = (primary: boolean, disabled = false): React.CSSProperties => ({
  borderRadius: 12, padding: '12px 18px', fontSize: 15, fontWeight: 800, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.55 : 1,
  border: primary ? '1px solid var(--accent)' : C.border, background: primary ? 'var(--accent)' : C.card, color: primary ? 'var(--on-accent)' : C.text,
})

// KINEO-FLUXO2-G-0411 [fundador 04/11: "recomendações"] — aPedido: conta do lado "a pedido" do teste, com o filme grátis ainda por pedir (decidido no servidor, page.tsx). 2 das 3 primeiras saíram daqui para os planos sem nunca pedir o filme: para ela o botão principal pede o filme pela mesma rota da faixa e volta à geração com o roteiro; os planos viram link. As outras contas veem a tela de sempre.
import { savePreviewDraft } from '@/lib/retomadaDaPrevia'
import { escreverOrigemDoEpisodio } from '@/lib/proximoEpisodioLink'
import { voltaParaCaixa } from '@/lib/growth/ideiaDaPagina' // KINEO-PREVIA-LIMITE-FILME-0611
import PreviewPricingStrip from '@/components/PreviewPricingStrip' // KINEO-REGIAO-PAGA-1011 (3)
import { REGIAO_PAGA_1011_RELEASE } from '@/lib/growth/regiaoPaga1011' // KINEO-REGIAO-PAGA-1011 (3)

export default function ScenePreviewClient({ requestId, initialIdea, from, aPedido = false, filmLook: initialLook, lookChanged = false, publicLookEntry = false, voiceMode, originalScript: initialScript, parentVideoId, ownerId }: { requestId?: string; parentVideoId?: string | null; ownerId?: string; initialIdea: string; from: string; aPedido?: boolean; filmLook?: FilmLook; lookChanged?: boolean; publicLookEntry?: boolean; voiceMode?: FilmVoiceMode; originalScript?: string }) {
  const language = useInterfaceLanguage()
  const copy = pickInterfaceCopy(PREVIA_COPY, language)
  const labels = localCopy[useInterfaceLanguage('avisos')] ?? localCopy.en
  const scriptLanguage = language === 'pt' || language === 'es' ? language : 'en'
  const [idea, setIdea] = useState(initialIdea)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [left, setLeft] = useState<number | null>(null)
  const [received, setPreview] = useState<Preview | null>(null)
  const preview = received?.idea === idea ? received : null
  const [pedido, setPedido] = useState<'pronto' | 'indo' | 'falhou'>('pronto') // KINEO-FLUXO2-G-0411
  const [limite, setLimite] = useState(false) // KINEO-PREVIA-LIMITE-FILME-0611
  const [edited, setEdited] = useState(false)
  const copyPedido = pickInterfaceCopy(TRIAL_PEDIDO_COPY, language) // KINEO-FLUXO2-G-0411
  const [loaded, setLoaded] = useState<LocalRequest | null>(null)
  const local = loaded && loaded.id === requestId && loaded.owner === ownerId ? loaded : null
  const originalScript = local?.draft.verbatim ? idea : initialScript
  useEffect(() => {
    if (!requestId || !ownerId) return
    const saved = readFilmRequest(ownerId, requestId)
    if (!saved) { window.location.replace('/create/film?checkout_return=' + requestId); return }
    const previous = saved.preview
    setPreview(previous ?? null)
    setIdea(previous?.idea ?? saved.draft.text)
    setLoaded({ id: requestId, owner: ownerId, draft: saved.draft, language: saved.query.get('language') ?? 'en' })
  }, [ownerId, requestId])

  useEffect(() => {
    if (edited) return
    let active = true
    fetch('/api/scene-preview', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return
        if (typeof d.left === 'number') setLeft(d.left)
        // Volta à tela sem ideia nova: mostra a última prévia (ela não some ao recarregar nem em outro aparelho).
        if (!requestId && !initialIdea && d.last && typeof d.last.script === 'string') {
          setPreview({ ...previaIdentityFields(d.last.previewId), script: d.last.script, scenes: Array.isArray(d.last.scenes) ? d.last.scenes : [], idea: d.last.idea ?? '', language: d.last.language ?? 'en' })
          if (d.last.idea) setIdea(d.last.idea)
        }
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [initialIdea, requestId, ownerId, edited])

  const run = useCallback(async () => {
    setEdited(true); setBusy(true); setError(null)
    try {
      // Only the preview has a shorter input limit. Keep the editable text and the approved script intact.
      const excerpt = idea.slice(0, PREVIA_IDEA_MAX).replace(/[\uD800-\uDBFF]$/, '')
      const r = await fetch('/api/scene-preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idea: excerpt, language: local?.language ?? scriptLanguage }) })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.script) { setError(typeof j?.error === 'string' ? j.error : copy.refused.busy); if (j?.reason === 'daily_limit' || j?.reason === 'total_limit' || j?.reason === 'global_limit') setLimite(true); return }
      const result = { ...previaIdentityFields(j.previewId), script: j.script, scenes: j.scenes ?? [], idea, language: typeof j.language === 'string' ? j.language : scriptLanguage }
      if (local) saveRequestPreview(local.owner, local.id, result)
      setPreview(result)
      if (typeof j.left === 'number') setLeft(j.left)
    } catch {
      setError(copyPedido.failed)
    } finally {
      setBusy(false)
    }
  }, [idea, local, scriptLanguage, copy, copyPedido.failed])

  if (requestId && !local) return null

  const filmLook = local?.draft.look ?? initialLook
  const changed = local?.draft.look ? local.draft.look_changed === true : lookChanged
  function localDraft(order: LocalRequest, approved: Preview | null): GuestFilmDraft {
    const text = approved && !order.draft.verbatim ? approved.script : idea
    return { ...order.draft, text, verbatim: Boolean(approved) || order.draft.verbatim }
  }

  function editIdea() {
    if (!local) return
    const href = editorForDraft(local.owner, localDraft(local, null))
    if (href) window.location.assign(href)
    else setError(labels.failed)
  }

  function filmDraft(preview: Preview): LocalPreviewResume {
    const draft: PreviaResume = {
      ownerId, ...(parentVideoId && ownerId ? { parentVideoId } : {}),
      t: Date.now(), idea: originalScript || preview.idea || idea, script: preview.script, language: preview.language,
      ...(originalScript ? { script_mode: 'verbatim', preview_idea: preview.idea } : {}),
      ...(filmLook ? { look: filmLook, ...(changed && { look_changed: true }) } : {}), ...(filmLook && publicLookEntry ? { look_source: 'create_film' as const } : {}), ...voiceModeFields(voiceMode), ...previaIdentityFields(preview.previewId),
    }
    if (local && draft.previewId) {
      const { text, ...settings } = localDraft(local, preview)
      return { ...draft, script: text, ...previaVoiceFields(draft), editor: { previewId: draft.previewId, settings } }
    }
    return { ...draft, ...previaVoiceFields(draft) }
  }

  function toFilm(placement: string) {
    let plans = `${REGION_PAID_ONLY_PLANS_HREF}?from=scene_preview${preview?.previewId ? '&preview=' + encodeURIComponent(preview.previewId) : ''}`
    if (local) {
      try {
        // Without a reservation, the preview strip would show the last unrelated film on the account.
        if (!preview?.previewId) plans = REGION_PAID_ONLY_PLANS_HREF + '?from=create_film'
        // The approved copy has its own identity. The original request can still be edited separately.
        const id = preview?.previewId ?? crypto.randomUUID()
        const draft = localDraft(local, preview)
        if (!validEditorFilmDraft(draft) || !leaveFilmForLibrary(local.owner, draft, id)) return setError(labels.failed)
        const linked = editorPlansHref(plans, local.owner, 'film', id)
        if (linked === plans) return setError(labels.failed)
        plans = linked
      } catch { return setError(labels.failed) }
    }
    if (preview && (!local || preview.previewId)) savePreviewDraft(filmDraft(preview))
    void fetch('/api/scene-preview/cta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ placement, scenes: preview?.scenes.length ?? 0 }), keepalive: true }).catch(() => undefined)
    if (local) saveRequestPreview(local.owner, local.id, null)
    window.location.href = plans
  }

  // KINEO-FLUXO2-G-0411 — mesma rota da faixa: o servidor confere tudo e o cliente não manda nada. Quem já tinha pedido recebe ok e segue.
  async function pedirFilme() {
    if (pedido === 'indo') return
    const editor = local && editorForDraft(local.owner, localDraft(local, preview))
    if (local && !editor) return setError(labels.failed)
    setPedido('indo')
    void trackEvent(TRIAL_PEDIDO_PREVIA_EVENT, { test: TRIAL_PEDIDO_TESTE, language, scenes: preview?.scenes.length ?? 0, surface: preview ? 'preview' : 'preview_limit' })
    try {
      const res = await fetch(TRIAL_PEDIDO_CLAIM_PATH, { method: 'POST' })
      if (!res.ok) throw new Error(String(res.status))
      window.dispatchEvent(new Event('creditsChanged'))
      if (editor) { window.location.assign(editor); return }
      // KINEO-PREVIA-LIMITE-FILME-0611 — sem prévia na tela, a pessoa volta à caixa com a ideia escrita; o filme só começa no Generate dela.
      if (!preview) {
        if (parentVideoId && !originalScript && idea.trim()) {
          const params = new URLSearchParams({ prompt: idea })
          if (filmLook) params.set('look', filmLook)
          if (filmLook && changed) params.set('look_changed', '1')
          if (filmLook && publicLookEntry) params.set('look_source', 'create_film')
          const restoredVoice = voiceModeFields(voiceMode).voice_mode
          if (restoredVoice) params.set('voice_mode', restoredVoice)
          escreverOrigemDoEpisodio(params, parentVideoId)
          window.location.assign('/studio?' + params.toString())
          return
        }
        const fallback = originalScript ? previaResumeStudioHref(filmDraft({ idea, script: originalScript, language: scriptLanguage, scenes: [] })) : changed
          ? voltaParaCaixa(idea, filmLook, voiceModeFields(voiceMode).voice_mode, publicLookEntry, true)
          : voltaParaCaixa(idea, filmLook, voiceModeFields(voiceMode).voice_mode, publicLookEntry)
        window.location.assign(fallback ?? '/studio')
        return
      }
      window.location.assign(previaResumeStudioHref(filmDraft(preview)))
    } catch {
      setPedido('falhou')
    }
  }

  const tooShort = idea.trim().length < PREVIA_IDEA_MIN
  return (
    <div className="stu" style={{ padding: '30px clamp(16px, 2.4vw, 34px) 96px', display: 'grid', gap: 18, maxWidth: 980 }} data-kineo="scene-preview" data-from={from || undefined} data-previa={limite || left === 0 ? 'limite' : preview ? 'pronta' : 'escrever'}>
      <header>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: C.text, margin: '0 0 6px', letterSpacing: '-.01em' }}>{copy.title}</h1>
        <p style={{ fontSize: 15, color: C.text2, margin: 0, maxWidth: 680 }}>{copy.sub}</p>
      </header>

      <section style={{ display: 'grid', gap: 10, maxWidth: 720 }}>
        <label htmlFor="previa-idea" style={{ fontSize: 13, fontWeight: 700, color: C.text2 }}>{copy.ideaLabel}</label>
        <textarea id="previa-idea" value={idea} maxLength={local ? analyzePromptMaxChars(local.draft.verbatim ? 'verbatim' : 'ai') : PREVIA_IDEA_MAX} onChange={(e) => { setEdited(true); setIdea(e.target.value) }} rows={3}
          style={{ width: '100%', background: C.card, border: C.border, color: C.text, borderRadius: 12, padding: '12px 14px', fontSize: 15, fontFamily: 'inherit' }} />
        {local && idea.length > PREVIA_IDEA_MAX ? <small style={{ color: C.text2 }}>{labels.excerpt.replace('{n}', String(PREVIA_IDEA_MAX))}</small> : null}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" onClick={run} disabled={busy || tooShort || left === 0} style={btn(!preview, busy || tooShort || left === 0)}>{busy ? copy.working : copy.cta}</button>
          {local ? <button type="button" onClick={editIdea} style={btn(false)}>{labels.edit}</button> : null}
          {left !== null ? <span style={{ fontSize: 13, color: C.muted }}>{copy.left.replace('{n}', String(left))}</span> : null}
        </div>
        {error ? <p role="alert" style={{ margin: 0, color: C.danger, fontSize: 14 }}>{error === copyPedido.failed ? <UiLabel>{error}</UiLabel> : error}</p> : null}
        {/* KINEO-PREVIA-LIMITE-FILME-0611 [fundador 06/11: "sim"; caso glauciaag78] — acabou a prévia do dia e o filme grátis ainda está por pedir: o botão fica aqui, em vez de só recusar. */}
        {aPedido && !preview && (limite || left === 0) ? (
          <div style={{ display: 'grid', gap: 8, justifyItems: 'start' }} data-testid="scene-preview-limit">
            <button type="button" onClick={() => { void pedirFilme() }} disabled={pedido === 'indo'} style={btn(true, pedido === 'indo')} data-testid="scene-preview-limit-claim">{pedido === 'indo' ? copyPedido.working : copyPedido.claim}</button>
            {pedido === 'falhou' ? <p role="alert" style={{ margin: 0, color: C.danger, fontSize: 14 }}>{copyPedido.failed}</p> : null}
          </div>
        ) : null}
        {/* KINEO-REGIAO-PAGA-1011 (3) — recusada pelo limite: além da recusa, a última prévia da pessoa + o Starter (a faixa do /pricing; o servidor decide quem vê). */}
        {local && !aPedido && !preview && (limite || left === 0) && idea.trim()
          ? <button type="button" onClick={() => toFilm('preview_limit')} style={btn(true)} data-testid="scene-preview-limit-plans">{copy.toFilm} →</button>
          : null}
        {!local && (!edited || (limite && !received)) && !aPedido && !preview && (limite || left === 0) && REGIAO_PAGA_1011_RELEASE !== 'off' ? <PreviewPricingStrip surface="preview_limit" /> : null}
      </section>

      {preview ? (
        <>
          <section aria-label={copy.scenesTitle}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: C.text, margin: '0 0 10px' }}>{copy.scenesTitle}</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>
              {preview.scenes.map((s, i) => (
                <li key={`${s.label}-${i}`} style={{ border: C.border, borderRadius: 14, overflow: 'hidden', background: C.card }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image} alt={s.text.slice(0, 120)} style={{ width: '100%', aspectRatio: '9 / 16', objectFit: 'cover', display: 'block', background: '#000' }} />
                  <p style={{ margin: 0, padding: '8px 10px', fontSize: 13, color: C.text2, lineHeight: 1.45 }}>{s.text}</p>
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 12, color: C.muted, margin: '10px 0 0', maxWidth: 720 }}>{copy.honest}</p>
          </section>

          <section aria-label={copy.scriptTitle} style={{ maxWidth: 720 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: C.text, margin: '0 0 8px' }}>{copy.scriptTitle}</h2>
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 14, lineHeight: 1.55, color: C.text2, background: C.card, border: C.border, borderRadius: 12, padding: 14, margin: 0 }}>{originalScript ?? preview.script.replace(/\[[^\]]*\]\s*/g, '')}</pre>
          </section>

          <section style={{ display: 'grid', gap: 6, maxWidth: 720 }}>
            {aPedido ? (
              <>
                <button type="button" onClick={() => { void pedirFilme() }} disabled={pedido === 'indo'} style={btn(true, pedido === 'indo')} data-testid="scene-preview-claim">{pedido === 'indo' ? copyPedido.working : copyPedido.claim} →</button>
                {pedido === 'falhou' ? <p role="alert" style={{ margin: 0, color: C.danger, fontSize: 14 }}>{copyPedido.failed}</p> : null}
                <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>{copyPedido.previewHint}</p>
                <a href={`${REGION_PAID_ONLY_PLANS_HREF}?from=scene_preview`} onClick={(e) => { e.preventDefault(); toFilm('preview_plans') }} data-testid="scene-preview-plans" style={{ fontSize: 13, color: C.text2, width: 'max-content', maxWidth: '100%' }}>{copyPedido.plans}</a>
              </>
            ) : (
              <>
                <button type="button" onClick={() => toFilm('preview')} style={btn(true)} data-testid="scene-preview-to-film">{copy.toFilm} →</button>
                <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>{copy.toFilmHint}</p>
              </>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}
