// ASSINANTE-VOLTA-3012 (parte 2) — o próximo episódio da história da própria pessoa, por semana, no lugar da carta de crédito parado.
// Aqui só a regra de quando e o e-mail. Quem recebe, qual episódio e para onde o botão leva: subscriberEpisodeServer3012.ts. O botão passa por app/api/email/next-episode/route.ts.
//
// INTERRUPTOR: 'off' = sai a carta de assinante parado de hoje (lib/lifecycle/subscriberIdle.ts), byte a byte e para as mesmas pessoas · 'all' = quem já tem filme recebe o episódio, e
// quem nunca filmou segue na carta de hoje. Liga com o sim do dono.
import { emailFooterHtml, emailFooterText } from '@/lib/emailSuppression'
import { menuLanguages, type MenuLanguage } from '@/lib/ui/interfaceLanguage'

export const SUBSCRIBER_EPISODE_3012 = 'off' as 'off' | 'all'
/** O carimbo em events: uma linha por envio, com id fixo por pessoa e por número de envio. */
export const EPISODE_STAMP = 'subscriber_episode_sent'
/** O botão do e-mail foi aberto (a porta grava, com a marca de robô). */
export const EPISODE_CLICK = 'subscriber_episode_clicked'
/** O que a leitura respondeu sobre um texto: só sim ou não, sob o resumo dele. */
export const EPISODE_READ = 'subscriber_episode_read'
export const EPISODE_CAMPAIGN = 'subscriber_episode'
export const EPISODE_DOOR = '/api/email/next-episode'
/** O que diz que a pessoa voltou ao site: só o navegador dela grava estes. O que o servidor escreve em nome dela não conta. */
export const RETURN_EVENTS = ['visit_page_seen', 'create_tab_viewed', 'generate_page_view'] as const

const DIA = 86_400_000
/** Sem vídeo novo há este tempo. */
export const EPISODE_IDLE_DAYS = 3
export const EPISODE_EVERY_DAYS = 7
/** Depois de tantos seguidos sem a pessoa voltar ao site, o intervalo passa a ser o do mês. */
export const EPISODE_UNSEEN_LIMIT = 2
export const EPISODE_UNSEEN_EVERY_DAYS = 30

export type EpisodeFacts = {
  nowMs: number
  /** O último vídeo que ficou pronto, de qualquer tipo. */
  lastDeliveryMs: number
  /** Todos os envios desta família: este e a carta de assinante parado. */
  sentMs: readonly number[]
  /** A última vez que o navegador da pessoa apareceu no site. null = não se sabe de nenhuma. */
  lastVisitMs: number | null
  /** O de agora sairia igual ao último: a versão neutra, que não tem episódio novo para mostrar. */
  sameAsLast?: boolean
}
export type EpisodeDecision = { send: true; daysIdle: number } | { send: false; reason: 'filmou_ha_pouco' | 'recebeu_nesta_semana' | 'recebeu_neste_mes' }

export function decideEpisode(f: EpisodeFacts): EpisodeDecision {
  const daysIdle = Math.floor((f.nowMs - f.lastDeliveryMs) / DIA)
  if (daysIdle < EPISODE_IDLE_DAYS) return { send: false, reason: 'filmou_ha_pouco' }
  if (f.sentMs.length) {
    // Voltar ao site ou filmar recomeça a conta dos que ficaram sem resposta.
    const voltou = Math.max(f.lastVisitMs ?? 0, f.lastDeliveryMs), porMes = f.sameAsLast === true || f.sentMs.filter((t) => t > voltou).length >= EPISODE_UNSEEN_LIMIT
    // Por dia do calendário: a rotina roda uma vez por dia, e alguns segundos a menos não empurram a pessoa para o dia seguinte.
    const passaram = Math.floor(f.nowMs / DIA) - Math.floor(Math.max(...f.sentMs) / DIA)
    if (passaram < (porMes ? EPISODE_UNSEEN_EVERY_DAYS : EPISODE_EVERY_DAYS)) return { send: false, reason: porMes ? 'recebeu_neste_mes' : 'recebeu_nesta_semana' }
  }
  return { send: true, daysIdle }
}

// ── o texto ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// Sem nome de motor, sem número de crédito, sem promessa de tempo nem de resultado, sem travessão. A frase embaixo do botão é verdade: abrir não filma nem gasta nada.
type Copy = {
  first: string
  /** Do segundo em diante, na mesma história. */
  again: string
  episode: string; next: string; open: string; openNext: string; note: string
  neutral: string; neutralLine: string
  why: string; unsubscribe: string
}
// A língua do e-mail é a do filme, quando o menu do site fala essa língua. As palavras "Episode" e "Continue your story" são as que o site já usa em cada uma.
const COPY: { en: Copy } & Partial<Record<MenuLanguage, Copy>> = {
  en: {
    first: 'We wrote your next episode.', again: 'And the story goes on.',
    episode: 'Episode {n}', next: 'Next episode', open: 'Open episode {n}', openNext: 'Open the next episode', note: 'Change anything you like. Nothing is filmed until you say so.',
    neutral: 'Continue your story', neutralLine: "Whenever you're ready, your story is right where you left it.",
    why: "You're receiving this because you created a Kineo account.", unsubscribe: 'Unsubscribe',
  },
  es: {
    first: 'Ya escribimos tu próximo episodio.', again: 'Y la historia sigue.',
    episode: 'Episodio {n}', next: 'Próximo episodio', open: 'Abrir el episodio {n}', openNext: 'Abrir el próximo episodio', note: 'Cambia lo que quieras. No se filma nada hasta que tú lo digas.',
    neutral: 'Continúa tu historia', neutralLine: 'Cuando quieras, tu historia sigue justo donde la dejaste.',
    why: 'Recibes este correo porque creaste una cuenta en Kineo.', unsubscribe: 'No recibir más estos correos',
  },
  de: {
    first: 'Wir haben deine nächste Folge geschrieben.', again: 'Und die Geschichte geht weiter.',
    episode: 'Folge {n}', next: 'Nächste Folge', open: 'Folge {n} öffnen', openNext: 'Nächste Folge öffnen', note: 'Ändere, was du möchtest. Gefilmt wird erst, wenn du es sagst.',
    neutral: 'Setze deine Geschichte fort', neutralLine: 'Wann immer du magst: Deine Geschichte wartet genau dort, wo du aufgehört hast.',
    why: 'Du bekommst diese E-Mail, weil du ein Kineo-Konto erstellt hast.', unsubscribe: 'Diese E-Mails abbestellen',
  },
  fr: {
    first: 'Nous avons écrit votre prochain épisode.', again: "Et l'histoire continue.",
    episode: 'Épisode {n}', next: 'Épisode suivant', open: "Ouvrir l'épisode {n}", openNext: "Ouvrir l'épisode suivant", note: "Changez ce que vous voulez. Rien n'est filmé tant que vous n'avez pas dit oui.",
    neutral: 'Continuez votre histoire', neutralLine: "Quand vous voudrez, votre histoire vous attend là où vous l'avez laissée.",
    why: 'Vous recevez cet e-mail parce que vous avez créé un compte Kineo.', unsubscribe: 'Ne plus recevoir ces e-mails',
  },
  it: {
    first: 'Abbiamo scritto il tuo prossimo episodio.', again: 'E la storia continua.',
    episode: 'Episodio {n}', next: 'Prossimo episodio', open: "Apri l'episodio {n}", openNext: 'Apri il prossimo episodio', note: 'Cambia quello che vuoi. Non si gira niente finché non lo dici tu.',
    neutral: 'Continua la tua storia', neutralLine: "Quando vuoi, la tua storia è proprio dove l'hai lasciata.",
    why: 'Ricevi questa e-mail perché hai creato un account Kineo.', unsubscribe: 'Non ricevere più queste e-mail',
  },
  ru: {
    first: 'Мы написали вашу следующую серию.', again: 'И история продолжается.',
    episode: 'Серия {n}', next: 'Следующая серия', open: 'Открыть серию {n}', openNext: 'Открыть следующую серию', note: 'Меняйте всё, что захотите. Съёмка начнётся, только когда вы скажете.',
    neutral: 'Продолжите свою историю', neutralLine: 'Когда захотите: ваша история ждёт там, где вы остановились.',
    why: 'Вы получили это письмо, потому что создали аккаунт Kineo.', unsubscribe: 'Отписаться от писем',
  },
  he: {
    first: 'כתבנו לכם את הפרק הבא.', again: 'והסיפור ממשיך.',
    episode: 'פרק {n}', next: 'הפרק הבא', open: 'לפתיחת פרק {n}', openNext: 'לפתיחת הפרק הבא', note: 'אפשר לשנות הכול. שום דבר לא מצולם עד שתגידו.',
    neutral: 'המשיכו את הסיפור שלכם', neutralLine: 'מתי שתרצו, הסיפור שלכם מחכה בדיוק איפה שעצרתם.',
    why: 'קיבלתם את המייל הזה כי פתחתם חשבון ב-Kineo.', unsubscribe: 'להפסיק לקבל את המיילים האלה',
  },
  nl: {
    first: 'We hebben je volgende aflevering geschreven.', again: 'En het verhaal gaat verder.',
    episode: 'Aflevering {n}', next: 'Volgende aflevering', open: 'Aflevering {n} openen', openNext: 'Volgende aflevering openen', note: 'Verander wat je wilt. Er wordt niets gefilmd tot jij het zegt.',
    neutral: 'Ga verder met je verhaal', neutralLine: 'Wanneer je maar wilt: je verhaal staat precies waar je was gebleven.',
    why: 'Je krijgt deze e-mail omdat je een Kineo-account hebt gemaakt.', unsubscribe: 'Deze e-mails niet meer ontvangen',
  },
  pl: {
    first: 'Napisaliśmy Twój następny odcinek.', again: 'A historia toczy się dalej.',
    episode: 'Odcinek {n}', next: 'Następny odcinek', open: 'Otwórz odcinek {n}', openNext: 'Otwórz następny odcinek', note: 'Zmień, co chcesz. Nic nie zostanie nagrane, dopóki nie dasz znać.',
    neutral: 'Kontynuuj swoją historię', neutralLine: 'Kiedy tylko zechcesz, Twoja historia czeka dokładnie w tym samym miejscu.',
    why: 'Otrzymujesz tę wiadomość, bo masz konto Kineo.', unsubscribe: 'Nie chcę więcej tych e-maili',
  },
}

/** A língua do e-mail: a do filme, se o menu do site a tem; senão, inglês. O que é da pessoa (nome do filme, título e frase do episódio) segue na língua dela. */
export function episodeLanguage(filmLanguage: string | null | undefined): { code: MenuLanguage; rtl: boolean } {
  const menu = menuLanguages().find((o) => o.code === filmLanguage && COPY[o.code])
  return { code: menu?.code ?? 'en', rtl: menu?.rtl === true }
}

/** Texto da história em uma linha, sem travessão (vírgula no lugar, como a casa escreve). Comprido demais: para no fim de uma palavra. */
export function plainLine(text: string | null | undefined, max = 200): string {
  const t = String(text ?? '').replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').replace(/,\s*(?=[,.!?])/g, '').replace(/^[,\s]+|[,\s]+$/g, '')
  if (t.length <= max) return t
  const corte = t.slice(0, max - 1), espaco = corte.lastIndexOf(' ')
  return corte.slice(0, espaco > max * 0.6 ? espaco : max - 1).replace(/[,;:\s]+$/, '') + '…'
}

const html = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
/** Só imagem do nosso depósito entra: a do fornecedor sai do ar em dias, e o e-mail ficaria com um buraco. */
const daCasa = (raw: string | null | undefined): string | null => (raw && raw.length < 2048 && /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/[^\s"'<>]+$/.test(raw) ? raw : null)

export type EpisodeEmailInput = {
  userId: string
  /** Para onde o botão e a foto levam. */
  url: string
  /** A língua em que o filme foi narrado. */
  filmLanguage: string | null
  /** null = versão neutra: nada da história nem do filme aparece. */
  episode: {
    filmName: string
    /** null = não se sabe que número é este: a etiqueta diz só "Next episode". */
    number: number | null
    title: string; line: string
    /** O primeiro sobre este filme. */
    first: boolean
    /** A capa do filme. Em pé, o e-mail mostra só o quadrado de cima: os rostos, sem a legenda. */
    picture: string | null; tall: boolean
  } | null
}
export type EpisodeEmail = { subject: string; text: string; html: string }

/** O rodapé da casa (e o mesmo link de saída), com as duas frases na língua do e-mail e sem o traço que o separa no texto simples. */
function rodape(id: string, t: Copy): { html: string; text: string } {
  const { why, unsubscribe } = COPY.en
  return {
    html: emailFooterHtml(id, 'dark').replace(why, html(t.why)).replace(`>${unsubscribe}<`, `>${html(t.unsubscribe)}<`),
    text: emailFooterText(id).replace('—\n', '').replace(why, t.why).replace(`${unsubscribe}: `, `${t.unsubscribe}: `),
  }
}

export function episodeEmail(e: EpisodeEmailInput): EpisodeEmail {
  const { code, rtl } = episodeLanguage(e.filmLanguage), t = COPY[code] ?? COPY.en, pe = rodape(e.userId, t), ep = e.episode
  const numerado = (com: string, sem: string) => (ep?.number ? com.replace('{n}', String(ep.number)) : sem)
  const etiqueta = numerado(t.episode, t.next), botao = ep ? numerado(t.open, t.openNext) : t.neutral, foto = daCasa(ep?.picture)
  const assunto = ep ? `${etiqueta}${code === 'fr' ? '\u00a0' : ''}: ${ep.title}` : t.neutral
  const acima = ep ? [ep.filmName, etiqueta].filter(Boolean).join(' · ') : '', linha = ep ? ep.line : t.neutralLine
  const texto = ep
    ? [ep.first ? t.first : t.again, `${acima}\n${ep.title}\n${ep.line}`, `${botao}:\n${e.url}`, t.note, 'Joseph']
    : [t.neutralLine, `${botao}:\n${e.url}`, 'Joseph']
  const corpo = ep ? `
    <p style="margin:0 0 18px;font-size:19px;color:#eef1f3;">${html(ep.first ? t.first : t.again)}</p>${foto ? `
    <a href="${html(e.url)}" style="display:block;text-decoration:none;"><div class="k-cena" style="${ep.tall ? 'max-height:440px;' : ''}overflow:hidden;border-radius:18px;background:#14181b;"><img src="${html(foto)}" alt="${html(ep.filmName || 'Kineo')}" width="440" style="display:block;width:100%;max-width:440px;height:auto;border:0;color:#eef1f3;font-size:15px;"></div></a>` : ''}
    <p dir="auto" style="margin:22px 0 6px;font-size:15px;color:#f5b46a;">${html(acima)}</p>
    <h1 dir="auto" style="margin:0 0 12px;font-size:30px;line-height:1.15;font-weight:700;color:#eef1f3;">${html(ep.title)}</h1>
    <p dir="auto" style="margin:0 0 24px;font-size:17px;line-height:1.55;color:#cfd5d9;">${html(linha)}</p>` : `
    <p style="margin:0 0 26px;font-size:22px;line-height:1.4;color:#eef1f3;">${html(linha)}</p>`
  return {
    subject: assunto,
    text: texto.join('\n\n') + pe.text,
    html: `<!DOCTYPE html>
<html lang="${code}"${rtl ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${html(assunto)}</title>${ep?.tall && foto ? `
<style>@media (max-width:480px){.k-cena{max-height:360px !important}}</style>` : ''}
</head>
<body style="margin:0;padding:0;background:#050607;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${html(linha)}</div>
<div style="background:#050607;padding:28px 16px 36px;">
  <div${rtl ? ' dir="rtl"' : ''} style="font-family:Arial,Helvetica,sans-serif;max-width:440px;margin:0 auto;color:#eef1f3;line-height:1.5;text-align:${rtl ? 'right' : 'left'};">
    <p style="margin:0 0 22px;font-size:18px;font-weight:700;color:#eef1f3;">Kineo</p>${corpo}
    <a href="${html(e.url)}" style="display:inline-block;background:#f5b46a;color:#14100a;text-decoration:none;padding:15px 30px;border-radius:999px;font-size:17px;font-weight:700;">${html(botao)}</a>${ep ? `
    <p style="margin:18px 0 0;font-size:15px;color:#9aa3a9;">${html(t.note)}</p>` : ''}
    <p style="margin:26px 0 0;font-size:16px;color:#eef1f3;">Joseph</p>
  </div>${pe.html}
</div>
</body>
</html>`,
  }
}
