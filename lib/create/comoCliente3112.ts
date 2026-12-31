// Só o servidor identifica a conta. A preferência de laboratório vive nesta aba.
export function internoNaAba3112(dono: string, parametro: string | null): boolean {
  const chave = 'kineo:interno:3112:' + dono
  try {
    if (parametro === '1') window.sessionStorage.setItem(chave, '1')
    else if (parametro !== null) window.sessionStorage.removeItem(chave)
    return window.sessionStorage.getItem(chave) === '1'
  } catch { return parametro === '1' }
}

export function comoCliente3112(casa: boolean, dono: string, parametro: string | null, motor: string, voz: string, infantil: unknown) {
  return casa && motor === 'seedance' && voz === 'narrator' && !infantil && !internoNaAba3112(dono, parametro)
    ? { como_cliente: true as const } : {}
}
