import type { FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'

// Only the in-process request created after the reservation can consume this grant.
type Grant = { owner: string; generation: string; seconds: number; quality: string; snapshot: FilmQualitySnapshot | null; voice?: unknown }
export const takeWriters = new WeakSet<Request>()
const grants = new WeakMap<Request, Grant>()
export function authorizeTake(req: Request, grant: Grant) { grants.set(req, grant) }
export function consumeTake(req: Request, owner: string, generation: string) {
  const grant = grants.get(req)
  grants.delete(req)
  return grant?.owner === owner && grant.generation === generation ? grant : null
}
