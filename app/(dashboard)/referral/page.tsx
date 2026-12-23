// O convite tem endereço próprio (faixas e e-mails apontam para cá). A mesma peça mora em Account, "Refer and earn".
import ReferralCard from '@/components/ReferralCard'
import TituloDoConvite from '@/components/conta/TituloDoConvite'

export const metadata = { title: 'Invite & Earn — Kineo' }

export default function ReferralPage() {
  return (
    <div className="account-workspace">
      <TituloDoConvite />
      <div className="account-section">
        <section className="account-bloco"><ReferralCard /></section>
      </div>
    </div>
  )
}
