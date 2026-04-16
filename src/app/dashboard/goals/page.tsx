import Link from 'next/link'
import { ArrowRight, Target } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { GoalForm } from './GoalForm'
import { GoalItem, Goal } from '@/types/database.types'

type GoalListItem = Goal & {
  goal_participants?: Array<{
    company_wide: boolean
    user_id: string | null
    sector_id: string | null
  }>
  goal_items?: Array<GoalItem & {
    goal_item_completions?: Array<{
      id: string
      completed_at: string
    }>
  }>
}

export default async function GoalsPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) return null
  const isManager = profile.role === 'admin' || profile.role === 'gestor'

  const { data: goals } = await supabase
    .from('goals')
    .select(`
      *,
      goal_participants (*),
      goal_items (
        id,
        title,
        type,
        is_mandatory,
        goal_item_completions (
          id,
          completed_at
        )
      )
    `)
    .order('created_at', { ascending: false })

  const { data: users } = await supabase.from('user_profiles').select('id, full_name, role')
  const { data: sectors } = await supabase.from('sectors').select('id, name')

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
            <Target className="h-6 w-6 text-blue-600" />
            Metas
          </h1>
          <p className="mt-1 text-sm text-slate-500">Acompanhe metas operacionais com entregas executáveis por setor ou colaborador.</p>
        </div>
      </div>

      {isManager ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <GoalForm users={users || []} sectors={sectors || []} />
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {(goals as GoalListItem[] | null)?.map(goal => {
          const items = Array.isArray(goal.goal_items) ? goal.goal_items : []
          const completedItems = items.filter(item => Array.isArray(item.goal_item_completions) && item.goal_item_completions.length > 0)
          const progress = items.length > 0 ? Math.round((completedItems.length / items.length) * 100) : 0

          const audienceLabel = goal.goal_participants?.some(participant => participant.company_wide)
            ? 'Toda a empresa'
            : goal.goal_participants?.some(participant => participant.user_id)
              ? 'Colaborador específico'
              : 'Setor específico'

          return (
            <div key={goal.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex-1 p-6">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <h3 className="text-lg font-bold text-slate-900">{goal.title}</h3>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    goal.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                    goal.status === 'active' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {goal.status === 'completed' ? 'Concluída' : 'Em andamento'}
                  </span>
                </div>

                {goal.description ? <p className="mb-6 text-sm text-slate-600">{goal.description}</p> : null}

                <div className="mb-6 space-y-2">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-500">Progresso Atual</span>
                    <span className="text-slate-900">{progress}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-2.5 rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-slate-500">Escopo</span>
                    <span className="font-semibold text-slate-800">{audienceLabel}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-slate-500">Itens operacionais</span>
                    <span className="font-semibold text-slate-800">{items.length}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-slate-500">Itens concluídos</span>
                    <span className="font-semibold text-slate-800">{completedItems.length}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 bg-slate-50 p-4">
                <Link
                  href={`/dashboard/goals/${goal.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-100"
                >
                  Abrir Meta
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          )
        })}

        {(!goals || goals.length === 0) ? (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-slate-500">
            Nenhuma meta encontrada no momento.
          </div>
        ) : null}
      </div>
    </div>
  )
}
