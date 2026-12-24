import type { ReactNode } from 'react'
import AdminMoldura from '@/components/admin/AdminMoldura'
import AdminShell from '@/components/admin/AdminShell'
import './admin-porcelain.css'

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminMoldura tela={children}><AdminShell>{children}</AdminShell></AdminMoldura>
}
