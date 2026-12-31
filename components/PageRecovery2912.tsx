'use client'

import { useEffect, useState } from 'react'
import { temCookieDeSessao } from '@/lib/growth/visitanteEscreveAntes'
import { interfaceLanguageIsRtl, pickInterfaceCopy, type MenuLanguage } from '@/lib/ui/interfaceLanguage'

// Keep the entire fallback available even when the layout and its dictionaries fail.
type Copy = [title: string, safe: string, retry: string, create: string, library: string, code: string]
const copy: { en: Copy } & Partial<Record<MenuLanguage, Copy>> = {
  en: ['This page couldn’t load.', 'Your film and credits are safe.', 'Try again', 'Create a film', 'Go to Library', 'Error code'],
  es: ['No se pudo cargar esta página.', 'Tu película y tus créditos están a salvo.', 'Reintentar', 'Crear una película', 'Ir a la biblioteca', 'Código de error'],
  de: ['Diese Seite konnte nicht geladen werden.', 'Dein Film und deine Credits sind sicher.', 'Erneut versuchen', 'Film erstellen', 'Zur Mediathek', 'Fehlercode'],
  fr: ['Impossible de charger cette page.', 'Votre film et vos crédits sont en sécurité.', 'Réessayer', 'Créer un film', 'Voir la bibliothèque', 'Code d’erreur'],
  it: ['Impossibile caricare la pagina.', 'Il tuo film e i tuoi crediti sono al sicuro.', 'Riprova', 'Crea un film', 'Vai alla libreria', 'Codice di errore'],
  ru: ['Не удалось загрузить страницу.', 'Ваш фильм и кредиты в сохранности.', 'Повторить', 'Создать фильм', 'В библиотеку', 'Код ошибки'],
  he: ['לא ניתן לטעון את הדף.', 'הסרט והקרדיטים שלך שמורים.', 'לנסות שוב', 'יצירת סרט', 'לספרייה', 'קוד שגיאה'],
  nl: ['Deze pagina kon niet worden geladen.', 'Je film en credits zijn veilig.', 'Opnieuw proberen', 'Film maken', 'Naar bibliotheek', 'Foutcode'],
  pl: ['Nie udało się wczytać strony.', 'Twój film i kredyty są bezpieczne.', 'Spróbuj ponownie', 'Utwórz film', 'Do biblioteki', 'Kod błędu'],
}

/** Refazer a árvore por cima de um roteador quebrado derruba a página outra vez, e um pedaço de código que sumiu não volta sozinho (30/12).
    Recarregar traz tudo do servidor; a ideia escrita volta do rascunho desta aba. */
export function recomecar(reset: () => void) {
  try { window.location.reload() } catch { reset() }
}

export default function PageRecovery({ language, actor, reset, digest }: {
  language: MenuLanguage
  actor?: string | null
  reset: () => void
  digest?: string
}) {
  // A cookie is only a navigation hint when the account provider is unavailable.
  const [session, setSession] = useState(false)
  useEffect(() => {
    if (actor !== undefined) return
    try { setSession(temCookieDeSessao(document.cookie)) } catch { /* visitor */ }
  }, [actor])
  const signedIn = actor === undefined ? session : !!actor
  const [title, safe, retry, create, library, code] = pickInterfaceCopy<Copy>(copy, language)

  return (
    <main className="page-recovery" lang={language} dir={interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'}>
      <style>{`
        main.page-recovery {
          box-sizing:border-box; display:grid; justify-items:center; align-content:center;
          min-height:100vh; min-height:100svh; padding:40px 22px; text-align:center;
          background:radial-gradient(ellipse 560px 400px at 50% 38%,#f2b98a0e,transparent),#08080a;
          color:#f6f4f2; font:500 18px/1.5 Manrope,system-ui,sans-serif; color-scheme:dark;
        }
        .page-recovery strong { display:flex; align-items:center; gap:9px; font-size:22px; font-weight:700; line-height:1; letter-spacing:-.04em; }
        .page-recovery h1 { margin:32px 0 14px; max-width:18ch; font-family:inherit; font-size:clamp(38px,5vw,68px); font-weight:600; letter-spacing:-.05em; line-height:1.08; text-wrap:balance; color:inherit; }
        .page-recovery p { margin:0; font:inherit; color:#c4c1be; text-wrap:balance; }
        .page-recovery div { display:flex; flex-wrap:wrap; justify-content:center; gap:12px; margin-top:34px; }
        .page-recovery :is(button,a) {
          display:inline-flex; align-items:center; justify-content:center; gap:10px;
          min-height:56px; padding:10px 28px; box-sizing:border-box; border:0; border-radius:999px;
          font:inherit; font-weight:700; font-size:17px; letter-spacing:-.02em; text-decoration:none; cursor:pointer;
          background:#ffffff18; color:inherit;
        }
        .page-recovery button { background:#f2b98a; color:#100d0a; box-shadow:0 8px 36px #f2b98a1c; }
        .page-recovery a:hover { background:#ffffff27; }
        .page-recovery button:hover { background:#ffcca2; }
        .page-recovery :focus-visible { outline:2px solid #f2b98a; outline-offset:4px; }
        .page-recovery small { margin-top:30px; color:#99989e; font-size:13px; overflow-wrap:anywhere; min-width:0; }
        @media(max-width:560px) { .page-recovery div { display:grid; width:min(100%,340px); justify-content:stretch; } }
      `}</style>
      <strong dir="ltr">
        <svg aria-hidden="true" width="17" height="25" viewBox="0 0 17 25" fill="none">
          <path d="M7 1 2 13h13l-5 11" stroke="#f2b98a" strokeWidth="2.8" />
        </svg>
        Kineo
      </strong>
      <h1>{title}</h1>
      <p>{safe}</p>
      <div>
        <button type="button" onClick={() => recomecar(reset)}>
          <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 4v6h6M3.5 10a9 9 0 1 1 .8 6.5" />
          </svg>
          {retry}
        </button>
        <a href={signedIn ? '/library' : '/create/film'}>{signedIn ? library : create}</a>
      </div>
      {digest && <small>{code} <bdi>{digest}</bdi></small>}
    </main>
  )
}
