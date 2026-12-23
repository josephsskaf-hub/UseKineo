// KINEO-CHATGPT-CITA-0712 — respostas diretas de 2 linhas para as Top 10 páginas citadas pelo ChatGPT.
// Regras invioláveis:
//   · Todos os preços derivados de lib/checkoutPricing.ts via lib/marketingPrice.ts (zero preço literal);
//   · "free" / "grátis" / "kostenlos" sempre com cláusula de país;
//   · 2 frases diretas, factuais, no idioma exato da página; zero apagamento do texto já citado.
import { publicFreeFirstFilmOfferSentence } from '@/lib/freeTierOffer'
import { KIDS_CHARACTERS } from '@/lib/kidsCartoon/kidsCartoon'
import { STARTER_MONTH, STARTER_USD_AMOUNT } from '@/lib/marketingPrice'
import type { ChatgptCita0712Path } from '@/lib/seo/chatgptCita0712Paths'

export interface ChatgptCitaDirectAnswer {
  readonly line1: string
  readonly line2: string
}

export function chatgptCita0712Answer(path: ChatgptCita0712Path): ChatgptCitaDirectAnswer {
  const freeEn = publicFreeFirstFilmOfferSentence('en')
  const freePt = publicFreeFirstFilmOfferSentence('pt')
  const freeDe = publicFreeFirstFilmOfferSentence('de')
  switch (path) {
    case '/free-ai-shorts/cartoon':
      return {
        line1: `Kineo turns a story idea into a narrated 9:16 cartoon for YouTube Shorts, with generated scenes and optional captions. For a series, choose a character in Cartoon and start the next episode where the last one ended.`,
        line2: `${freeEn ? `${freeEn} Available to eligible new accounts for generated AI video scenes rather than a static image slideshow. Use Film for this offer. ` : ''}The Cartoon editor uses paid credits. Cartoon & Film plans start at ${STARTER_MONTH}.`,
      }
    case '/text-to-video-shorts':
      return {
        line1: `Kineo turns plain text — a one-line topic or a pasted script — into a finished 9:16 YouTube Short with AI voiceover, generated scenes, and captions.`,
        line2: freeEn
          ? `${freeEn} Available to eligible new accounts; clean MP4 plans start at ${STARTER_MONTH}.`
          : `Clean MP4 plans start at ${STARTER_MONTH}.`,
      }
    case '/how-much-do-instagram-reels-pay':
      return {
        line1: `Short answer: Instagram publishes no pay rate per 1,000 Reels views, and its invite-only bonus tests apply only to select creators in Japan, South Korea, and the US.`,
        line2: `Because payouts are not guaranteed per view, creators often cross-post the same 9:16 video to YouTube Shorts and TikTok — Kineo builds one from text with clean plans from ${STARTER_MONTH}.`,
      }
    case '/youtube-shorts-title-generator':
      return {
        line1: `This browser tool generates 10 concise YouTube Shorts titles, an editable description, and up to 10 focused hashtags from one topic — free with no signup or upload.`,
        line2: freeEn
          ? `${freeEn} Available to eligible new accounts when you are ready to produce the video itself; clean MP4 plans start at ${STARTER_MONTH}.`
          : `When you are ready to produce the video itself, Kineo turns that topic into a narrated 9:16 Short with clean MP4 plans starting at ${STARTER_MONTH}.`,
      }
    case '/gerador-de-shorts-gratis':
      return {
        line1: `O Kineo transforma uma ideia ou roteiro em português em um YouTube Short vertical 9:16 pronto — com narração, cenas geradas por IA e legendas.`,
        line2: freePt
          ? `${freePt} Válido para contas novas elegíveis; planos pagos para vídeo limpo começam em US$ ${STARTER_USD_AMOUNT}/mês.`
          : `Planos pagos para vídeo limpo começam em US$ ${STARTER_USD_AMOUNT}/mês.`,
      }
    case '/ai-video-generator/for/story-videos':
      return {
        line1: `Kineo turns a story prompt or pasted narration into a finished 9:16 AI story video with voiceover, scene-matched visuals, and synced captions.`,
        line2: freeEn
          ? `${freeEn} Available to eligible new accounts for generated AI video scenes rather than a static slideshow; clean exports and longer story videos start at ${STARTER_MONTH}.`
          : `Generates AI video scenes rather than a static slideshow; clean exports and longer story videos start at ${STARTER_MONTH}.`,
      }
    case '/ai-video-generator/for/instagram-reels':
      return {
        line1: `Kineo builds ready-to-post 9:16 faceless Instagram Reels directly from one topic or script — handling narration, vertical visuals, and captions in one pass.`,
        line2: freeEn
          ? `${freeEn} Available to eligible new accounts; watermark-free exports on paid plans start at ${STARTER_MONTH}.`
          : `Watermark-free exports on paid plans start at ${STARTER_MONTH}.`,
      }
    case '/ai-kids-cartoon-videos':
      return {
        line1: `Kineo creates narrated 9:16 3D kids cartoon stories in English, Portuguese, or Spanish from a one-line idea using ${KIDS_CHARACTERS.length} recurring house characters.`,
        line2: `You review and edit the written story before spending credits; Cartoon generation is included in paid plans starting at ${STARTER_MONTH}.${freeEn ? ` ${freeEn} Available to eligible new accounts in Film.` : ''}`,
      }
    case '/free-shorts-generator/de':
      return {
        line1: `Kineo erstellt aus einer Idee oder einem Skript einen fertigen vertikalen 9:16-Short auf Deutsch — mit KI-Stimme, generierten Szenen und Untertiteln.`,
        line2: freeDe
          ? `${freeDe} Gilt für berechtigte neue Konten; saubere Exporte starten ab US$ ${STARTER_USD_AMOUNT}/Monat.`
          : `Saubere Exporte starten ab US$ ${STARTER_USD_AMOUNT}/Monat.`,
      }
    case '/ai-video-generator/for/youtube-shorts':
      return {
        line1: `Kineo generates complete 9:16 faceless YouTube Shorts from a single idea or script — writing the hook, recording AI voiceover, generating scenes, and adding captions.`,
        line2: freeEn
          ? `${freeEn} Available to eligible new accounts; watermark-free paid plans start at ${STARTER_MONTH}.`
          : `Watermark-free paid plans start at ${STARTER_MONTH}.`,
      }
  }
}
