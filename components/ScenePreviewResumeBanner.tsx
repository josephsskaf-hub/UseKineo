'use client'

import { useMensagem } from '@/components/Maestro2912'

// KINEO-PREVIA-CENAS-2026-10-03 — a volta em 1 clique depois de pagar. A prévia guardou ideia + roteiro no navegador
// (lib/scenePreview.ts PREVIA_RESUME_STORAGE_KEY) quando a pessoa clicou "Transformar em filme". O layout só monta isto
// para conta que JÁ pode fazer filme (pagou ou tem plano); com o roteiro guardado há menos de 14 dias, o aviso leva ao
// Studio com o roteiro, verbatim, no motor da prévia — a pessoa só aperta Gerar. Nada é gerado sozinho.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { pickInterfaceCopy } from '@/lib/ui/interfaceLanguage'
import { PREVIA_COPY } from '@/lib/scenePreview'

import { selectedPreviewDraft, dismissPreviewDraft } from '@/lib/retomadaDaPrevia'
import { previaResumeStudioHref, type PreviaResume } from '@/lib/previaDoEpisodio'
import { editorForDraft } from '@/lib/create/libraryFilmDraft'
import { validFilmDraftId, type GuestFilmDraft } from '@/lib/create/publicEditor'

export type LocalPreviewResume = PreviaResume & { editor?: { previewId: string; settings: Omit<GuestFilmDraft, 'text'> } }

export default function ScenePreviewResumeBanner({ ownerId }: { ownerId: string }) {
  const language = useInterfaceLanguage()
  const copy = pickInterfaceCopy(PREVIA_COPY, language)
  const [saved, setSaved] = useState<(LocalPreviewResume & { editorHref?: string | null }) | null>(null)
  useEffect(() => {
    const draft: LocalPreviewResume | null = selectedPreviewDraft(ownerId)
    if (!draft?.editor) { setSaved(draft); return }
    if (!ownerId || draft.ownerId !== ownerId || !validFilmDraftId(draft.previewId) || draft.previewId !== draft.editor.previewId) {
      setSaved(null)
      return
    }
    // The banner can outlive a checkout. Make a separate copy so opening it never consumes the receipt.
    const editorHref = editorForDraft(ownerId, { ...draft.editor.settings, text: draft.script })
    setSaved({ ...draft, editorHref })
  }, [ownerId])
  const mostrar = useMensagem('previa', !!saved && !!ownerId && saved.ownerId === ownerId)
  if (!mostrar || !saved || !ownerId || saved.ownerId !== ownerId) return null
  const href = saved.editor ? saved.editorHref : previaResumeStudioHref(saved)
  const clear = () => { dismissPreviewDraft(saved); setSaved(null) }
  return (
    <div role="status" data-kineo="scene-preview-resume" style={{ margin: '12px 16px 0', padding: '14px 16px', borderRadius: 12, border: '1px solid var(--accent)', background: 'var(--accent-soft, rgba(41,151,255,.08))', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ minWidth: 220, flex: '1 1 320px' }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)' }}>{copy.resumeTitle}</div>
        <div style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5, color: 'var(--text2)' }}>{copy.resumeBody}</div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {/* Abrir o link pode falhar ou usar outra aba. Só o descarte explícito apaga o roteiro. */}
        {href ? <Link href={href} prefetch={false} style={{ background: 'var(--accent)', color: 'var(--on-accent)', borderRadius: 999, padding: '11px 18px', fontSize: 14, fontWeight: 800, textDecoration: 'none', whiteSpace: 'nowrap' }}>{copy.resumeCta}</Link>
          : <textarea readOnly aria-label={copy.scriptTitle} value={saved.script} />}
        <button type="button" aria-label="Dismiss" onClick={clear} style={{ background: 'none', border: 0, color: 'var(--muted)', fontSize: 20, cursor: 'pointer', minWidth: 36, minHeight: 36 }}>×</button>
      </div>
    </div>
  )
}
