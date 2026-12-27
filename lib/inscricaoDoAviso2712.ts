// "Your film is ready" que chega mesmo com a página fechada: registra o service worker e guarda a inscrição da conta.
// Só roda com a permissão já dada pela pessoa. Nunca lança e nunca espera além do prazo: sem inscrição, fica o aviso da própria aba.
import { VAPID_PUBLIC_KEY } from '@/lib/pushPublicKey'

function bytes(base64: string): Uint8Array {
  const b64 = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

export function podeInscrever2712(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

async function inscrever(): Promise<boolean> {
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: bytes(VAPID_PUBLIC_KEY) as unknown as ArrayBuffer,
  })
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sub.toJSON()),
    keepalive: true,
  })
  return res.ok
}

/** O clique e a mudança de permissão podem pedir ao mesmo tempo: os dois esperam a mesma inscrição. */
let emAndamento: Promise<boolean> | null = null

/** true = o servidor tem para onde avisar. false = navegador sem suporte, permissão negada, falha ou demora. */
export async function inscreverAviso2712(prazoMs = 10_000): Promise<boolean> {
  try {
    if (!podeInscrever2712() || Notification.permission !== 'granted') return false
    emAndamento ??= inscrever().finally(() => { emAndamento = null })
    return await Promise.race([emAndamento, new Promise<boolean>((r) => setTimeout(() => r(false), prazoMs))])
  } catch {
    return false
  }
}
