'use client'

import { reviewTaskRun } from '../tasks/actions'
import { CheckCircle, XCircle, Clock, Eye, ChevronDown, ChevronUp } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'

interface ReviewListProps {
  pendingReview: any[]
  recentlyReviewed: any[]
}

export function ReviewList({ pendingReview, recentlyReviewed }: ReviewListProps) {
  const [processing, setProcessing] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const handleReview = async (runId: string, decision: 'approved' | 'rejected') => {
    if (!confirm(decision === 'approved' ? 'Tem certeza que deseja APROVAR este checklist?' : 'Tem certeza que deseja REJEITAR e devolver este checklist?')) return
    setProcessing(runId)
    try {
      await reviewTaskRun(runId, decision)
      toast.success(decision === 'approved' ? 'Checklist aprovado!' : 'Checklist rejeitado.')
    } catch (e: any) {
      toast.error(e.message || 'Erro ao processar')
    }
    setProcessing(null)
  }

  return (
    <div className="space-y-6">
      {/* Pending Review */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-amber-50 px-6 py-4 flex items-center gap-2">
          <Clock size={18} className="text-amber-600" />
          <h2 className="text-sm font-semibold text-amber-800">Aguardando Aprovação ({pendingReview.length})</h2>
        </div>

        {pendingReview.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {pendingReview.map((run: any) => (
              <li key={run.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 truncate">
                    {run.checklist_templates?.title || 'Checklist'}
                  </h3>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Executado por <span className="font-medium text-slate-700">{run.executed_by_profile?.full_name || '—'}</span>
                    {run.completed_at && ` em ${new Date(run.completed_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link 
                    href={`/dashboard/tasks/${run.id}`} 
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Eye size={16} /> Ver
                  </Link>
                  <button
                    onClick={() => handleReview(run.id, 'approved')}
                    disabled={processing === run.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors disabled:opacity-50"
                  >
                    <CheckCircle size={16} /> Aprovar
                  </button>
                  <button
                    onClick={() => handleReview(run.id, 'rejected')}
                    disabled={processing === run.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 transition-colors disabled:opacity-50"
                  >
                    <XCircle size={16} /> Rejeitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            <CheckCircle className="mx-auto h-10 w-10 text-emerald-300 mb-3" />
            Tudo aprovado! Nenhum checklist pendente de revisão.
          </div>
        )}
      </div>

      {/* Recently Reviewed */}
      {recentlyReviewed.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full border-b border-slate-200 bg-slate-50 px-6 py-4 flex items-center justify-between hover:bg-slate-100 transition-colors"
          >
            <h2 className="text-sm font-semibold text-slate-700">Revisados Recentemente ({recentlyReviewed.length})</h2>
            {showHistory ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>

          {showHistory && (
            <ul className="divide-y divide-slate-100">
              {recentlyReviewed.map((run: any) => (
                <li key={run.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-slate-800 truncate">
                      {run.checklist_templates?.title || 'Checklist'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {run.executed_by_profile?.full_name || '—'} • {run.reviewed_at && new Date(run.reviewed_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    run.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {run.status === 'approved' ? <><CheckCircle size={12}/> Aprovado</> : <><XCircle size={12}/> Rejeitado</>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
