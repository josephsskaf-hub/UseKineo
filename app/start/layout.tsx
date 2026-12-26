import type { Metadata } from 'next'
import { TRIAL_CREDITS_SHOWN } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612

// Push #107 — dedicated Google Ads landing page. Stays out of the
// (dashboard) route group so it inherits zero shell: no Sidebar, no
// DashboardShell, no header/footer chrome from the marketing pages.
// This empty layout is intentional — it documents the isolation and
// guards against any future top-level wrapper being added globally.
export const metadata: Metadata = {
  title: 'Kineo — The Smart AI Tool That Turns Any Idea Into a Viral Short',
  description:
    `AI writes the script, finds footage, adds captions & music. Usually ready in 3–7 minutes. Free to start: ${TRIAL_CREDITS_SHOWN} credits, no card.`,
  robots: {
    index: false,
    follow: true,
  },
}

export default function StartLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
