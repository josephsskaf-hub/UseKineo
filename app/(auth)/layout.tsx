import type { Metadata } from 'next'

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: true,
  },
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  // No celular o aviso de cookies mora aqui, depois da tela: ele não cobre nem empurra os botões de entrar.
  return <>{children}<div id="auth-cookie-slot" className="ap-cookies" /></>
}
