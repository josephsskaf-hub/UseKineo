
import type { ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { checkoutSavedPlanVisible } from '@/lib/growth/checkoutSavedPlanRelease'
import { SavedPlanReleaseProvider } from '@/components/checkout/SavedPlanActions'
import { RegrasDoCredito } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regrasNaTela } from '@/lib/credits/regraNaTelaServer2701' // KINEO-CREDITO-POR-SEGUNDO-2612

export default async function CheckoutCancelledLayout({ children }: { children: ReactNode }) {
  const enabled = await checkoutSavedPlanVisible(async () => (await createClient().auth.getUser()).data.user?.email ?? null)
  return <RegrasDoCredito valor={await regrasNaTela()}>{enabled ? <SavedPlanReleaseProvider>{children}</SavedPlanReleaseProvider> : children}</RegrasDoCredito>
}
