'use client'

import { useId, useRef, useState, type FormEvent } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { kinds, uuid } from '@/lib/safety/report'
import './reportFilm.css'

// The order of the seven reasons is shared with the API.
const copy = {
  en: ['Report this film','Reason','Sexual content','Child safety','Violence','Hate','Misuse of a real person’s likeness','Copyright','Other','Details (optional)','Send report','Cancel','Report received','We’ll review your report within 24 hours. Keep this code for reference.','Done','We couldn’t confirm your report. Please try again.','Daily limit reached.','Film link or ID (optional)','Check the film link or ID.'],
  es: ['Denunciar esta película','Motivo','Contenido sexual','Seguridad infantil','Violencia','Odio','Uso indebido de la imagen de una persona','Derechos de autor','Otro','Detalles (opcional)','Enviar denuncia','Cancelar','Denuncia recibida','Revisaremos tu denuncia en 24 horas. Guarda este código de referencia.','Listo','No pudimos confirmar la denuncia. Inténtalo de nuevo.','Límite diario alcanzado.','Enlace o ID de la película (opcional)','Revisa el enlace o ID.'],
  de: ['Diesen Film melden','Grund','Sexuelle Inhalte','Kinderschutz','Gewalt','Hass','Missbrauch des Bildes einer Person','Urheberrecht','Sonstiges','Details (optional)','Meldung senden','Abbrechen','Meldung erhalten','Wir prüfen deine Meldung innerhalb von 24 Stunden. Bewahre diesen Code auf.','Fertig','Meldung nicht bestätigt. Bitte erneut versuchen.','Tageslimit erreicht.','Filmlink oder ID (optional)','Prüfe den Link oder die ID.'],
  fr: ['Signaler ce film','Motif','Contenu sexuel','Protection des mineurs','Violence','Haine','Utilisation abusive de l’image d’une personne','Droits d’auteur','Autre','Détails (facultatif)','Envoyer','Annuler','Signalement reçu','Nous examinerons votre signalement sous 24 heures. Conservez ce code de référence.','Terminé','Envoi non confirmé. Veuillez réessayer.','Limite quotidienne atteinte.','Lien ou ID du film (facultatif)','Vérifiez le lien ou l’ID.'],
  it: ['Segnala questo film','Motivo','Contenuti sessuali','Tutela dei minori','Violenza','Odio','Uso improprio dell’immagine di una persona','Diritto d’autore','Altro','Dettagli (facoltativi)','Invia segnalazione','Annulla','Segnalazione ricevuta','Esamineremo la segnalazione entro 24 ore. Conserva questo codice.','Fine','Invio non confermato. Riprova.','Limite giornaliero raggiunto.','Link o ID del film (facoltativo)','Controlla il link o l’ID.'],
  ru: ['Пожаловаться на фильм','Причина','Сексуальный контент','Безопасность детей','Насилие','Ненависть','Использование чужого образа без согласия','Авторские права','Другое','Подробности (необязательно)','Отправить','Отмена','Жалоба получена','Мы рассмотрим жалобу в течение 24 часов. Сохраните этот код.','Готово','Отправка не подтверждена. Повторите попытку.','Достигнут дневной лимит.','Ссылка или ID фильма (необязательно)','Проверьте ссылку или ID.'],
  he: ['דיווח על הסרט הזה','סיבה','תוכן מיני','בטיחות ילדים','אלימות','שנאה','שימוש לרעה בדמות של אדם אמיתי','זכויות יוצרים','אחר','פרטים (לא חובה)','שליחת דיווח','ביטול','הדיווח התקבל','נבדוק את הדיווח תוך 24 שעות. יש לשמור את הקוד למעקב.','סיום','לא ניתן לאשר את השליחה. נסו שוב.','הגעתם למגבלה היומית.','קישור או מזהה הסרט (לא חובה)','בדקו את הקישור או המזהה.'],
  nl: ['Deze film melden','Reden','Seksuele inhoud','Veiligheid van kinderen','Geweld','Haat','Misbruik van iemands beeltenis','Auteursrecht','Anders','Details (optioneel)','Melding versturen','Annuleren','Melding ontvangen','We beoordelen je melding binnen 24 uur. Bewaar deze code.','Klaar','Verzending niet bevestigd. Probeer het opnieuw.','Daglimiet bereikt.','Filmlink of ID (optioneel)','Controleer de link of ID.'],
  pl: ['Zgłoś ten film','Powód','Treści seksualne','Bezpieczeństwo dzieci','Przemoc','Nienawiść','Nadużycie wizerunku osoby','Prawa autorskie','Inne','Szczegóły (opcjonalnie)','Wyślij zgłoszenie','Anuluj','Zgłoszenie przyjęte','Rozpatrzymy zgłoszenie w ciągu 24 godzin. Zachowaj ten kod.','Gotowe','Nie udało się potwierdzić zgłoszenia. Spróbuj ponownie.','Osiągnięto limit dzienny.','Link lub ID filmu (opcjonalnie)','Sprawdź link lub ID.'],
}

const supportCopy: Record<keyof typeof copy, [string, string]> = {
  en: ['Report a film', 'Details — include the film link or title'],
  es: ['Denunciar una película', 'Detalles — incluye el enlace o el título de la película'],
  de: ['Einen Film melden', 'Details — gib den Link oder den Titel des Films an'],
  fr: ['Signaler un film', 'Détails — indiquez le lien ou le titre du film'],
  it: ['Segnala un film', 'Dettagli — indica il link o il titolo del film'],
  ru: ['Пожаловаться на фильм', 'Подробности — укажите ссылку на фильм или его название'],
  he: ['דיווח על סרט', 'פרטים — יש לציין קישור לסרט או את שמו'],
  nl: ['Een film melden', 'Details — vermeld de link of de titel van de film'],
  pl: ['Zgłoś film', 'Szczegóły — podaj link do filmu lub jego tytuł'],
}

// Na ajuda, um título é texto livre. Só vincular um ID ou um link público da Kineo.
function filmInDetails(details: string) {
  const text = details.trim()
  if (uuid.test(text)) return text
  const id = text.match(/(?:^|\s)(?:https:\/\/(?:www\.)?usekineo\.com)?\/v\/([a-f0-9-]+)(?=$|[\s/?#.,!])/i)?.[1]
  return id && uuid.test(id) ? id : ''
}

export default function ReportFilm({ filmId, support = false }: { filmId?: string; support?: boolean }) {
  const language = useInterfaceLanguage('avisos')
  const locale = language in copy ? language as keyof typeof copy : 'en'
  const t = copy[locale]
  const [heading, detailsLabel] = support ? supportCopy[locale] : [t[0], t[9]]
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(0)
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const details = String(form.get('details') || '')
    const raw = support ? filmInDetails(details) : String(form.get('film') || '').trim()
    const id = filmId || raw.match(/^(?:https:\/\/(?:www\.)?usekineo\.com)?\/v\/([a-f0-9-]+)(?:[/?#].*)?$/i)?.[1] || raw
    if (id && !uuid.test(id)) return setError(18)
    setBusy(true)
    setError(0)
    try {
      const res = await fetch('/api/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: form.get('kind'), film_id: id || null, details, from: 'site', app_version: null }),
      })
      const result = await res.json()
      if (res.ok && result.ok && /^K-[A-F0-9]{6}$/.test(result.code)) setCode(result.code)
      else setError(res.status === 429 ? 16 : res.status === 400 ? 18 : 15)
    } catch { setError(15) }
    finally { setBusy(false) }
  }

  return <>
    <button className="kr-trigger" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M5 22V4c5-5 9 4 15 0v11c-6 4-10-5-15 0"/></svg>{heading}
    </button>
    <dialog ref={dialog} className="kr-dialog" dir={language === 'he' ? 'rtl' : 'ltr'} aria-labelledby={title}
      onCancel={e => { if (busy) e.preventDefault() }} onClose={() => { setCode(''); setError(0) }}>
      <div className="kr-brand"><svg width="20" height="24" viewBox="0 0 20 24" fill="currentColor" aria-hidden><path d="M11 0 1 14h7L6 24 19 9h-8l4-9z"/></svg>Kineo</div>
      <h2 id={title} aria-live="polite">{code ? t[12] : heading}</h2>
      {code ? <div role="status">
        <p>{t[13]}</p><strong dir="ltr">{code}</strong>
        <button type="button" onClick={() => dialog.current?.close()}>{t[14]}</button>
      </div> : <form onSubmit={send}>
        <label>{t[1]}<select name="kind" defaultValue="" required><option disabled value="">—</option>
          {kinds.map((k,i) => <option key={k} value={k}>{t[i + 2]}</option>)}
        </select></label>
        {!filmId && !support && <label>{t[17]}<input name="film" dir="ltr" maxLength={500} /></label>}
        <label>{detailsLabel}<textarea name="details" maxLength={1000} rows={3} dir="auto" /></label>
        {error > 0 && <p role="alert">{t[error]}</p>}
        <div className="kr-foot"><button disabled={busy} type="button" onClick={() => dialog.current?.close()}>{t[11]}</button>
          <button disabled={busy} type="submit">{busy ? '…' : t[10]}</button></div>
      </form>}
    </dialog>
  </>
}
