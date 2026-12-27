'use client'

// A conta no canto de cima: a bolinha da inicial, o primeiro nome e o plano. Abre o mesmo menu da conta que a engrenagem abria.
// O QUE NÃO PODE VOLTAR: nome de outra pessoa na tela, nem por um quadro. Até o servidor confirmar quem é, só a bolinha neutra.
import { useEffect, useState } from 'react'
import AccountMenuTrigger from '@/components/AccountMenuTrigger'
import { useAccountActor } from '@/components/AccountActorContext'
import { readAccountMenuCredits, readAccountMenuUser, useAccountMenuScope, type AccountPerson } from '@/components/AccountMenuScope'
import { isCreditsReadFailure } from '@/lib/creditsReadFailure'
import { accountDisplayName, accountFirstName, accountInitial, accountPlanName } from '@/lib/ui/accountMenu'

/** Quem está na conta, só depois de confirmado e só se ainda for a conta aberta neste navegador. */
export function useAccountPerson(signedIn?: boolean): AccountPerson | null {
  const actor = useAccountActor()
  const scope = useAccountMenuScope()
  const [person, setPerson] = useState<AccountPerson | null>(() => scope?.person.known ?? null)

  useEffect(() => {
    if (!scope || signedIn === false || typeof actor !== 'string') return
    let active = true
    const show = (next: AccountPerson) => { scope.person.known = next; if (active) setPerson(next) }
    async function read(account: NonNullable<typeof scope>) {
      const user = await readAccountMenuUser(account)
      if (!user || user.id !== actor) return
      const known = account.person.known
      const base = { id: user.id, displayName: accountDisplayName(user), plan: known?.id === user.id ? known.plan : null }
      show(base)
      const response = await readAccountMenuCredits(account)
      const result = await response.json()
      if (!isCreditsReadFailure(response.status, result) && typeof result?.plan === 'string') show({ ...base, plan: result.plan })
    }
    void read(scope).catch(() => {}) // sem resposta, fica o que já estava: a bolinha, ou o nome sem o plano
    // TROCA-BONITA-2712 — quem trocou de plano sem sair da página vê o nome do plano novo. O saldo ao lado já pede a leitura nova neste aviso; aqui se usa a mesma resposta.
    const reler = () => { setTimeout(() => { if (active) void read(scope).catch(() => {}) }, 0) }
    window.addEventListener('creditsChanged', reler)
    return () => { active = false; window.removeEventListener('creditsChanged', reler) }
  }, [actor, scope, signedIn])

  return person && person.id === actor ? person : null
}

export default function ContaDoTopo({ signedIn }: { signedIn?: boolean }) {
  const person = useAccountPerson(signedIn)
  const plan = person && accountPlanName(person.plan)
  return <AccountMenuTrigger signedIn={signedIn} label="Account" className="conta-topo">
    <span className="conta-topo-bola" data-clarity-mask="true" aria-hidden="true">
      {person ? accountInitial(person.displayName) : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="8.5" r="3.8" /><path d="M4.8 20c1.2-3.6 3.9-5.5 7.2-5.5s6 1.9 7.2 5.5" />
      </svg>}
    </span>
    {person && <span className="conta-topo-texto">
      <b data-clarity-mask="true" dir="auto">{accountFirstName(person.displayName)}</b>
      {plan && <small>{plan}</small>}
    </span>}
  </AccountMenuTrigger>
}
