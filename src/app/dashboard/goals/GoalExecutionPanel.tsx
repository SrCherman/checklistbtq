'use client'

import { useRef, useState } from 'react'
import { Camera, CheckCircle2, Loader2, MessageSquare, Target, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { saveGoalItemCompletion, uploadGoalEvidence } from './actions'
import { GoalItem, GoalItemCompletion } from '@/types/database.types'

type GoalSummary = {
  id: string
  title: string
  description: string | null
  status: string
}

type GoalCompletionView = GoalItemCompletion & {
  completed_by_profile?: {
    full_name: string
  } | null
}

interface GoalExecutionPanelProps {
  goal: GoalSummary
  items: GoalItem[]
  completionMap: Record<string, GoalCompletionView>
  canExecute: boolean
}

export function GoalExecutionPanel({ goal, items, completionMap, canExecute }: GoalExecutionPanelProps) {
  const [submittingItem, setSubmittingItem] = useState<string | null>(null)
  const [uploadingItem, setUploadingItem] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, { answerText: string; observation: string; evidenceUrl: string }>>(() => {
    const next: Record<string, { answerText: string; observation: string; evidenceUrl: string }> = {}

    items.forEach(item => {
      const completion = completionMap[item.id]
      next[item.id] = {
        answerText: completion?.answer_text || '',
        observation: completion?.observation || '',
        evidenceUrl: completion?.evidence_url || '',
      }
    })

    return next
  })
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const completedCount = items.filter(item => Boolean(completionMap[item.id])).length
  const progress = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0

  async function handleSubmit(item: GoalItem, answerBoolean?: boolean) {
    const draft = drafts[item.id] || { answerText: '', observation: '', evidenceUrl: '' }
    const formData = new FormData()
    formData.set('goal_id', goal.id)
    formData.set('goal_item_id', item.id)
    formData.set('item_type', item.type)

    if (item.type === 'boolean') {
      formData.set('answer_boolean', String(answerBoolean))
    }

    if (item.type === 'text') {
      formData.set('answer_text', draft.answerText)
    }

    if (item.type === 'photo') {
      formData.set('evidence_url', draft.evidenceUrl)
    }

    if (draft.observation) {
      formData.set('observation', draft.observation)
    }

    setSubmittingItem(item.id)
    const result = await saveGoalItemCompletion(formData)
    setSubmittingItem(null)

    if (result?.error) {
      toast.error(result.error)
      return
    }

    toast.success('Item da meta registrado')
  }

  async function handleUpload(itemId: string, file: File) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('goal_id', goal.id)
    formData.append('goal_item_id', itemId)

    setUploadingItem(itemId)
    const result = await uploadGoalEvidence(formData)
    setUploadingItem(null)

    if (!result.success || !result.url) {
      toast.error(result.error || 'Erro ao enviar evidência')
      return
    }

    setDrafts(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        evidenceUrl: result.url,
      },
    }))

    toast.success('Evidência enviada')
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{goal.title}</h1>
            {goal.description ? <p className="mt-2 text-sm text-slate-600">{goal.description}</p> : null}
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
            goal.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
          }`}>
            {goal.status === 'completed' ? 'Concluída' : 'Em andamento'}
          </span>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{completedCount} de {items.length} itens concluídos</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {items.map((item, index) => {
          const completion = completionMap[item.id]
          const draft = drafts[item.id] || { answerText: '', observation: '', evidenceUrl: '' }
          const isDone = Boolean(completion)
          const isSubmitting = submittingItem === item.id
          const isUploading = uploadingItem === item.id

          return (
            <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex gap-4">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}>
                  {index + 1}
                </div>

                <div className="flex-1 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                      <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                        {item.type === 'boolean' ? 'Avaliação' : item.type === 'text' ? 'Texto' : 'Foto'}
                        {item.is_mandatory ? ' • Obrigatório' : ' • Opcional'}
                      </p>
                    </div>
                    {isDone ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        Concluído
                      </span>
                    ) : null}
                  </div>

                  {isDone ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                      {completion.answer_boolean !== null && completion.answer_boolean !== undefined ? (
                        <div className={`inline-flex items-center gap-2 font-semibold ${completion.answer_boolean ? 'text-emerald-700' : 'text-red-700'}`}>
                          {completion.answer_boolean ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                          {completion.answer_boolean ? 'Conforme' : 'Não conforme'}
                        </div>
                      ) : null}
                      {completion.answer_text ? <p>{completion.answer_text}</p> : null}
                      {completion.evidence_url ? (
                        <a href={completion.evidence_url} target="_blank" rel="noopener noreferrer" className="inline-flex text-blue-600 hover:text-blue-500">
                          Abrir evidência
                        </a>
                      ) : null}
                      {completion.observation ? <p className="mt-2 italic text-slate-500">&quot;{completion.observation}&quot;</p> : null}
                      {completion.completed_by_profile?.full_name ? (
                        <p className="mt-2 text-xs text-slate-400">
                          Registrado por {completion.completed_by_profile.full_name}
                        </p>
                      ) : null}
                    </div>
                  ) : canExecute && goal.status !== 'completed' ? (
                    <div className="space-y-4">
                      {item.type === 'boolean' ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleSubmit(item, true)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                            Conforme
                          </button>
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleSubmit(item, false)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <XCircle size={18} />}
                            Não conforme
                          </button>
                        </div>
                      ) : null}

                      {item.type === 'text' ? (
                        <div className="space-y-3">
                          <textarea
                            rows={3}
                            value={draft.answerText}
                            onChange={(event) => setDrafts(prev => ({
                              ...prev,
                              [item.id]: {
                                ...prev[item.id],
                                answerText: event.target.value,
                              },
                            }))}
                            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none"
                            placeholder="Descreva a entrega deste item"
                          />
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleSubmit(item)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                          >
                            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Target size={18} />}
                            Registrar item
                          </button>
                        </div>
                      ) : null}

                      {item.type === 'photo' ? (
                        <div className="space-y-3">
                          <input
                            ref={(element) => { fileInputRefs.current[item.id] = element }}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(event) => {
                              const file = event.target.files?.[0]
                              if (file) handleUpload(item.id, file)
                              event.target.value = ''
                            }}
                          />
                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              disabled={isUploading}
                              onClick={() => fileInputRefs.current[item.id]?.click()}
                              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                            >
                              {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
                              {draft.evidenceUrl ? 'Trocar evidência' : 'Enviar evidência'}
                            </button>
                            {draft.evidenceUrl ? (
                              <a href={draft.evidenceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-500">
                                Visualizar arquivo
                              </a>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            disabled={isSubmitting || !draft.evidenceUrl}
                            onClick={() => handleSubmit(item)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                          >
                            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Target size={18} />}
                            Concluir item
                          </button>
                        </div>
                      ) : null}

                      <div>
                        <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          <MessageSquare size={12} />
                          Observação
                        </label>
                        <textarea
                          rows={2}
                          value={draft.observation}
                          onChange={(event) => setDrafts(prev => ({
                            ...prev,
                            [item.id]: {
                              ...prev[item.id],
                              observation: event.target.value,
                            },
                          }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none"
                          placeholder="Detalhes opcionais sobre a execução"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                      Este item ainda não foi concluído.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
