'use client'

import { useState, ReactNode } from 'react'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'

export function DashboardShell({
  children,
  userEmail,
  userRole,
}: {
  children: ReactNode
  userEmail: string
  userRole?: string
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const closeSidebar = () => setIsSidebarOpen(false)

  return (
    <div className="flex h-[100dvh] bg-neutral-50 dark:bg-neutral-950 overflow-hidden relative w-full">
      {/* Backdrop for mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/60 md:hidden backdrop-blur-sm transition-opacity duration-300"
          onClick={closeSidebar}
        />
      )}
      
      <Sidebar isOpen={isSidebarOpen} userRole={userRole} onClose={closeSidebar} />
      
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header 
          userEmail={userEmail} 
          onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)} 
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  )
}
