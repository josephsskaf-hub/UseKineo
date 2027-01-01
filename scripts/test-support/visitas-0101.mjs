// Mantém os passos da jornada e inclui a abertura e a prova de cada sessão de teste.
export function comAbertura(sinais) {
  const linhas = sinais.map(s => ({ is_bot: 'false', ...s }))
  for (const id of new Set(linhas.flatMap(s => s.user_id && s.session_id ? [s.session_id] : []))) {
    const grupo = linhas.filter(s => s.session_id === id)
    const primeiro = grupo.sort((a, b) => a.created_at.localeCompare(b.created_at))[0]
    const pouso = grupo.find(s => s.name === 'landing_session_started') ?? {
      session_id: id, user_id: primeiro.user_id, name: 'landing_session_started', path: null,
      created_at: primeiro.created_at, is_bot: 'false',
    }
    if (!grupo.includes(pouso)) linhas.push(pouso)
    linhas.push({ ...pouso, name: 'visit_stay', path: null, clicked: true })
  }
  return linhas
}
