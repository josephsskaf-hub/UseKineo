import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash, createHmac, createPublicKey, timingSafeEqual, verify } from 'node:crypto'
import { contextoFila3112 } from './filaComAviso3112'
import { habilitado3112 } from './terminaSemAba3112'
import { composeClaimId } from '@/lib/composeClaim'
import { cinematicClaimId, validCinematicGenerationId } from './claim'

type Fornecedor = 'fal' | 'creatomate'
const fila = new AsyncLocalStorage<{ aviso?: string }>()
contextoFila3112(() => fila.getStore()?.aviso)

export function noDespacho3112<T>(fn: () => T) {
  return fila.run({}, fn)
}
export function vincularFila3112(userId: string, id: string, email?: string | null) {
  const ctx = fila.getStore()
  if (ctx) ctx.aviso = endereco3112('fal', userId, id, email)
}

function codigo(f: Fornecedor, claim: string, montagem: string, t: string, exp: string, secret: string) {
  return createHmac('sha256', secret).update(['fim-sem-aba-3112', f, claim, montagem, t, exp].join(':')).digest('hex')
}

const validade = (f: Fornecedor) => (f === 'creatomate' ? 2 : 4) * 3600000

export function endereco3112(f: Fornecedor, userId: string, id: string, email?: string | null) {
  const secret = process.env.CRON_SECRET
  if (!secret || !habilitado3112(email) || !validCinematicGenerationId(id)) return
  const claim = cinematicClaimId(userId, id)
  const t = String(Date.now())
  const montagem = composeClaimId(userId, id)
  const exp = String(Number(t) + validade(f))
  const q = new URLSearchParams({ f, claim, montagem, t, exp, codigo: codigo(f, claim, montagem, t, exp, secret) })
  return 'https://www.usekineo.com/api/fim-sem-aba?' + q
}

export function identificar3112(q: URLSearchParams) {
  const secret = process.env.CRON_SECRET
  const f = q.get('f'), claim = q.get('claim') ?? '', t = q.get('t') ?? '', mac = q.get('codigo') ?? ''
  const montagem = q.get('montagem') ?? '', exp = q.get('exp') ?? ''
  if (!secret || (f !== 'fal' && f !== 'creatomate') || !/^[a-f0-9-]{36}$/.test(claim) ||
    !/^\d{13}$/.test(t) || !/^[0-9a-f]{64}$/.test(mac) || Number(t) > Date.now() + 60000 ||
    !/^[a-f0-9-]{36}$/.test(montagem) || !/^\d{13}$/.test(exp) ||
    Number(exp) !== Number(t) + validade(f) || Date.now() >= Number(exp)) return null
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(codigo(f, claim, montagem, t, exp, secret)))) return null
  return { f, claim, montagem } as const
}

// A fal assina os bytes originais. Só chaves públicas Ed25519 do endpoint fixo.
let cache: { ate: number; chaves: string[] } | undefined
async function chavesFal() {
  if (cache && cache.ate > Date.now()) return cache.chaves
  const r = await fetch('https://rest.fal.ai/.well-known/jwks.json', {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(3000),
  })
  if (!r.ok) throw Error('JWKS indisponível')
  const { keys } = await r.json()
  const chaves = keys.filter((k: JsonWebKey) => k.kty === 'OKP' && k.crv === 'Ed25519' && k.x)
    .map((k: JsonWebKey) => k.x)
  if (!chaves.length) throw Error('JWKS vazio')
  cache = { ate: Date.now() + 3600000, chaves }
  return cache.chaves
}

export async function pedidoFal3112(h: Headers, bytes: Uint8Array) {
  const id = h.get('x-fal-webhook-request-id'), user = h.get('x-fal-webhook-user-id')
  const ts = h.get('x-fal-webhook-timestamp') ?? '', sig = h.get('x-fal-webhook-signature') ?? ''
  if (!id || !user || !/^\d{10}$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > 300 ||
      !/^[a-f0-9]{128}$/i.test(sig)) return null
  const msg = Buffer.from([id, user, ts, createHash('sha256').update(bytes).digest('hex')].join('\n'))
  for (const x of await chavesFal()) {
    const key = createPublicKey({ format: 'jwk', key: { kty: 'OKP', crv: 'Ed25519', x } })
    if (verify(null, msg, key, Buffer.from(sig, 'hex'))) return id
  }
  return null
}
