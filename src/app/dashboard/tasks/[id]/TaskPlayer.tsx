'use client'

import { useState, useRef } from 'react'
import { submitItemAnswer, uploadEvidence, finishTaskRun } from '../actions'
import { CheckCircle2, MessageSquare, Save, XCircle, Camera, Image, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'

interface TaskPlayerProps {
  run: any
  template: any
  items: any[]
  runItemsMap: Record<string, any>
  existingEvidences: Record<string, string[]>
}

export function TaskPlayer({ run, template, items, runItemsMap, existingEvidences }: TaskPlayerProps) {
  const [saving, setSaving] = useState(false)
  const [uploadingItem, setUploadingItem] = useState<string | null>(null)
  const [evidences, setEvidences] = useState<Record<string, string[]>>(existingEvidences || {})

  const [answers, setAnswers] = useState<Record<string, any>>(() => {
    const acc: any = {}
    items.forEach(i => {
      const mapped = runItemsMap[i.id] || {}
      acc[i.id] = {
        bool: mapped.answer_boolean,
        text: mapped.answer_text || '',
        obs: mapped.observation || ''
      }
    })
    return acc
  })

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const handleBool = async (itemId: string, runItemId: string, val: boolean) => {
    setAnswers(prev => ({ ...prev, [itemId]: { ...prev[itemId], bool: val } }))
    await submitItemAnswer(runItemId, val, answers[itemId].text, answers[itemId].obs)
  }

  const handleTextBlur = async (itemId: string, runItemId: string) => {
    await submitItemAnswer(runItemId, answers[itemId].bool, answers[itemId].text, answers[itemId].obs)
  }

  const handleObsBlur = async (itemId: string, runItemId: string) => {
    await submitItemAnswer(runItemId, answers[itemId].bool, answers[itemId].text, answers[itemId].obs)
  }

  const handlePhotoUpload = async (itemId: string, runItemId: string, file: File) => {
    setUploadingItem(itemId)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('task_run_item_id', runItemId)
    formData.append('task_run_id', run.id)

    const result = await uploadEvidence(formData)
    
    if (result.success && result.url) {
      setEvidences(prev => ({
        ...prev,
        [itemId]: [...(prev[itemId] || []), result.url!]
      }))
    } else {
      toast.error(result.error || 'Erro ao enviar foto')
    }
    setUploadingItem(null)
  }

  const handleComplete = async () => {
    for (const item of items) {
      if (item.is_mandatory) {
        if (item.type === 'boolean' && answers[item.id]?.bool === undefined) {
          return toast.warning(`O item "${item.title}" é obrigatório!`)
        }
        if (item.type === 'text' && !answers[item.id]?.text?.trim()) {
          return toast.warning(`O item "${item.title}" exige uma resposta em texto!`)
        }
        if (item.type === 'photo' && (!evidences[item.id] || evidences[item.id].length === 0)) {
          return toast.warning(`O item "${item.title}" exige pelo menos uma foto!`)
        }
      }
    }

    setSaving(true)
    try {
      await finishTaskRun(run.id)
      toast.success("Checklist finalizado com sucesso!")
    } catch {
      toast.error("Erro ao finalizar")
      setSaving(false)
    }
  }

  const isCompleted = run.status === 'completed' || run.status === 'approved' || run.status === 'rejected'
  const completedCount = items.filter(item => {
    const a = answers[item.id]
    if (item.type === 'boolean') return a?.bool !== undefined && a?.bool !== null
    if (item.type === 'text') return !!a?.text?.trim()
    if (item.type === 'photo') return (evidences[item.id]?.length || 0) > 0
    return false
  }).length
  const progress = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">{template.title}</h1>
        {template.description && <p className="mt-2 text-slate-500 text-center text-sm">{template.description}</p>}

        {/* Progress bar */}
        {!isCompleted && (
          <div className="mt-6">
            <div className="flex justify-between text-xs font-medium text-slate-500 mb-1.5">
              <span>{completedCount} de {items.length} {items.length === 1 ? 'item' : 'itens'}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {isCompleted && (
          <div className={`mt-4 text-center text-sm font-semibold px-4 py-2 rounded-lg ${
            run.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
            run.status === 'rejected' ? 'bg-red-50 text-red-700 border border-red-200' :
            'bg-blue-50 text-blue-700 border border-blue-200'
          }`}>
            {run.status === 'approved' ? '✓ Aprovado pelo Gestor' :
             run.status === 'rejected' ? '✗ Rejeitado — Refazer necessário' :
             '⏳ Aguardando Aprovação do Gestor'}
          </div>
        )}
      </div>

      {/* Items */}
      <div className="space-y-4">
        {items.map((item, idx) => {
          const currentAns = answers[item.id] || {}
          const runItemId = runItemsMap[item.id]?.id
          const itemEvidences = evidences[item.id] || []
          const isUploading = uploadingItem === item.id

          return (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm overflow-hidden relative group">
              {item.is_mandatory && (
                <div className="absolute top-0 right-0 px-3 py-1 bg-red-50 text-red-600 text-xs font-semibold rounded-bl-lg">Obrigatório</div>
              )}
              <div className="flex gap-3 sm:gap-4 items-start">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                  (item.type === 'boolean' && currentAns.bool !== undefined && currentAns.bool !== null) ||
                  (item.type === 'text' && currentAns.text?.trim()) ||
                  (item.type === 'photo' && itemEvidences.length > 0)
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'bg-slate-100 text-slate-500'
                }`}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base sm:text-lg font-medium text-slate-900 leading-tight pr-16">{item.title}</h3>
                  <span className="inline-block mt-1 text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {item.type === 'boolean' ? 'Avaliação' : item.type === 'text' ? 'Texto' : 'Foto'}
                  </span>

                  {/* Boolean type */}
                  {!isCompleted && item.type === 'boolean' && (
                    <div className="mt-4 flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={() => handleBool(item.id, runItemId, true)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 p-4 font-semibold transition-all active:scale-[0.97] ${
                          currentAns.bool === true ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <CheckCircle2 size={22} /> CONFORME
                      </button>
                      <button
                        onClick={() => handleBool(item.id, runItemId, false)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 p-4 font-semibold transition-all active:scale-[0.97] ${
                          currentAns.bool === false ? 'border-red-500 bg-red-50 text-red-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <XCircle size={22} /> NÃO CONFORME
                      </button>
                    </div>
                  )}

                  {/* Text type */}
                  {!isCompleted && item.type === 'text' && (
                    <div className="mt-4">
                      <textarea
                        placeholder="Digite sua resposta aqui..."
                        className="w-full rounded-xl border-0 py-3 px-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-500 sm:text-sm resize-none"
                        rows={3}
                        value={currentAns.text}
                        onChange={(e) => setAnswers(prev => ({ ...prev, [item.id]: { ...prev[item.id], text: e.target.value } }))}
                        onBlur={() => handleTextBlur(item.id, runItemId)}
                      />
                    </div>
                  )}

                  {/* Photo type */}
                  {!isCompleted && item.type === 'photo' && (
                    <div className="mt-4 space-y-3">
                      {/* Existing evidence thumbnails */}
                      {itemEvidences.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {itemEvidences.map((url, i) => (
                            <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 shadow-sm">
                              <img src={url} alt={`Evidência ${i + 1}`} className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                      )}
                      <input
                        ref={(el) => { fileInputRefs.current[item.id] = el }}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) handlePhotoUpload(item.id, runItemId, f)
                          e.target.value = ''
                        }}
                      />
                      <button
                        onClick={() => fileInputRefs.current[item.id]?.click()}
                        disabled={isUploading}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-sm font-semibold text-slate-600 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 transition-all disabled:opacity-50"
                      >
                        {isUploading ? (
                          <><Loader2 size={20} className="animate-spin" /> Enviando...</>
                        ) : (
                          <><Camera size={20} /> Tirar Foto / Escolher Imagem</>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Observations (for all types in edit mode) */}
                  {!isCompleted && (
                    <div className="mt-4">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1 mb-1.5">
                        <MessageSquare size={12} /> Observação
                      </label>
                      <textarea
                        placeholder="Detalhes opcionais..."
                        className="w-full rounded-lg border-0 py-2 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-500 sm:text-sm resize-none"
                        rows={2}
                        value={currentAns.obs}
                        onChange={(e) => setAnswers(prev => ({ ...prev, [item.id]: { ...prev[item.id], obs: e.target.value } }))}
                        onBlur={() => handleObsBlur(item.id, runItemId)}
                      />
                    </div>
                  )}

                  {/* Read-only view when completed */}
                  {isCompleted && (
                    <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                      <p className="font-semibold text-xs text-slate-500 uppercase tracking-wider">Resposta</p>
                      {item.type === 'boolean' && (
                        <div className="flex items-center gap-2 text-slate-900">
                          {currentAns.bool === true ? (
                            <span className="flex gap-1.5 items-center text-emerald-700 font-bold">
                              <CheckCircle2 size={16}/> CONFORME
                            </span>
                          ) : currentAns.bool === false ? (
                            <span className="flex gap-1.5 items-center text-red-700 font-bold">
                              <XCircle size={16}/> NÃO CONFORME
                            </span>
                          ) : (
                            <span className="italic text-slate-400">Sem resposta</span>
                          )}
                        </div>
                      )}
                      {item.type === 'text' && (
                        <p className="text-sm text-slate-800">{currentAns.text || <span className="italic text-slate-400">Sem resposta</span>}</p>
                      )}
                      {item.type === 'photo' && itemEvidences.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {itemEvidences.map((url, i) => (
                            <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block w-24 h-24 rounded-lg overflow-hidden border border-slate-200 shadow-sm hover:ring-2 hover:ring-blue-400 transition-all">
                              <img src={url} alt={`Evidência ${i + 1}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      )}
                      {item.type === 'photo' && itemEvidences.length === 0 && (
                        <span className="italic text-slate-400 text-sm">Nenhuma foto enviada</span>
                      )}
                      {currentAns.obs && (
                        <p className="text-sm text-slate-600 italic bg-white p-3 rounded-lg border">"{currentAns.obs}"</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Finish button */}
      {!isCompleted && (
        <div className="sticky bottom-4 z-10 flex justify-end bg-white/90 backdrop-blur-sm border border-slate-200 p-4 rounded-xl shadow-lg">
          <button
            onClick={handleComplete}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-8 py-4 text-base font-bold text-white shadow-md hover:from-blue-500 hover:to-blue-400 transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            {saving ? <><Loader2 size={20} className="animate-spin" /> Registrando...</> : <><Save size={20} /> Finalizar Checklist</>}
          </button>
        </div>
      )}
    </div>
  )
}
