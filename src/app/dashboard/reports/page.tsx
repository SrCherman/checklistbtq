import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'
import { BarChart3, Users, TrendingUp, Award } from 'lucide-react'
import { Leaderboard } from './Leaderboard'

export default async function ReportsPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) {
    redirect('/dashboard')
  }

  // Total counts
  const { count: totalRuns } = await supabase.from('task_runs').select('*', { count: 'exact', head: true })
  const { count: approvedRuns } = await supabase.from('task_runs').select('*', { count: 'exact', head: true }).eq('status', 'approved')
  const { count: completedRuns } = await supabase.from('task_runs').select('*', { count: 'exact', head: true }).eq('status', 'completed')
  const { count: rejectedRuns } = await supabase.from('task_runs').select('*', { count: 'exact', head: true }).eq('status', 'rejected')
  const { count: pendingRuns } = await supabase.from('task_runs').select('*', { count: 'exact', head: true }).in('status', ['pending', 'in_progress'])

  const conformityRate = totalRuns && totalRuns > 0
    ? Math.round(((approvedRuns || 0) / totalRuns) * 100)
    : 0

  // Top users by completed runs
  const { data: userStats } = await supabase
    .from('task_runs')
    .select('executed_by, user_profiles!task_runs_executed_by_fkey(full_name)')
    .in('status', ['completed', 'approved'])
    .not('executed_by', 'is', null)

  const userCounts: Record<string, { name: string; count: number }> = {}
  userStats?.forEach((row: any) => {
    const uid = row.executed_by
    if (!uid) return
    if (!userCounts[uid]) {
      userCounts[uid] = { name: row.user_profiles?.full_name || 'Sem Nome', count: 0 }
    }
    userCounts[uid].count++
  })

  const topUsers = Object.values(userCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Sector performance
  const { data: sectorRuns } = await supabase
    .from('task_runs')
    .select(`
      status,
      task_assignments!inner(assigned_sector_id, sectors!inner(name))
    `)
    .not('task_assignments.assigned_sector_id', 'is', null)

  const sectorCounts: Record<string, { name: string; total: number; done: number }> = {}
  sectorRuns?.forEach((row: any) => {
    const sectorName = row.task_assignments?.sectors?.name
    if (!sectorName) return
    if (!sectorCounts[sectorName]) {
      sectorCounts[sectorName] = { name: sectorName, total: 0, done: 0 }
    }
    sectorCounts[sectorName].total++
    if (row.status === 'completed' || row.status === 'approved') {
      sectorCounts[sectorName].done++
    }
  })

  const sectorStats = Object.values(sectorCounts).sort((a, b) => b.total - a.total)

  // --- GAMIFICATION / SCORES ---
  const { data: rawScores } = await supabase
    .from('performance_scores')
    .select('*, user_profiles(full_name)')
    // .eq('eval_date', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0])
    // The cron runs this monthly/daily. We can just pick the highest final_score.
    .order('eval_date', { ascending: false })
    .order('final_score', { ascending: false })
    .limit(30)

  // Only take latest eval date dynamically
  const latestDate = rawScores?.[0]?.eval_date
  const scores = rawScores?.filter(s => s.eval_date === latestDate) || []

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Relatórios de Desempenho</h1>
        <p className="text-sm text-slate-500">Visão geral da operação.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{totalRuns || 0}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <p className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Aprovados</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{approvedRuns || 0}</p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
          <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Aguardando</p>
          <p className="mt-2 text-3xl font-bold text-blue-700">{completedRuns || 0}</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 shadow-sm">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Rejeitados</p>
          <p className="mt-2 text-3xl font-bold text-red-700">{rejectedRuns || 0}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
          <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Conformidade</p>
          <p className="mt-2 text-3xl font-bold text-amber-700">{conformityRate}%</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Collaborators */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex items-center gap-2">
            <Award size={18} className="text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Ranking de Colaboradores</h2>
          </div>
          {topUsers.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {topUsers.map((user, idx) => (
                <div key={idx} className="flex items-center justify-between px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      idx === 0 ? 'bg-amber-100 text-amber-700' : 
                      idx === 1 ? 'bg-slate-200 text-slate-700' : 
                      idx === 2 ? 'bg-orange-100 text-orange-700' : 
                      'bg-slate-100 text-slate-500'
                    }`}>
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium text-slate-800">{user.name}</span>
                  </div>
                  <span className="text-sm font-semibold text-slate-600">{user.count} {user.count === 1 ? 'execução' : 'execuções'}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">Nenhum dado disponível ainda.</div>
          )}
        </div>

        {/* Sector Performance */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">Desempenho por Setor</h2>
          </div>
          {sectorStats.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {sectorStats.map((sector, idx) => {
                const pct = sector.total > 0 ? Math.round((sector.done / sector.total) * 100) : 0
                return (
                  <div key={idx} className="px-6 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-800">{sector.name}</span>
                      <span className="text-xs font-semibold text-slate-500">{sector.done}/{sector.total} ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">Nenhum dado de setor disponível.</div>
          )}
        </div>
      </div>
      
      {/* Gamification / Leaderboard */}
      <div className="mt-8">
         <Leaderboard scores={scores} />
      </div>
    </div>
  )
}
