import InstallGuide from './InstallGuide'
import './guide.css'

export const metadata = {
  title: 'Install Kineo',
  alternates: { canonical: '/install' },
}

export default function InstallPage() {
  return <InstallGuide />
}
