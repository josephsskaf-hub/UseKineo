import InstallGuide from './InstallGuide'
import './guide.css'

export const metadata = {
  title: 'Install Kineo',
  icons: { icon: '/icon.png', apple: '/pwa/apple-touch.png' },
  alternates: { canonical: '/install' },
}

export default function InstallPage() {
  return <InstallGuide />
}
