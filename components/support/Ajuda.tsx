'use client'

// As dúvidas que mais chegam, cada uma com a resposta e o caminho, e o e-mail. Garantia e créditos saem do código; as respostas são as da página de planos.
import ReportFilm from '@/components/ReportFilm'
import Link from 'next/link'
import { useNaLingua } from '@/components/NaLingua'
import { MONEY_BACK_GUARANTEE } from '@/lib/checkoutPricing'

const DUVIDAS: readonly { q: string; a: readonly string[]; href?: string; acao?: string }[] = [
  { q: 'What happens if a video fails to generate?', a: ['Your credits are refunded automatically, the moment the render fails — no support ticket needed. You only ever pay for videos you actually receive.'] },
  { q: 'Where is my film?', a: ['Every film you make stays in your Library. If you leave while it is being made, we email you the link when it is ready.'], href: '/library', acao: 'Open the Library' },
  { q: 'How do credits work?', a: ['You see the price in credits before you confirm, and nothing is charged until then.', 'The credits of your plan arrive every month. What is left does not carry over to the next month.'], href: '/pricing', acao: 'See plans' },
  { q: 'Can I cancel anytime?', a: ['Yes, cancel from your account settings at any time. No contracts, no commitments.'], href: '/account?tab=billing', acao: 'Plans and billing' },
  { q: 'Is there a money-back guarantee?', a: [`Yes. ${MONEY_BACK_GUARANTEE}`], href: '/refund', acao: 'Refunds' },
  { q: 'Why does my free film have a watermark?', a: ['Free films carry a small Kineo watermark. Films made on a paid plan come out clean.'] },
  { q: 'Scripts saved from ChatGPT or Claude', a: ['The tools return the script and its duration assessment. Opening a saved-script link does not render a video. You can request access to or deletion of your saved script by email.'] },
]

export default function Ajuda({ email }: { /** `mailto:` com o endereço do atendimento. */ email: string }) {
  const naLingua = useNaLingua()
  const endereco = email.replace('mailto:', '')
  return <>
    <div className="legal-help"><a href={email}>{endereco}</a><ReportFilm support /></div>
    {naLingua(<section id="questions">
      <h2>Frequently asked questions</h2>
      <div>
        {DUVIDAS.map((d) => <details key={d.q}>
          <summary><h3>{d.q}</h3></summary>
          <div>
            {d.a.map((p) => <p key={p}>{p}</p>)}
            {d.href && <p><Link href={d.href}>{`${d.acao} →`}</Link></p>}
          </div>
        </details>)}
      </div>
    </section>)}
    {naLingua(<section id="write">
      <h2>Write to us</h2>
      <p>Tell us what you tried and the exact error. If it is about a film or a saved script, send its link. Do not send passwords, payment card details or identity documents.</p>
      <p><a href={email} translate="no">{endereco}</a></p>
      <nav className="legal-help" aria-label="Policies">
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/terms">Terms of Service</Link>
        <Link href="/refund">Refunds</Link>
      </nav>
    </section>)}
  </>
}
