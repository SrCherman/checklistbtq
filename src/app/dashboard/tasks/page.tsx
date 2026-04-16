import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import Link from 'next/link'
import { PlayCircle, Eye, CheckCircle, Clock, Plus } from 'lucide-react'
import { startTaskRun } from './actions'
import { RealtimeTaskListener } from './RealtimeTaskListener'
import { DeleteTaskButton } from '@/components/dashboard/DeleteTaskButton'


function StatusBadge({ status }: { status: string }) {
  if (status === 'completed' || status === 'approved') return <span className="inline-flex items-center rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">Concluído</span>
  if (status === 'in_progress') return <span className="inline-flex items-center rounded-md bg-yellow-50 px-2 py-1 text-xs font-medium text-yellow-800 ring-1 ring-inset ring-yellow-600/20">Em Andamento</span>
  if (status === 'rejected') return <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">Rejeitado</span>
  return <span className="inline-flex items-center rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">Aguardando</span>
}

export default async function TasksPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) return null

  // A política RLS já bloqueia as tarefas que o colaborador não pode ver.
  // Puxamos também as informações do template (título)
  const { data: runs } = await supabase
    .from('task_runs')
    .select(`
      id, status, created_at,
      checklist_templates ( title )
    `)
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <RealtimeTaskListener />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tarefas e Rotinas</h1>
          <p className="text-sm text-slate-500">Acompanhe execuções e pendências no seu setor.</p>
        </div>
        {(profile.role === 'admin' || profile.role === 'gestor') && (
          <Link
            href="/dashboard/tasks/new"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
          >
            <Plus size={18} /> Distribuir Tarefa
          </Link>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {runs && runs.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {runs.map((r: any) => (
              <li key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 hover:bg-slate-50 gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {r.checklist_templates?.title || 'Checklist sem nome'}
                  </h3>
                  <div className="mt-1 flex items-center gap-3 text-sm text-slate-500">
                    <StatusBadge status={r.status} />
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> 
                      {new Date(r.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
                
                <div className="flex-shrink-0">
                  {r.status === 'pending' ? (
                    <form action={startTaskRun.bind(null, r.id)}>
                       <button type="submit" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors">
                         <PlayCircle size={18} /> Iniciar Agora
                       </button>
                    </form>
                  ) : (
                    <Link href={`/dashboard/tasks/${r.id}`} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-white border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                       {(r.status === 'completed' || r.status === 'approved') ? <Eye size={18} /> : <PlayCircle size={18} />}
                       {(r.status === 'completed' || r.status === 'approved') ? 'Ver Execução' : 'Continuar'}
                    </Link>
                  )}
                  
                  {(profile.role === 'admin' || profile.role === 'super_admin') && (
                    <DeleteTaskButton id={r.id} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-16 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-sm font-semibold text-slate-900">Sua caixa está vazia</h3>
            <p className="mt-1 text-sm text-slate-500">Você não possui tarefas pendentes no momento.</p>
          </div>
        )}
      </div>
    </div>
  )
}
