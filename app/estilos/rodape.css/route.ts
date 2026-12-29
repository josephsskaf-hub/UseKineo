import { footerStyle } from '@/lib/ui/footerStyle'
import { responderCss } from '@/lib/ui/folhaPublica'

export const dynamic = 'force-static'
export const fetchCache = 'force-no-store'

export function GET() {
  return responderCss(footerStyle)
}
