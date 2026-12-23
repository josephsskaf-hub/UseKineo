// KINEO-LOGIN-QUADRO-0411 — fundador 04/11: "vai ter três logins" (Google, Apple e Microsoft).
// Fallback for the initial render. The apple flag in Supabase Auth settings controls visibility.
export const APPLE_LOGIN_LIVE: boolean = false
export const MICROSOFT_LOGIN_LIVE: boolean = true
// The iPhone app signs in with Apple natively. The site uses its own Apple web credentials, which
// Supabase stores and which expire every 6 months; set this to false to hide the site's button.
export const APPLE_LOGIN_WEB_LIVE: boolean = true
