// Quem abriu "Use email" e troca entre entrar e criar conta não começa de novo: os campos já vêm abertos, com o e-mail digitado.
// Fica só na memória desta página, por poucos segundos. Nada vai para a URL nem para o armazenamento do navegador.
const VALE_MS = 10_000
let troca: { em: number; email: string } | null = null

export function levaEmail(email: string) {
  troca = { em: Date.now(), email }
}

/** O e-mail trazido da outra tela ('' quando nada foi digitado), ou null para quem não veio dela. */
export function trouxeEmail(): string | null {
  return troca && Date.now() - troca.em < VALE_MS ? troca.email : null
}
