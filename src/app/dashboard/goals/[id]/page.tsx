import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { GoalExecutionPanel } from '../GoalExecutionPanel'
import { GoalItem } from '@/types/database.types'

type GoalDetails = {
  id: string
  title: string
  description: string | null
  status: string
}

type GoalItemWithCompletions = GoalItem & {
  goal_item_completions?: GoalItemCompletionView[]
}

type GoalItemCompletionView = {
  id: string
  goal_item_id: string
  completed_by: string
  answer_boolean: boolean | null
  answer_text: string | null
  evidence_url: string | null
  observation: string | null
  completed_at: string
  completed_by_profile?: {
    full_name: string
  } | null
}

export default async function GoalDetailsPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) redirect('/login')

  const { data: goal, error: goalError } = await supabase
    .from('goals')
    .select(`
      *,
      goal_participants(*)
    `)
    .eq('id', params.id)
    .single()

  if (goalError || !goal) {
    redirect('/dashboard/goals')
  }

  const { data: items } = await supabase
    .from('goal_items')
    .select(`
      *,
      goal_item_completions(
        *,
        completed_by_profile:user_profiles!goal_item_completions_completed_by_fkey(full_name)
      )
    `)
    .eq('goal_id', goal.id)
    .order('order_index', { ascending: true })

  const completionMap = ((items || []) as GoalItemWithCompletions[]).reduce((acc: Record<string, GoalItemCompletionView>, item) => {
    const completions = Array.isArray(item.goal_item_completions) ? item.goal_item_completions : []
    const latestCompletion = completions
      .slice()
      .sort((left, right) => new Date(right.completed_at).getTime() - new Date(left.completed_at).getTime())[0]

    if (latestCompletion) {
      acc[item.id] = latestCompletion
    }

    return acc
  }, {})

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-12">
      <Link href="/dashboard/goals" className="inline-flex items-center gap-2 py-2 text-sm text-slate-500 transition-colors hover:text-slate-800">
        <ArrowLeft size={16} />
        Voltar para metas
      </Link>

      <GoalExecutionPanel
        goal={goal as GoalDetails}
        items={(items || []) as GoalItem[]}
        completionMap={completionMap}
        canExecute
      />
    </div>
  )
}
