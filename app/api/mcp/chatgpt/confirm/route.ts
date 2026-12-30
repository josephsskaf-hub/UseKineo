import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { studioAdmin } from '@/lib/mcp/studioOauthStore'
import { inPluginFilm, pluginPath, pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'
import { canFilm, pluginAllowsEmail } from '@/lib/mcp/pluginOauth'
import { readPluginQuote, saveWebApproval } from '@/lib/mcp/pluginConsent'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
const SITE = 'https://www.usekineo.com'
const confirmPath = () => pluginPath() + '/confirm'

function page(status: number, message: string, quote?: string) {
  // Only the verified, restricted-alphabet fields from readPluginQuote enter this page.
  return new NextResponse(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Review your film · Kineo</title>
<style>body{background:#111316;color:#f5f5f6;font:17px/1.55 system-ui;margin:12vh auto;max-width:26rem;padding:1.3rem}h1{font-size:1.7rem}button,a{font:inherit;color:#86dfff}button{cursor:pointer;background:#c5f17f;color:#101410;border:0;border-radius:12px;padding:.8rem 1.2rem;font-weight:650}</style>
<main><h1>Review your film</h1><p>${message}</p>${quote ? `<p>Match this reference with the request in your conversation. Approve only if it matches. Kineo will use these credits when you return to the chat and ask to start this film.</p>
<form method="post" action="${confirmPath()}"><input type="hidden" name="quote" value="${quote}"><button>Approve this film</button></form><p>Close this page to cancel.</p>` : ''}</main></html>`, {
    status, headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'strict-origin',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex',
    },
  })
}

async function review(req: NextRequest, post: boolean) {
  if (!pluginFilmaEnabled() || req.nextUrl.origin !== SITE) return new NextResponse(null, { status: 404 })
  if (post && (req.headers.get('origin') !== SITE || !req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))) {
    return page(403, 'Open the review link in your conversation again.')
  }
  const quote = post ? new URLSearchParams(await req.text()).get('quote') : req.nextUrl.searchParams.get('quote')
  if (!quote || quote.length > 180) return page(400, 'Request a new review in the conversation.')
  const { data: { user } } = await createClient().auth.getUser()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user && !post) {
    const login = new URL('/login', SITE)
    login.searchParams.set('utm_source', 'kineo_chatgpt_plugin')
    login.searchParams.set('redirect', confirmPath() + '?quote=' + encodeURIComponent(quote))
    return NextResponse.redirect(login, { headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })
  }
  if (!user || !(inPluginFilm() ? canFilm : pluginAllowsEmail)(user.email ?? null, user.id)) return page(403, 'Sign in with the linked Kineo account.')
  const value = readPluginQuote(user.id, quote)
  if (!value) return page(403, 'This review expired or belongs to another account. Ask for a new review.')
  if (!post) return page(200, `Film ${value.reference} · ${value.duration} seconds · ${value.credits} credits`, quote)
  const db = studioAdmin()
  if (!db || !(await saveWebApproval(db, user.id, quote))) return page(503, 'Approval was not saved. Please try again.')
  return page(200, `Approved film ${value.reference}. Return to your conversation and ask to start the approved film. This page has spent no credits.`)
}

export function GET(req: NextRequest) { return review(req, false) }
export function POST(req: NextRequest) { return review(req, true) }
