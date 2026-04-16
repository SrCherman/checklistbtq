'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function useTaskRealtime() {
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    // Inscreve-se nas mudanças da tabela task_runs
    const channel = supabase.channel('task_runs_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'task_runs' },
        (payload) => {
          console.log('Realtime Update Received!', payload)
          // Atualiza o cache do Next.js causando um re-fetch dos componentes do servidor
          router.refresh()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [router, supabase])
}
