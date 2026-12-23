/** Lê no máximo `limit` pedaços ao mesmo tempo e devolve na ordem pedida. Um erro derruba a leitura inteira. */
export async function emLotes<T,R>(items:T[], limit:number, read:(item:T)=>Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0, failed = false
  await Promise.all(Array.from({length:Math.min(limit,items.length)}, async () => {
    while (!failed && next < items.length) {
      const i = next++
      try { out[i] = await read(items[i]) } catch (error) { failed = true; throw error }
    }
  }))
  return out
}
