import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { Activity, CheckCircle, Clock, AlertTriangle, ShieldCheck, ArrowRight, Target, Trophy } from 'lucide-react'
import { RealtimeTaskListener } from './tasks/RealtimeTaskListener'
import Link from 'next/link'
import { OverdueToast } from './OverdueToast'
import { CurrentDate } from '@/components/dashboard/CurrentDate'

export default async function DashboardPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()
  
  const isManager = profile?.role === 'admin' || profile?.role === 'gestor' || profile?.role === 'super_admin'

  // Stats
  const { count: completedCount } = await supabase.from('task_runs')
     .select('*', { count: 'exact', head: true })
     .in('status', ['completed', 'approved'])
     
  const { count: pendingCount } = await supabase.from('task_runs')
     .select('*', { count: 'exact', head: true })
     .in('status', ['pending', 'in_progress'])

  const { count: awaitingReviewCount } = await supabase.from('task_runs')
     .select('*', { count: 'exact', head: true })
     .eq('status', 'completed')

  // Overdue check: assignment has deadline < now AND run is still pending/in_progress
  const { count: overdueCount } = await supabase.from('task_runs')
     .select('*, task_assignments!inner(deadline)', { count: 'exact', head: true })
     .in('status', ['pending', 'in_progress'])
     .lt('task_assignments.deadline', new Date().toISOString())
     .not('task_assignments.deadline', 'is', null)

  // Recent activity feed
  const { data: recentRuns } = await supabase
    .from('task_runs')
    .select(`
      id, status, updated_at, completed_at,
      checklist_templates ( title ),
      executed_by_profile:user_profiles!task_runs_executed_by_fkey ( full_name )
    `)
    .in('status', ['completed', 'approved', 'in_progress'])
    .order('updated_at', { ascending: false })
    .limit(8)

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'agora'
    if (mins < 60) return `${mins}min atrás`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h atrás`
    const days = Math.floor(hrs / 24)
    return `${days}d atrás`
  }

  return (
    <div className="space-y-6">
      <RealtimeTaskListener />
      <OverdueToast count={overdueCount} />
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {profile ? `Olá, ${profile.full_name.split(' ')[0]}` : 'Resumo Operacional'}
          </h1>
          <CurrentDate />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Concluídas</p>
            <div className="p-2 bg-emerald-50 rounded-lg">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{completedCount || 0}</p>
        </div>
        
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Pendentes</p>
            <div className="p-2 bg-blue-50 rounded-lg">
              <Activity className="h-4 w-4 text-blue-500" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{pendingCount || 0}</p>
        </div>

        <div className={`rounded-xl border p-5 shadow-sm hover:shadow-md transition-shadow ${
          (overdueCount || 0) > 0 ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-white'
        }`}>
          <div className="flex items-center justify-between">
            <p className={`text-xs font-medium uppercase tracking-wider ${(overdueCount || 0) > 0 ? 'text-red-600' : 'text-slate-500'}`}>Em Atraso</p>
            <div className={`p-2 rounded-lg ${(overdueCount || 0) > 0 ? 'bg-red-100' : 'bg-slate-50'}`}>
              <AlertTriangle className={`h-4 w-4 ${(overdueCount || 0) > 0 ? 'text-red-600 animate-pulse' : 'text-slate-400'}`} />
            </div>
          </div>
          <p className={`mt-3 text-3xl font-bold ${(overdueCount || 0) > 0 ? 'text-red-700' : 'text-slate-900'}`}>{overdueCount || 0}</p>
        </div>

        {isManager && (
          <Link href="/dashboard/review" className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm hover:shadow-md transition-all hover:border-amber-300">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Aguardando Revisão</p>
              <div className="p-2 bg-amber-100 rounded-lg">
                <ShieldCheck className="h-4 w-4 text-amber-600" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-amber-700">{awaitingReviewCount || 0}</p>
          </Link>
        )}

        {!isManager && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Ag. Revisão</p>
              <div className="p-2 bg-slate-50 rounded-lg">
                <ShieldCheck className="h-4 w-4 text-slate-400" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">{awaitingReviewCount || 0}</p>
          </div>
        )}
      </div>
      
      {/* Activity Feed */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Atividade Recente</h2>
          <Link href="/dashboard/history" className="text-xs font-medium text-blue-600 hover:text-blue-500 flex items-center gap-1 transition-colors">
            Ver tudo <ArrowRight size={12} />
          </Link>
        </div>
        {recentRuns && recentRuns.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {recentRuns.map((run: any) => (
              <li key={run.id} className="px-6 py-3.5 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  run.status === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                  run.status === 'completed' ? 'bg-blue-100 text-blue-600' :
                  'bg-amber-100 text-amber-600'
                }`}>
                  {run.status === 'approved' ? <CheckCircle size={14} /> :
                   run.status === 'completed' ? <ShieldCheck size={14} /> :
                   <Activity size={14} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800 truncate">
                    <span className="font-medium">{run.executed_by_profile?.full_name || 'Alguém'}</span>
                    {' '}
                    {run.status === 'approved' ? 'teve aprovado' : run.status === 'completed' ? 'concluiu' : 'está executando'}
                    {' '}
                    <span className="font-medium">{run.checklist_templates?.title || 'checklist'}</span>
                  </p>
                </div>
                <span className="text-xs text-slate-400 shrink-0">{timeAgo(run.updated_at || run.completed_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            Explore as abas ao lado para iniciar a configuração da sua empresa.
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/dashboard/tasks" className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition-all">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-100 transition-colors">
            <CheckCircle size={22} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Minhas Tarefas</h3>
            <p className="text-xs text-slate-500 mt-0.5">Execute ou acompanhe</p>
          </div>
          <ArrowRight size={16} className="ml-auto text-slate-300 group-hover:text-blue-500 transition-colors" />
        </Link>
        
        <Link href="/dashboard/goals" className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all">
          <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100 transition-colors">
            <Target size={22} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Metas Vigentes</h3>
            <p className="text-xs text-slate-500 mt-0.5">Objetivos no longo prazo</p>
          </div>
          <ArrowRight size={16} className="ml-auto text-slate-300 group-hover:text-indigo-500 transition-colors" />
        </Link>

        {isManager && (
          <Link href="/dashboard/templates/new" className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-emerald-300 hover:shadow-md transition-all">
            <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
              <Activity size={22} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Novo Checklist</h3>
              <p className="text-xs text-slate-500 mt-0.5">Crie um modelo</p>
            </div>
            <ArrowRight size={16} className="ml-auto text-slate-300 group-hover:text-emerald-500 transition-colors" />
          </Link>
        )}

        {isManager && (
          <Link href="/dashboard/reports" className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-purple-300 hover:shadow-md transition-all">
            <div className="p-3 rounded-lg bg-purple-50 text-purple-600 group-hover:bg-purple-100 transition-colors">
              <Clock size={22} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Relatórios</h3>
              <p className="text-xs text-slate-500 mt-0.5">Veja desempenho</p>
            </div>
            <ArrowRight size={16} className="ml-auto text-slate-300 group-hover:text-purple-500 transition-colors" />
          </Link>
        )}
      </div>
    </div>
  )
}
