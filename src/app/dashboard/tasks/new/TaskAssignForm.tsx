'use client'

import { assignTask } from '../actions'
import { useState, useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { UserProfile, Sector } from '@/types/database.types'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50 transition-colors"
    >
      {pending ? 'Gerando...' : 'Atribuir e Iniciar'}
    </button>
  )
}

export function TaskAssignForm({ templates, users, sectors }: { templates: any[], users: UserProfile[], sectors: Sector[] }) {
  const ref = useRef<HTMLFormElement>(null)
  const [assignType, setAssignType] = useState<'user'|'sector'>('user')

  return (
    <form ref={ref} action={assignTask} className="space-y-6">
      
      <div>
        <label htmlFor="template_id" className="block text-sm font-medium leading-6 text-slate-900">Modelo do Checklist</label>
        <div className="mt-2">
          <select id="template_id" name="template_id" required defaultValue="" className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm">
            <option value="" disabled>Selecione o Modelo</option>
            {templates.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-6 pt-2 pb-2">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
          <input type="radio" name="assigned_to_type" value="user" checked={assignType === 'user'} onChange={() => setAssignType('user')} className="text-blue-600 focus:ring-blue-600 h-4 w-4" />
          Para um Usuário
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
          <input type="radio" name="assigned_to_type" value="sector" checked={assignType === 'sector'} onChange={() => setAssignType('sector')} className="text-blue-600 focus:ring-blue-600 h-4 w-4" />
          Para um Setor
        </label>
      </div>

      <div>
        <label htmlFor="assigned_id" className="block text-sm font-medium leading-6 text-slate-900">Responsável</label>
        <div className="mt-2">
          <select id="assigned_id" name="assigned_id" required defaultValue="" className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm">
             <option value="" disabled>Selecione um alvo...</option>
             {assignType === 'user' 
                ? users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)
                : sectors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)
             }
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="deadline" className="block text-sm font-medium leading-6 text-slate-900">Prazo Limite (Opcional)</label>
        <div className="mt-2 text-slate-900">
          <input id="deadline" name="deadline" type="datetime-local" className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm" />
        </div>
      </div>

      <div>
        <label htmlFor="recurrence_pattern" className="block text-sm font-medium leading-6 text-slate-900">Recorrência (Opcional)</label>
        <div className="mt-2">
          <select id="recurrence_pattern" name="recurrence_pattern" defaultValue="none" className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm">
             <option value="none">Nenhuma (Apenas uma vez)</option>
             <option value="daily">Diária</option>
             <option value="weekly">Semanal</option>
             <option value="monthly">Mensal</option>
          </select>
        </div>
      </div>

      <div className="pt-2">
        <SubmitButton />
      </div>

    </form>
  )
}
