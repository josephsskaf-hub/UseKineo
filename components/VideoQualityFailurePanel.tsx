'use client'

import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { pickInterfaceCopy } from '@/lib/ui/interfaceLanguage'
import { shortNarrationExit, type VideoQualityFailure } from '@/lib/cinematic/qualityFailureUi'
import type { QualityFailureExit } from '@/lib/qualityFailureExit'

const COPY = {
  en: {
    title: 'This video needs a review',
    detail: 'We stopped before submitting the final film. We will not retry this attempt automatically.',
    refunded: 'Your credits were returned and this attempt was released. You can edit your idea before starting a new attempt.',
    noDebit: 'No credits were charged for this attempt. You can edit your idea before starting a new attempt.',
    pending: 'We could not confirm that this attempt and its credits are fully settled. Do not start it again yet. Contact support with the reference below.',
    reference: 'Attempt reference', edit: 'Edit my idea', support: 'Contact support', history: 'Open Library',
    // KINEO-S25-RECUSA-NA-TELA-2026-09-14 (Board, MOTORES-ESPECIFICOS-R6/R8) —
    // a recusa para o formato ganha nome e saída: trocar motor ou formato é
    // decisão da pessoa; a tela não altera nada sozinha e não promete
    // reaproveitar cena. R8: a frase fala DESTA TENTATIVA — o caminho saudável
    // do apresentador no S25 (TTS + Avatar) existe e foi provado; o que falhou
    // foi a voz desta tentativa. Alternativas são escolhas, não garantia de
    // que outro fornecedor funcione. Sem retry automático, sem preço, sem oferta.
    // KINEO-OMNI-FORA-2026-10-12 — as alternativas não citam mais o Omni Flash (fora da oferta) nas 3 línguas.
    engineTitle: 'We could not complete the presenter scene with Seedance 2.5',
    engineDetail: 'The presenter voice could not be prepared for this attempt, so we stopped rather than deliver a silent presenter. You can edit your idea for a narrated film without an on-camera presenter. Your text, length and engine have not been changed.',
    setAside: (n: number) => `${n} scene${n === 1 ? '' : 's'} had already started and ${n === 1 ? 'was' : 'were'} set aside. A new film starts from scratch at its normal price; those scenes are not reused.`,
    changeEngine: 'Change engine or format',
    // KINEO-SILENCIO-NA-TELA-2026-09-23 — the server's own count, said plainly.
    wordsTitle: 'Your script is a little short for this length',
    wordsDetail: (n: number) => `Some scenes would play with no narration, so we stopped before making the film. Add about ${n} more word${n === 1 ? '' : 's'} (one or two sentences) or choose a shorter length, then generate again. Your text is kept.`,
    addWords: 'Add words to my script',
  },
  es: {
    title: 'Este video necesita una revisión',
    detail: 'Detuvimos el proceso antes de enviar la película final. No repetiremos este intento automáticamente.',
    refunded: 'Tus créditos fueron devueltos y este intento quedó liberado. Puedes editar tu idea antes de iniciar un nuevo intento.',
    noDebit: 'No se cobraron créditos por este intento. Puedes editar tu idea antes de iniciar un nuevo intento.',
    pending: 'No pudimos confirmar que este intento y sus créditos estén totalmente resueltos. No lo inicies de nuevo todavía. Contacta con soporte e incluye la referencia de abajo.',
    reference: 'Referencia del intento', edit: 'Editar mi idea', support: 'Contactar con soporte', history: 'Abrir la Biblioteca',
    engineTitle: 'No pudimos completar la escena del presentador con Seedance 2.5',
    engineDetail: 'La voz del presentador no pudo prepararse en este intento, así que nos detuvimos en lugar de entregar un presentador mudo. Puedes editar tu idea para crear un video narrado sin presentador en cámara. Tu texto, duración y motor no han cambiado.',
    setAside: (n: number) => `${n} escena${n === 1 ? '' : 's'} ya ${n === 1 ? 'había' : 'habían'} empezado y ${n === 1 ? 'quedó' : 'quedaron'} apartada${n === 1 ? '' : 's'}. Un video nuevo empieza desde cero a su precio normal; esas escenas no se reutilizan.`,
    changeEngine: 'Cambiar motor o formato',
    wordsTitle: 'Tu guion es un poco corto para esta duración',
    wordsDetail: (n: number) => `Algunas escenas quedarían sin narración, así que nos detuvimos antes de hacer el video. Agrega unas ${n} palabra${n === 1 ? '' : 's'} más (una o dos frases) o elige una duración más corta y vuelve a generar. Tu texto se conserva.`,
    addWords: 'Agregar palabras a mi guion',
  },
  hi: {
    title: 'इस वीडियो की समीक्षा ज़रूरी है',
    detail: 'अंतिम फ़िल्म भेजने से पहले प्रक्रिया रोक दी गई। हम इस प्रयास को अपने आप दोबारा शुरू नहीं करेंगे।',
    refunded: 'आपके क्रेडिट वापस कर दिए गए हैं और यह प्रयास बंद हो गया है। नया प्रयास शुरू करने से पहले आप अपना विचार संपादित कर सकते हैं।',
    noDebit: 'इस प्रयास के लिए कोई क्रेडिट नहीं लिया गया। नया प्रयास शुरू करने से पहले आप अपना विचार संपादित कर सकते हैं।',
    pending: 'हम पुष्टि नहीं कर सके कि इस प्रयास और इसके क्रेडिट का निपटारा पूरा हो गया है। अभी इसे दोबारा शुरू न करें। नीचे दिए गए संदर्भ के साथ सहायता से संपर्क करें।',
    reference: 'प्रयास का संदर्भ', edit: 'मेरा विचार संपादित करें', support: 'सहायता से संपर्क करें', history: 'लाइब्रेरी खोलें',
    engineTitle: 'हम Seedance 2.5 के साथ प्रस्तुतकर्ता का दृश्य पूरा नहीं कर सके',
    engineDetail: 'इस प्रयास में प्रस्तुतकर्ता की आवाज़ तैयार नहीं हो सकी, इसलिए मूक प्रस्तुतकर्ता देने के बजाय हमने प्रक्रिया रोक दी। आप कैमरे पर प्रस्तुतकर्ता के बिना नैरेशन वाला वीडियो बनाने के लिए अपना विचार संपादित कर सकते हैं। आपका टेक्स्ट, अवधि और इंजन नहीं बदले गए हैं।',
    setAside: (n: number) => `${n} दृश्य पहले ही शुरू हो चुके थे और अलग रख दिए गए। नया वीडियो सामान्य कीमत पर शुरू से बनता है; वे दृश्य दोबारा उपयोग नहीं होते।`,
    changeEngine: 'इंजन या फ़ॉर्मैट बदलें',
    wordsTitle: 'इस अवधि के लिए आपकी स्क्रिप्ट थोड़ी छोटी है',
    wordsDetail: (n: number) => `कुछ दृश्य बिना वर्णन के चलते, इसलिए वीडियो बनाने से पहले हमने प्रक्रिया रोक दी। लगभग ${n} शब्द और जोड़ें (एक या दो वाक्य) या छोटी अवधि चुनें, फिर दोबारा बनाएँ। आपका टेक्स्ट सुरक्षित है।`,
    addWords: 'स्क्रिप्ट में शब्द जोड़ें',
  },
}

export default function VideoQualityFailurePanel({ failure, exit = null, onEdit }: { failure: VideoQualityFailure; exit?: QualityFailureExit | null; onEdit: () => void }) {
  const language = useInterfaceLanguage()
  const overrun = shortNarrationExit(failure, language)
  const defaults = pickInterfaceCopy(COPY, language)
  const copy = overrun ? { ...defaults, ...pickInterfaceCopy({
    en: { reference: 'Attempt reference', support: 'Contact support', history: 'Open Library' },
    es: { reference: 'Referencia del intento', support: 'Contactar con soporte', history: 'Abrir la biblioteca' },
    pt: { reference: 'Referência da tentativa', support: 'Falar com o suporte', history: 'Abrir a biblioteca' },
    fr: { reference: 'Référence de la tentative', support: 'Contacter le support', history: 'Ouvrir la bibliothèque' },
    it: { reference: 'Riferimento del tentativo', support: 'Contatta il supporto', history: 'Apri la raccolta' },
    de: { reference: 'Referenz des Versuchs', support: 'Support kontaktieren', history: 'Bibliothek öffnen' },
  }, language) } : defaults
  // Same support address as components/Footer.tsx and app/trust/page.tsx.
  // This opens the user's mail client; it never sends a message automatically.
  const supportHref = `mailto:support@usekineo.com?subject=${encodeURIComponent(`Video quality check — ${failure.generationId || 'reference unavailable'}`)}`
  const linkStyle = { color: '#83c5ff', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3, padding: '10px 0' } as const
  // A recusa do motor para o formato nomeia a causa e a saída; qualquer outra
  // razão mantém o cartão byte a byte como era.
  const engineExit = exit?.guidance === 'engine_or_format'
  const wordsToAdd = exit?.guidance === 'add_words' ? exit.wordsToAdd : null
  const setAside = exit?.acceptedScenes ?? 0
  return (
    <section role="alert" aria-labelledby="video-quality-failure-title" lang={language}
      style={{ background: '#181a20', border: '1px solid #756044', borderRadius: 16, padding: 24, marginBottom: 24, color: '#f5f5f7' }}>
      <p style={{ margin: '0 0 10px', color: '#e9bf79', fontSize: 12, fontWeight: 800, letterSpacing: '0.08em' }}>KINEO · QUALITY</p>
      <h2 id="video-quality-failure-title" style={{ margin: '0 0 12px', fontSize: 21, lineHeight: 1.3 }}>{overrun ? overrun.title : engineExit ? copy.engineTitle : wordsToAdd !== null ? copy.wordsTitle : copy.title}</h2>
      <p style={{ margin: '0 0 14px', color: '#c0c4ce', fontSize: 14, lineHeight: 1.6 }}>{overrun ? overrun.detail : engineExit ? copy.engineDetail : wordsToAdd !== null ? copy.wordsDetail(wordsToAdd) : copy.detail}</p>
      {setAside > 0 ? <p data-quality-set-aside="" style={{ margin: '0 0 14px', color: '#c0c4ce', fontSize: 14, lineHeight: 1.6 }}>{copy.setAside(setAside)}</p> : null}
      <p style={{ margin: '0 0 18px', color: '#f5f5f7', fontSize: 14, lineHeight: 1.6 }}>
        {overrun ? overrun.settled : failure.canEdit ? failure.noDebit ? copy.noDebit : copy.refunded : copy.pending}
      </p>
      {failure.generationId ? <p style={{ margin: '0 0 16px', fontSize: 12, color: '#a9afbc', overflowWrap: 'anywhere' }}>
        {copy.reference}: <code>{failure.generationId}</code>
      </p> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', alignItems: 'center' }}>
        {failure.canEdit ? <button type="button" onClick={onEdit}
          style={{ background: '#2997ff', color: '#fff', border: 0, borderRadius: 10, minHeight: 44, padding: '10px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>{overrun ? overrun.edit : engineExit ? copy.changeEngine : wordsToAdd !== null ? copy.addWords : copy.edit}</button> : null}
        <a href={supportHref} style={linkStyle}>{copy.support}</a>
        <a href="/library" style={linkStyle}>{copy.history}</a>
      </div>
    </section>
  )
}
