export async function call(action: string, fields: Record<string, unknown> = {}) {
  const res = await fetch('/api/perrengue', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...fields }), cache: 'no-store', keepalive: action === 'watched',
  })
  const data = await res.json()
  if (!res.ok || data.error) throw Error(data.error || 'Não foi possível concluir. Tente novamente.')
  return data
}
export function message(err: unknown) {
  return err instanceof Error && /^[A-ZÀ-Ú]/.test(err.message) && !/fetch|JSON|network|load failed/i.test(err.message)
    ? err.message : 'Não foi possível conectar. Confira a internet e tente de novo.'
}
