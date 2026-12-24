// The browser inside another app (Instagram, TikTok, Facebook, ChatGPT…). Google refuses sign-in there
// (disallowed_useragent), so the person needs email or their own browser. One rule for every sign-in door.
const APPS = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|Pinterest|Line\/|MicroMessenger|BytedanceWebview|musical_ly|TikTok|Twitter|ChatGPT/i

export function isInAppBrowser(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent || ''): boolean {
  // Android marks its embedded view with "wv"; on iPhone every real browser says "Safari".
  return APPS.test(ua) || /\bwv\b/.test(ua) || (/iPhone|iPad|iPod/i.test(ua) && !/Safari/i.test(ua))
}
