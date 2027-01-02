import type { FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'

// Only the in-process request created after the reservation can consume this grant.
type Grant = { owner: string; generation: string; seconds: number; quality: string; snapshot: FilmQualitySnapshot | null; voice?: unknown }
type Brief = ReturnType<typeof import('./take2').rewrite>
export const takeWriters = new WeakMap<Request, Brief>()
export function consumeWriter(req: Request) {
  const brief = takeWriters.get(req)
  takeWriters.delete(req)
  return brief
}
const grants = new WeakMap<Request, Grant>()
export function authorizeTake(req: Request, grant: Grant) { grants.set(req, grant) }
export function consumeTake(req: Request, owner: string, generation: string) {
  const grant = grants.get(req)
  grants.delete(req)
  return grant?.owner === owner && grant.generation === generation ? grant : null
}
