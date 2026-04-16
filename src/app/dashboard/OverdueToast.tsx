'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'
import { AlertTriangle } from 'lucide-react'

export function OverdueToast({ count }: { count: number | null }) {
  useEffect(() => {
    if (count && count > 0) {
      toast.warning(`Atenção: Você tem ${count} tarefa(s) em atraso!`, {
        icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
        duration: 8000,
        position: 'top-right'
      })
    }
  }, [count])

  return null
}
