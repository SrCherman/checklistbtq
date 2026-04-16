/**
 * Push notification helper — sends push notifications from server actions.
 * Uses internal API call to /api/push/send.
 */

interface SendPushOptions {
  title: string
  body: string
  url?: string
  tag?: string
  requireInteraction?: boolean
  userId?: string
  userIds?: string[]
  companyId?: string
}

export async function sendPushNotification(options: SendPushOptions) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL 
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin.replace(/:\d+$/, '') 
      : 'http://localhost'
    
    // Use internal fetch to the push/send API
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || `${baseUrl}:3000`
    
    const res = await fetch(`${appUrl}/api/push/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify(options),
    })

    if (!res.ok) {
      const err = await res.json()
      console.error('Push notification failed:', err)
      return { success: false, error: err }
    }

    return await res.json()
  } catch (err) {
    console.error('Push notification error:', err)
    return { success: false, error: err }
  }
}

/**
 * Convenience: notify a user about a new task
 */
export async function notifyNewTask(userId: string, taskName: string) {
  return sendPushNotification({
    title: '📋 Nova Tarefa Atribuída',
    body: `Você recebeu a tarefa: ${taskName}`,
    url: '/dashboard/tasks',
    tag: 'new-task',
    userId,
  })
}

/**
 * Convenience: notify task completed (for reviewer)
 */
export async function notifyTaskCompleted(reviewerIds: string[], taskName: string, executorName: string) {
  return sendPushNotification({
    title: '✅ Tarefa Concluída',
    body: `${executorName} finalizou: ${taskName}`,
    url: '/dashboard/review',
    tag: 'task-completed',
    requireInteraction: true,
    userIds: reviewerIds,
  })
}

/**
 * Convenience: notify task approved/rejected
 */
export async function notifyTaskReviewed(userId: string, taskName: string, decision: 'approved' | 'rejected') {
  const emoji = decision === 'approved' ? '🎉' : '🔄'
  const status = decision === 'approved' ? 'aprovada' : 'devolvida para revisão'
  
  return sendPushNotification({
    title: `${emoji} Tarefa ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    body: `Sua tarefa "${taskName}" foi ${status}`,
    url: '/dashboard/tasks',
    tag: 'task-reviewed',
    userId,
  })
}

/**
 * Convenience: notify approaching deadline
 */
export async function notifyDeadlineApproaching(userId: string, taskName: string, hoursLeft: number) {
  return sendPushNotification({
    title: '⏰ Prazo se Aproximando',
    body: `"${taskName}" vence em ${hoursLeft}h`,
    url: '/dashboard/tasks',
    tag: 'deadline-warning',
    requireInteraction: true,
    userId,
  })
}
