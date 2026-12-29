import { redirect } from 'next/navigation'

// Account preserves this tab through authentication, even after a session expires.
export default function ReferralPage() {
  redirect('/account?tab=earn')
}
