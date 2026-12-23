'use client'

import { useEffect, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'

type InstallEvent = Event & { prompt(): Promise<unknown> }

const guides = {
  en: ['Install Kineo', 'Web app', 'Open this page in Safari.', 'Tap Share, then Add to Home Screen.', 'Turn on Open as Web App if shown, then tap Add.', 'Open this page in Chrome.', 'Tap ⋮ and select Add to Home screen.', 'Choose Install and confirm.', 'Open Kineo', 'Added to your home screen'],
  es: ['Instalar Kineo', 'App web', 'Abre esta página en Safari.', 'Toca Compartir y Añadir a pantalla de inicio.', 'Activa Abrir como app web si aparece y toca Añadir.', 'Abre esta página en Chrome.', 'Toca ⋮ y Añadir a pantalla de inicio.', 'Elige Instalar y confirma.', 'Abrir Kineo', 'Se ha instalado Kineo'],
  fr: ['Installer Kineo', 'App web', 'Ouvrez cette page dans Safari.', 'Touchez Partager puis Sur l’écran d’accueil.', 'Activez Ouvrir comme app web si proposé, puis touchez Ajouter.', 'Ouvrez cette page dans Chrome.', 'Touchez ⋮ puis Ajouter à l’écran d’accueil.', 'Choisissez Installer et confirmez.', 'Ouvrir Kineo', 'Kineo est installé'],
  de: ['Kineo installieren', 'Web-App', 'Öffne diese Seite in Safari.', 'Tippe auf Teilen und dann auf Zum Home-Bildschirm.', 'Aktiviere falls verfügbar Als Web-App öffnen und tippe auf Hinzufügen.', 'Öffne diese Seite in Chrome.', 'Tippe auf ⋮ und dann auf Zum Startbildschirm hinzufügen.', 'Wähle Installieren und bestätige.', 'Kineo öffnen', 'Kineo ist installiert'],
  it: ['Installa Kineo', 'App web', 'Apri questa pagina in Safari.', 'Tocca Condividi e Aggiungi alla schermata Home.', 'Attiva Apri come app web se disponibile e tocca Aggiungi.', 'Apri questa pagina in Chrome.', 'Tocca ⋮ e Aggiungi a schermata Home.', 'Scegli Installa e conferma.', 'Apri Kineo', 'Kineo è installato'],
  ru: ['Установить Kineo', 'Веб-приложение', 'Откройте эту страницу в Safari.', 'Нажмите «Поделиться», затем «На экран „Домой“».', 'Включите «Открыть как веб-приложение», если есть такой пункт, и нажмите «Добавить».', 'Откройте эту страницу в Chrome.', 'Нажмите ⋮ и выберите «Добавить на главный экран».', 'Нажмите «Установить» и подтвердите.', 'Открыть Kineo', 'Kineo на главном экране'],
  he: ['התקנת Kineo', 'אפליקציית אינטרנט', 'פתחו את הדף הזה ב-Safari.', 'הקישו על שיתוף ואז על הוספה למסך הבית.', 'הפעילו פתיחה כאפליקציית אינטרנט אם האפשרות מופיעה, והקישו על הוספה.', 'פתחו את הדף הזה ב-Chrome.', 'הקישו על ⋮ ובחרו הוספה למסך הבית.', 'בחרו התקנה ואשרו.', 'פתיחת Kineo', 'Kineo נוסף למסך הבית'],
  nl: ['Kineo installeren', 'Web-app', 'Open deze pagina in Safari.', 'Tik op Deel en dan op Zet op beginscherm.', 'Zet Open als webapp aan als je die optie ziet en tik op Voeg toe.', 'Open deze pagina in Chrome.', 'Tik op ⋮ en kies Toevoegen aan startscherm.', 'Kies Installeren en bevestig.', 'Kineo openen', 'Kineo staat op je beginscherm'],
  pl: ['Zainstaluj Kineo', 'Aplikacja webowa', 'Otwórz tę stronę w Safari.', 'Stuknij Udostępnij, a potem Do ekranu początkowego.', 'Włącz opcję Otwórz jako aplikację internetową, jeśli się pojawi, i stuknij Dodaj.', 'Otwórz tę stronę w Chrome.', 'Stuknij ⋮ i wybierz Dodaj do ekranu głównego.', 'Wybierz Zainstaluj i potwierdź.', 'Otwórz Kineo', 'Kineo jest na ekranie głównym'],
  pt: ['Instalar Kineo', 'App da web', 'Abra esta página no Safari.', 'Toque em Compartilhar e em Adicionar à Tela de Início.', 'Ative Abrir como App da Web se aparecer e toque em Adicionar.', 'Abra esta página no Chrome.', 'Toque em ⋮ e em Adicionar à tela inicial.', 'Escolha Instalar e confirme.', 'Abrir Kineo', 'Kineo instalado'],
}

export default function InstallGuide() {
  const language = useInterfaceLanguage('avisos')
  const [pt, setPt] = useState(false)
  const [android, setAndroid] = useState(false)
  const [offer, setOffer] = useState<InstallEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const copy = pt ? guides.pt : guides[language as keyof typeof guides] ?? guides.en
  useEffect(() => {
    if (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) {
      location.replace('/app-launch')
      return
    }
    setPt(new URLSearchParams(location.search).get('lang') === 'pt')
    const isAndroid = /Android/i.test(navigator.userAgent)
    setAndroid(isAndroid)
    function capture(e: Event) {
      if (!isAndroid || !('prompt' in e)) return
      e.preventDefault()
      setOffer(e as InstallEvent)
    }
    function done() { setOffer(null); setInstalled(true) }
    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', done)
    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', done)
    }
  }, [])

  async function install() {
    if (!offer) return
    setOffer(null)
    try { await offer.prompt() } catch { /* Manual steps remain visible. */ }
  }

  return <main className="ki-guide" lang={pt ? 'pt-BR' : language}>
    <div>
      <img width="78" height="78" src="/pwa/kineo-192.png" alt="" />
      <p>{copy[1]}</p>
      <h1 aria-live="polite">{installed ? copy[9] : copy[0]}</h1>
      {!installed && <>
        <div className="ki-switch">
          <button type="button" aria-pressed={!android} onClick={() => setAndroid(false)}>iPhone</button>
          <button type="button" aria-pressed={android} onClick={() => setAndroid(true)}>Android</button>
        </div>
        <ol>{copy.slice(android ? 5 : 2, android ? 8 : 5).map(step => <li key={step}>{step}</li>)}</ol>
        {android && offer && <button className="ki-install" type="button" onClick={install}>{copy[0]}</button>}
      </>}
      <a href="/app-launch">{copy[8]} <span aria-hidden="true">{interfaceLanguageIsRtl(language) ? '←' : '→'}</span></a>
    </div>
  </main>
}
