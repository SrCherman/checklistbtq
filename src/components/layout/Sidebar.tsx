'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, Users, Building2, ClipboardList, CheckSquare, 
  Layers, ShieldCheck, BarChart3, History, Target, X
} from 'lucide-react'

interface SidebarProps {
  isOpen: boolean
  userRole?: string
  onClose?: () => void
}

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['super_admin', 'admin', 'gestor', 'colaborador'] },
  { name: 'Minhas Tarefas', href: '/dashboard/tasks', icon: CheckSquare, roles: ['super_admin', 'admin', 'gestor', 'colaborador'] },
  { name: 'Metas', href: '/dashboard/goals', icon: Target, roles: ['super_admin', 'admin', 'gestor', 'colaborador'] },
  { name: 'Aprovações', href: '/dashboard/review', icon: ShieldCheck, roles: ['super_admin', 'admin', 'gestor'] },
  { name: 'Templates', href: '/dashboard/templates', icon: ClipboardList, roles: ['super_admin', 'admin', 'gestor'] },
  { name: 'Histórico', href: '/dashboard/history', icon: History, roles: ['super_admin', 'admin', 'gestor'] },
  { name: 'Relatórios', href: '/dashboard/reports', icon: BarChart3, roles: ['super_admin', 'admin', 'gestor'] },
  { name: 'Equipe', href: '/dashboard/users', icon: Users, roles: ['super_admin', 'admin'] },
  { name: 'Unidades', href: '/dashboard/units', icon: Building2, roles: ['super_admin', 'admin'] },
  { name: 'Setores', href: '/dashboard/sectors', icon: Layers, roles: ['super_admin', 'admin'] },
]

export function Sidebar({ isOpen, userRole, onClose }: SidebarProps) {
  const pathname = usePathname()
  const filteredItems = userRole 
    ? navItems.filter(item => item.roles.includes(userRole))
    : navItems

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-[272px] transform bg-black transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:static md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Header logo area */}
      <div className="flex h-[72px] items-center justify-between px-5 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/[0.06] shadow-lg">
            <img src="/logo-btq.svg" alt="BTQ Logo" className="w-7 h-7 object-contain" />
          </div>
          <div className="flex flex-col">
            <span className="text-[15px] font-extrabold text-white leading-none tracking-tight">BTQ</span>
            <span className="text-[10px] font-semibold text-white/40 uppercase tracking-[0.2em] mt-0.5">Check List</span>
          </div>
        </div>
        {/* Close button - mobile only */}
        <button
          onClick={onClose}
          className="md:hidden flex items-center justify-center h-8 w-8 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all"
          aria-label="Fechar menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-0.5 px-3 py-4 overflow-y-auto max-h-[calc(100vh-72px)] sidebar-scrollbar">
        <span className="text-[10px] font-bold text-white/25 uppercase tracking-[0.15em] px-3 mb-2">Menu Principal</span>
        {filteredItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-white text-black shadow-lg shadow-white/5'
                  : 'text-white/50 hover:bg-white/[0.06] hover:text-white/90'
              }`}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-black rounded-r-full" />
              )}
              <item.icon className={`h-[18px] w-[18px] flex-shrink-0 transition-colors duration-200 ${
                isActive ? 'text-black' : 'text-white/30 group-hover:text-white/70'
              }`} />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-2 px-2">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-medium text-white/25">Sistema Ativo</span>
        </div>
      </div>
    </aside>
  )
}
