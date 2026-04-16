import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Eye, CheckCircle, XCircle, Clock, FileText } from 'lucide-react'

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    completed: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    rejected: 'bg-red-50 text-red-700 ring-red-600/20',
    in_progress: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    pending: 'bg-slate-50 text-slate-600 ring-slate-500/10',
  }
  const labels: Record<string, string> = {
    approved: 'Aprovado',
    completed: 'Aguardando Revisão',
    rejected: 'Rejeitado',
    in_progress: 'Em Andamento',
    pending: 'Pendente',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status] || styles.pending}`}>
      {labels[status] || status}
    </span>
  )
}

export default async function HistoryPage(props: {
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const searchParams = await props.searchParams
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) redirect('/login')

  const statusFilter = searchParams?.status
  const page = parseInt(searchParams?.page || '1')
  const pageSize = 20
  const offset = (page - 1) * pageSize

  let query = supabase
    .from('task_runs')
    .select(`
      id, status, created_at, completed_at, reviewed_at,
      checklist_templates ( title ),
      executed_by_profile:user_profiles!task_runs_executed_by_fkey ( full_name )
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1)

  if (statusFilter && ['approved', 'completed', 'rejected', 'in_progress', 'pending'].includes(statusFilter)) {
    query = query.eq('status', statusFilter)
  }

  const { data: runs, count } = await query
  const totalPages = Math.ceil((count || 0) / pageSize)

  const allStatuses = [
    { value: '', label: 'Todos' },
    { value: 'pending', label: 'Pendente' },
    { value: 'in_progress', label: 'Em Andamento' },
    { value: 'completed', label: 'Ag. Revisão' },
    { value: 'approved', label: 'Aprovado' },
    { value: 'rejected', label: 'Rejeitado' },
  ]

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Histórico de Execuções</h1>
        <p className="text-sm text-slate-500">Consulte todas as execuções de checklists registradas.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {allStatuses.map(s => (
          <Link
            key={s.value}
            href={s.value ? `/dashboard/history?status=${s.value}` : '/dashboard/history'}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              (statusFilter === s.value || (!statusFilter && s.value === ''))
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {s.label}
          </Link>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {runs && runs.length > 0 ? (
          <>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3">Checklist</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Executado por</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-3">Data</th>
                    <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider px-6 py-3">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {runs.map((run: any) => (
                    <tr key={run.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-slate-900 max-w-[200px] truncate">
                        {run.checklist_templates?.title || '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-600">
                        {run.executed_by_profile?.full_name || 'Não iniciado'}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={run.status} />
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500">
                        {new Date(run.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/dashboard/tasks/${run.id}`} className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                          Detalhes
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="sm:hidden divide-y divide-slate-100">
              {runs.map((run: any) => (
                <li key={run.id} className="p-4">
                  <Link href={`/dashboard/tasks/${run.id}`} className="block">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900 truncate flex-1 mr-3">
                        {run.checklist_templates?.title || '—'}
                      </h3>
                      <StatusBadge status={run.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {run.executed_by_profile?.full_name || 'Não iniciado'} • {new Date(run.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 flex items-center justify-between">
                <p className="text-xs text-slate-500">Página {page} de {totalPages} ({count} registros)</p>
                <div className="flex gap-2">
                  {page > 1 && (
                    <Link href={`/dashboard/history?page=${page - 1}${statusFilter ? '&status=' + statusFilter : ''}`} className="rounded-md bg-white border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      Anterior
                    </Link>
                  )}
                  {page < totalPages && (
                    <Link href={`/dashboard/history?page=${page + 1}${statusFilter ? '&status=' + statusFilter : ''}`} className="rounded-md bg-white border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      Próxima
                    </Link>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-16 text-center">
            <FileText className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-sm font-semibold text-slate-900">Nenhuma execução encontrada</h3>
            <p className="mt-1 text-sm text-slate-500">
              {statusFilter ? 'Tente remover o filtro.' : 'As execuções aparecerão aqui.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
