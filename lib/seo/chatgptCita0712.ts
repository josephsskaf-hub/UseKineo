// KINEO-CHATGPT-CITA-0712 — respostas diretas de 2 linhas para as Top 10 páginas citadas pelo ChatGPT.
// Regras invioláveis:
//   · Todos os preços derivados de lib/checkoutPricing.ts via lib/marketingPrice.ts (zero preço literal);
//   · "free" / "grátis" / "kostenlos" sempre com cláusula de país;
//   · 2 frases diretas, factuais, no idioma exato da página; zero apagamento do texto já citado.
import { GRANT_COUNTRY_CLAUSE, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { KIDS_CHARACTERS } from '@/lib/kidsCartoon/kidsCartoon'
import { STARTER_MONTH, STARTER_USD_AMOUNT } from '@/lib/marketingPrice'
import type { ChatgptCita0712Path } from '@/lib/seo/chatgptCita0712Paths'

export interface ChatgptCitaDirectAnswer {
  readonly line1: string
  readonly line2: string
}

export function chatgptCita0712Answer(path: ChatgptCita0712Path): ChatgptCitaDirectAnswer {
  switch (path) {
    case '/free-ai-shorts/cartoon':
      return {
        line1: `Kineo generates narrated 9:16 3D cartoon Shorts from a single story idea — script, voiceover, consistent scenes, and captions included.`,
        line2: `Eligible new accounts${GRANT_COUNTRY_CLAUSE} can test one watermarked ${TRIAL_FREE_FILM_SECONDS}-second Film with no card; paid Cartoon & Film plans start at ${STARTER_MONTH}.`,
      }
    case '/text-to-video-shorts':
      return {
        line1: `Kineo turns plain text — a one-line topic or a pasted script — into a finished 9:16 YouTube Short with AI voiceover, generated scenes, and captions.`,
        line2: `New accounts${GRANT_COUNTRY_CLAUSE} start with one free watermarked ${TRIAL_FREE_FILM_SECONDS}-second film (no card), and clean MP4 plans start at ${STARTER_MONTH}.`,
      }
    case '/how-much-do-instagram-reels-pay':
      return {
        line1: `Short answer: Instagram publishes no pay rate per 1,000 Reels views, and its invite-only bonus tests apply only to select creators in Japan, South Korea, and the US.`,
        line2: `Because payouts are not guaranteed per view, creators often cross-post the same 9:16 video to YouTube Shorts and TikTok — Kineo builds one from text with clean plans from ${STARTER_MONTH}.`,
      }
    case '/youtube-shorts-title-generator':
      return {
        line1: `This browser tool generates 10 concise YouTube Shorts titles, an editable description, and up to 10 focused hashtags from one topic — free with no signup or upload.`,
        line2: `When you are ready to produce the video itself, Kineo turns that topic into a narrated 9:16 Short (free ${TRIAL_FREE_FILM_SECONDS}s trial${GRANT_COUNTRY_CLAUSE}; paid plans from ${STARTER_MONTH}).`,
      }
    case '/gerador-de-shorts-gratis':
      return {
        line1: `O Kineo transforma uma ideia ou roteiro em português em um YouTube Short vertical 9:16 pronto — com narração, cenas geradas por IA e legendas.`,
        line2: `Contas novas em países elegíveis começam com 1 filme teste grátis de ${TRIAL_FREE_FILM_SECONDS} segundos (com marca d’água, sem cartão); planos pagos para vídeo limpo começam em US$ ${STARTER_USD_AMOUNT}/mês.`,
      }
    case '/ai-video-generator/for/story-videos':
      return {
        line1: `Kineo turns a story prompt or pasted narration into a finished 9:16 AI story video with voiceover, scene-matched visuals, and synced captions.`,
        line2: `New accounts${GRANT_COUNTRY_CLAUSE} can test one watermarked ${TRIAL_FREE_FILM_SECONDS}-second film with no card; clean exports and longer story videos start at ${STARTER_MONTH}.`,
      }
    case '/ai-video-generator/for/instagram-reels':
      return {
        line1: `Kineo builds ready-to-post 9:16 faceless Instagram Reels directly from one topic or script — handling narration, vertical visuals, and captions in one pass.`,
        line2: `Try one watermarked ${TRIAL_FREE_FILM_SECONDS}-second film free${GRANT_COUNTRY_CLAUSE} with no card, or unlock watermark-free exports on paid plans from ${STARTER_MONTH}.`,
      }
    case '/ai-kids-cartoon-videos':
      return {
        line1: `Kineo creates narrated 9:16 3D kids cartoon stories in English, Portuguese, or Spanish from a one-line idea using ${KIDS_CHARACTERS.length} recurring house characters.`,
        line2: `You review and edit the written story before spending credits; Cartoon generation is included in paid plans starting at ${STARTER_MONTH}.`,
      }
    case '/free-shorts-generator/de':
      return {
        line1: `Kineo erstellt aus einer Idee oder einem Skript einen fertigen vertikalen 9:16-Short auf Deutsch — mit KI-Stimme, generierten Szenen und Untertiteln.`,
        line2: `Neue Konten in unterstützten Ländern testen einen ${TRIAL_FREE_FILM_SECONDS}-Sekunden-Film kostenlos mit Wasserzeichen (ohne Karte); saubere Exporte starten ab US$ ${STARTER_USD_AMOUNT}/Monat.`,
      }
    case '/ai-video-generator/for/youtube-shorts':
      return {
        line1: `Kineo generates complete 9:16 faceless YouTube Shorts from a single idea or script — writing the hook, recording AI voiceover, generating scenes, and adding captions.`,
        line2: `New accounts${GRANT_COUNTRY_CLAUSE} receive one free watermarked ${TRIAL_FREE_FILM_SECONDS}-second film with no card; watermark-free paid plans start at ${STARTER_MONTH}.`,
      }
  }
}
