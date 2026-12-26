// KINEO-COMPRA-APPLE-2312 — liga o miolo (apply.ts) ao banco do site. Só servidor.
import { createHash } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { AppleDeps } from '@/lib/payments/apple/apply'
import { appleVerifierFor } from '@/lib/payments/apple/verify'
import { cotaPelaConta } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-POR-SEGUNDO-2612

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = SupabaseClient<any, any, any>

export function appleAdmin(): Admin | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}

export function sandboxUsers(raw: string | undefined = process.env.KINEO_APPLE_SANDBOX_USERS): ReadonlySet<string> {
  return new Set((raw ?? '').split(',').map((id) => id.trim().toLowerCase()).filter(Boolean))
}

export function eventId(seed: string): string {
  const h = createHash('sha256').update(seed).digest('hex').slice(0, 32)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function appleDeps(admin: Admin, path: string): AppleDeps {
  return {
    verifierFor: appleVerifierFor,
    sandboxUsers: sandboxUsers(),
    creditsFor: (userId, product) => cotaPelaConta(admin, userId, product.tier, product.credits), // KINEO-CREDITO-POR-SEGUNDO-2612
    async rpc(name, args) {
      const { data, error } = await admin.rpc(name, args)
      if (error) throw new Error(`${name}: ${error.code ?? ''} ${error.message}`)
      return (data ?? {}) as Record<string, unknown>
    },
    async noticeSeen(id) {
      const { data, error } = await admin.from('apple_events').select('id').eq('id', id).maybeSingle()
      if (error) throw new Error(`apple_events read: ${error.code}`)
      return Boolean(data)
    },
    async saveNotice(row) {
      const { error } = await admin.from('apple_events').insert(row)
      if (error && error.code !== '23505') throw new Error(`apple_events write: ${error.code}`)
    },
    async event(name, userId, key, metadata) {
      try {
        const row = { id: eventId(`${name}:apple:${key}`), name, user_id: userId, path, session_id: null, metadata }
        const { error } = await admin.from('events').insert(row)
        if (!error || error.code === '23505') return
        // Conta apagada entre a compra e o aviso: o registro fica, sem a pessoa.
        const semConta = userId && error.code === '23503' ? (await admin.from('events').insert({ ...row, user_id: null })).error : error
        if (semConta && semConta.code !== '23505') console.error('[apple] event insert failed:', name, semConta.code)
      } catch (error) {
        console.error('[apple] event insert threw:', name, error instanceof Error ? error.message : 'unknown')
      }
    },
  }
}
