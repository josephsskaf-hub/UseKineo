'use client'

// KINEO-GOOGLE-NO-TOPO-0112 [dono 01/12 18:36: "A: Google no topo"] — visitante no /create/film vê o Google logo abaixo da caixa.
// Por quê: desde 30/11 o /studio (que pedia login cedo) leva ao /create/film, onde o cadastro só aparecia no "First film free";
// os cadastros caíram de ~12 para 4 por dia. Não obriga: quem não clicar segue escrevendo. A ideia digitada vira o MESMO
// rascunho do "First film free" (saveGuestFilmDraft) e volta preenchida depois do /auth/callback.
import { signupLandingCallback } from '@/lib/growth/signupLandingSession'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { saveGuestFilmDraft, tagGuestEditor, validEditorFilmDraft } from '@/lib/create/publicEditor'
import { isInAppBrowser } from '@/lib/auth/inAppBrowser'
import { useNaLingua } from '@/components/NaLingua'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import type { CaixaNaMoldura } from '@/components/studio/StudioSimples'

export const GOOGLE_NO_TOPO_EVENTO = 'create_google_top_clicked'
export const EMAIL_NO_TOPO_EVENTO = 'create_email_top_clicked'

const messages = {
  en: ['Your text is still here. Allow browser storage and try again.', 'Shorten your text before signing in to keep your draft.'],
  es: ['Tu texto sigue aquí. Permite el almacenamiento del navegador y vuelve a intentarlo.', 'Acorta el texto antes de iniciar sesión para conservar el borrador.'],
  de: ['Dein Text ist noch da. Erlaube das Speichern im Browser und versuche es erneut.', 'Kürze den Text vor der Anmeldung, damit dein Entwurf erhalten bleibt.'],
  fr: ['Votre texte est toujours là. Autorisez le stockage dans le navigateur, puis réessayez.', 'Raccourcissez le texte avant de vous connecter pour conserver le brouillon.'],
  it: ['Il testo è ancora qui. Consenti il salvataggio nel browser e riprova.', 'Accorcia il testo prima di accedere per conservare la bozza.'],
  ru: ['Ваш текст на месте. Разрешите браузеру сохранять данные и попробуйте снова.', 'Сократите текст перед входом, чтобы черновик сохранился.'],
  he: ['הטקסט שלכם עדיין כאן. אפשרו שמירת נתונים בדפדפן ונסו שוב.', 'קצרו את הטקסט לפני ההתחברות כדי לשמור את הטיוטה.'],
  nl: ['Je tekst staat hier nog. Sta opslag in de browser toe en probeer het opnieuw.', 'Maak je tekst korter voordat je inlogt, zodat je concept bewaard blijft.'],
  pl: ['Twój tekst nadal tu jest. Zezwól przeglądarce na zapis danych i spróbuj ponownie.', 'Skróć tekst przed zalogowaniem, aby zachować szkic.'],
  pt: ['Seu texto continua aqui. Permita o armazenamento no navegador e tente de novo.', 'Encurte o texto antes de entrar para manter seu rascunho.'],
} as const

export function destinoDoGoogleNoTopo(c: Pick<CaixaNaMoldura, 'texto' | 'limiteMax' | 'signupFilmDraft'>, storage: Storage): string {
  let query = new URLSearchParams()
  if (c.texto.trim()) {
    const saved = c.signupFilmDraft?.()
    if (!saved || saved.draft.text !== c.texto || c.texto.length > c.limiteMax ||
        !validEditorFilmDraft(saved.draft)) throw new Error('Draft unavailable')
    query = saveGuestFilmDraft(saved.draft, storage, saved.fromHome)
  }
  for (const [key, value] of editorSignupAttribution()) query.set(key, value)
  const q = query.toString()
  return '/create/film' + (q ? '?' + q : '')
}

/** O cadastro por e-mail com o mesmo destino e a mesma origem que o Google levaria. */
export function cadastroPorEmail(destino: string): string {
  const query = new URLSearchParams({ redirect: destino })
  for (const [key, value] of editorSignupAttribution()) query.set(key, value)
  return '/signup?' + query
}

// O aviso só pode ocupar o espaço depois da hidratação, como em Palco.
function lugarDoAviso(slot: HTMLElement | null) {
  if (slot) slot.id = 'film-cookie-slot'
}

export default function GoogleNoTopo({ c }: { c: CaixaNaMoldura }) {
  const language = useInterfaceLanguage('avisos')
  const copy = messages[language as keyof typeof messages] ?? messages.en
  const naLingua = useNaLingua()
  const [indo, setIndo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  // Dentro do Instagram, TikTok e outros aplicativos o Google recusa a entrada: lá este botão leva ao e-mail.
  const [noApp, setNoApp] = useState(false)
  useEffect(() => { setNoApp(isInAppBrowser()) }, [])
  useEffect(() => {
    if (c.visitor && typeof window !== 'undefined') window.dispatchEvent?.(new Event('film-cookie-slot-ready'))
  }, [c.visitor])
  if (!c.visitor) return null

  async function entrar() {
    if (indo) return
    setIndo(true); setErro(null)
    let destino = '/create/film'
    try {
      destino = destinoDoGoogleNoTopo(c, localStorage)
      const ref = new URLSearchParams(destino.split('?')[1]).get('draft')
      if (ref) tagGuestEditor('film', ref)
    } catch {
      if (c.texto.trim()) {
        setErro(copy[c.texto.length > c.limiteMax ? 1 : 0])
        setIndo(false)
        return
      }
    }
    if (isInAppBrowser()) {
      void trackEvent(EMAIL_NO_TOPO_EVENTO, { has_text: Boolean(c.texto.trim()), free_film: Boolean(c.firstFilmFree) })
      setIndo(false) // quem volta do cadastro encontra o botão vivo
      window.location.assign(cadastroPorEmail(destino))
      return
    }
    void trackEvent(GOOGLE_NO_TOPO_EVENTO, { has_text: Boolean(c.texto.trim()), free_film: Boolean(c.firstFilmFree) })
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: signupLandingCallback(`${window.location.origin}/auth/callback?next=${encodeURIComponent(destino)}`) },
      })
      if (error) { setErro('Google sign-in is unavailable right now. Press the button in the box above to sign up with email.'); setIndo(false) }
    } catch {
      setErro('Google sign-in is unavailable right now. Press the button in the box above to sign up with email.'); setIndo(false)
    }
  }

  return naLingua(<><section className="cx-google-topo" data-create-google-top="" aria-label="Sign in">
    <button type="button" className="cx-google-botao" onClick={entrar} disabled={indo} data-testid="create-google-top">
      {noApp ? 'Continue with email' : <><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path d="M17.64 9.2045c0-.6381-.0573-1.2518-.1636-1.8409H9v3.4814h4.8436c-.209 1.125-.8431 2.0782-1.7973 2.7164v2.2581h2.9087c1.7018-1.5668 2.685-3.874 2.685-6.615z" fill="#4285F4" />
        <path d="M9 18c2.43 0 4.4673-.806 5.9564-2.1805l-2.9087-2.2581c-.806.54-1.8368.8595-3.0477.8595-2.3441 0-4.3282-1.5832-5.0359-3.7104H.957v2.3318C2.4382 15.9831 5.4818 18 9 18z" fill="#34A853" />
        <path d="M3.9641 10.71c-.18-.54-.2823-1.1168-.2823-1.71s.1023-1.17.2823-1.71V4.9582H.957C.3477 6.1731 0 7.5477 0 9c0 1.4523.3477 2.8269.957 4.0418L3.9641 10.71z" fill="#FBBC05" />
        <path d="M9 3.5795c1.3214 0 2.5077.4541 3.4405 1.346l2.5813-2.5814C13.4632.8918 11.4259 0 9 0 5.4818 0 2.4382 2.0168.957 4.9582L3.9641 7.29C4.6718 5.1627 6.6559 3.5795 9 3.5795z" fill="#EA4335" />
      </svg>
      {indo ? 'Opening Google…' : 'Continue with Google'}</>}
    </button>
    <p className="cx-google-nota">{c.firstFilmFree ? 'Sign in to save your idea and get your free film.' : 'Sign in to save your idea.'}</p>
    {erro ? <p className="cx-google-erro" role="alert">{erro}</p> : null}
  </section><div ref={lugarDoAviso} /></>)
}
