import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'
import { ReviewList } from './ReviewList'

export default async function ReviewPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) {
    redirect('/dashboard')
  }

  // Fetch completed (awaiting review) task runs
  const { data: pendingReview } = await supabase
    .from('task_runs')
    .select(`
      id, status, completed_at, created_at,
      checklist_templates ( title ),
      executed_by_profile:user_profiles!task_runs_executed_by_fkey ( full_name )
    `)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(50)

  // Also fetch recently reviewed ones
  const { data: recentlyReviewed } = await supabase
    .from('task_runs')
    .select(`
      id, status, completed_at, reviewed_at,
      checklist_templates ( title ),
      executed_by_profile:user_profiles!task_runs_executed_by_fkey ( full_name )
    `)
    .in('status', ['approved', 'rejected'])
    .order('reviewed_at', { ascending: false })
    .limit(20)

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Aprovações</h1>
        <p className="text-sm text-slate-500">Revise os checklists concluídos pela equipe.</p>
      </div>

      <ReviewList 
        pendingReview={pendingReview || []}
        recentlyReviewed={recentlyReviewed || []}
      />
    </div>
  )
}
