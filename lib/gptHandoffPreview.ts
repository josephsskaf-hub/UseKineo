import { isLikelyBot } from './requestIdentityCore'

export function linkPreviewAgent(ua: string | null | undefined) {
  return /whatsapp|facebookexternalhit|facebot|slack|linkedinbot|skypeuripreview|telegrambot|discordbot|meta-external/i.test(ua ?? '')
}

export function handoffPreview(headers: Pick<Headers, 'get'>) {
  const ua = headers.get('user-agent')
  return isLikelyBot(ua) || linkPreviewAgent(ua) ||
    /prefetch|prerender/i.test([headers.get('purpose'), headers.get('sec-purpose'), headers.get('x-purpose')].join(' ')) ||
    !!headers.get('next-router-prefetch') || !!headers.get('x-middleware-prefetch')
}
