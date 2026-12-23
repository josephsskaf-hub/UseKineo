// KINEO-LOGIN-QUADRO-0411 — fundador 04/11: "vai ter três logins" (Google, Apple e Microsoft).
// Fallback for the initial render. The apple flag in Supabase Auth settings controls visibility.
export const APPLE_LOGIN_LIVE: boolean = false
export const MICROSOFT_LOGIN_LIVE: boolean = true
// The iPhone app signs in with Apple natively and only needs the provider on in Supabase. The site
// also needs its own Apple web credentials, so its button stays hidden until this is true.
export const APPLE_LOGIN_WEB_LIVE: boolean = false
