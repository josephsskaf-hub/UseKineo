// Só veta uma cláusula candidata. Não acrescenta restrições aos demais planos.
export function semContradicao2912(plano: string, humano?: boolean): string {
  return humano === true ? plano.replace(/ ?No people, no human figures and no faces anywhere in this shot\./gu, '') : plano
}
