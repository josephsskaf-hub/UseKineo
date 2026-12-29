type Result<T> = { data: T[] | null; error: { message: string } | null }

// A leitura normal exclui a quarentena antes do limite. Se o filtro falhar
// ou demorar, tentar uma vez sem o filtro, mantendo o dono e a sessão.
// Na recuperação a visibilidade precisa estar explícita em todas as linhas.
export async function readVisibleFilms<T extends { published_via?: unknown }>(
  read: (filter: boolean, signal: AbortSignal) => PromiseLike<Result<T>>,
): Promise<Result<T>> {
  for (const filter of [true, false]) {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const result = await Promise.race([
        read(filter, controller.signal),
        new Promise<null>(resolve => {
          timer = setTimeout(() => {
            controller.abort()
            resolve(null)
          }, filter ? 2500 : 5000)
        }),
      ])
      if (!result) continue
      if (result.error) {
        // O chamador ainda faz a leitura com as colunas antigas.
        if (!filter || /column .* does not exist|42703/.test(result.error.message)) return result
        continue
      }
      if (!result.data || (!filter && result.data.some(row => !('published_via' in row)))) continue
      return { data: result.data.filter(row => row.published_via !== 'quarantine'), error: null }
    } catch {
      // Falha de transporte. Nunca transformar uma falha dupla em acervo vazio.
    } finally {
      clearTimeout(timer)
    }
  }
  return { data: null, error: { message: 'Film collection unavailable' } }
}
