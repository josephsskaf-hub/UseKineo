'use client'

import { useInterfaceLanguage } from '@/components/InterfaceLanguage'

const copy = {
  en: ['Opening sign-up…', 'Your account is ready. Starting your film…'],
  pt: ['Abrindo o cadastro…', 'Sua conta está pronta. Iniciando seu filme…'],
  es: ['Abriendo el registro…', 'Tu cuenta está lista. Iniciando tu película…'],
  de: ['Registrierung wird geöffnet…', 'Dein Konto ist bereit. Dein Film wird gestartet…'],
  fr: ['Ouverture de l’inscription…', 'Votre compte est prêt. Création de votre film en cours…'],
  it: ['Apertura della registrazione…', 'Il tuo account è pronto. Avvio del film…'],
  ru: ['Открываем регистрацию…', 'Ваш аккаунт готов. Начинаем создавать фильм…'],
  he: ['פותחים את ההרשמה…', 'החשבון שלך מוכן. מתחילים ליצור את הסרט שלך…'],
  nl: ['Registratie openen…', 'Je account is klaar. Je film wordt gestart…'],
  pl: ['Otwieramy rejestrację…', 'Twoje konto jest gotowe. Zaczynamy tworzyć film…'],
}

export default function FilmSignupStatus({ ready }: { ready: boolean }) {
  const language = useInterfaceLanguage('avisos')
  const words = copy[language as keyof typeof copy] ?? copy.en
  return <div role="status" dir="auto" style={{ position: 'fixed', inset: 0, zIndex: 10000,
    display: 'grid', placeItems: 'center', padding: 24, background: 'rgba(8,10,16,.9)',
    color: '#fff', textAlign: 'center', fontSize: 20, fontWeight: 600 }}>
    {words[ready ? 1 : 0]}
  </div>
}
