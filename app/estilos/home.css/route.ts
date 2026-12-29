import { landingStyle } from '@/app/landingStyle'
import { responderCss } from '@/lib/ui/folhaPublica'

export const dynamic = 'force-static'
export const fetchCache = 'force-no-store'

export function GET() {
  return responderCss(landingStyle)
}
