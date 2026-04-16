'use client'

import { logout } from '@/app/(auth)/login/actions'
import { LogOut, Menu } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { NotificationToggle } from '@/components/NotificationToggle'

interface HeaderProps {
  userEmail: string
  onMenuToggle: () => void
}

export function Header({ userEmail, onMenuToggle }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-[60px] w-full items-center justify-between border-b border-neutral-200/60 bg-white/80 backdrop-blur-xl px-4 md:px-6 dark:bg-neutral-950/80 dark:border-white/[0.06]">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="md:hidden inline-flex items-center justify-center rounded-xl p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 focus:outline-none transition-all duration-200 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {/* Logo area - visible on mobile where sidebar is hidden */}
        <div className="flex items-center gap-2.5 md:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black shadow-sm">
            <img src="/logo-btq.svg" alt="BTQ Logo" className="w-5 h-5 object-contain" />
          </div>
          <span className="font-extrabold text-black dark:text-white tracking-tight text-base">
            BTQ
          </span>
        </div>
        {/* Breadcrumb area on desktop */}
        <div className="hidden md:flex items-center">
          <span className="text-sm font-medium text-neutral-400 dark:text-neutral-500">
            Painel de Controle
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <NotificationToggle />
        <ThemeToggle />
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-50 dark:bg-white/5">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 truncate max-w-[180px]">{userEmail}</span>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-500 transition-all duration-200 hover:bg-red-50 hover:text-red-600 dark:bg-white/5 dark:text-neutral-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </form>
      </div>
    </header>
  )
}
