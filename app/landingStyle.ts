import { KLP_CSS } from './landingBase'
import { HOME_PRESENTATION_CSS } from '@/lib/ui/homePresentation'
import { KINEO_LANDING_THEME_CSS } from './kineoLandingTheme'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { EDITION_HOME_CSS } from '@/components/siteNovo/homeStyle'
import { HOME_MOBILE_CSS } from '@/components/home/homeMobileStyle'

// Mesma ordem de cascata. A prévia antiga continua com a base, sem a edição.
export const landingBase = (KLP_CSS + HOME_PRESENTATION_CSS + KINEO_LANDING_THEME_CSS).replace(/\/\*[\s\S]*?\*\//g, '')
export const landingStyle = STUDIO_PALETTE + EDITION_HOME_CSS + HOME_MOBILE_CSS + '\n' + landingBase
