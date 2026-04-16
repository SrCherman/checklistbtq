'use client'

import { useTaskRealtime } from '@/hooks/useTaskRealtime'

export function RealtimeTaskListener() {
  useTaskRealtime()
  return null
}
