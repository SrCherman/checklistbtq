'use client'

import { useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Plus, Target, Trash2 } from 'lucide-react'
import { createGoal } from './actions'
import { Sector, UserProfile } from '@/types/database.types'

type GoalItemDraft = {
  id: string
  title: string
  type: 'boolean' | 'text' | 'photo'
  is_mandatory: boolean
}

function SubmitBtn() {
  const { pending } = useFormStatus()

  return (
    <button type="submit" disabled={pending} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 disabled:opacity-50">
      {pending ? 'Criando...' : 'Criar Nova Meta'}
    </button>
  )
}

export function GoalForm({ users, sectors }: { users: Pick<UserProfile, 'id' | 'full_name' | 'role'>[], sectors: Pick<Sector, 'id' | 'name'>[] }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [targetType, setTargetType] = useState<'company' | 'sector' | 'user'>('company')
  const [items, setItems] = useState<GoalItemDraft[]>([
    {
      id: crypto.randomUUID(),
      title: '',
      type: 'boolean',
      is_mandatory: true,
    },
  ])

  function updateItem<T extends keyof GoalItemDraft>(id: string, field: T, value: GoalItemDraft[T]) {
    setItems(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item))
  }

  function addItem() {
    setItems(prev => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: '',
        type: 'boolean',
        is_mandatory: true,
      },
    ])
  }

  function removeItem(id: string) {
    setItems(prev => prev.length > 1 ? prev.filter(item => item.id !== id) : prev)
  }

  return (
    <form ref={formRef} action={createGoal} className="space-y-5">
      <div className="mb-4 flex items-center gap-2 border-b pb-2 font-semibold text-slate-800">
        <Target size={18} />
        Cadastrar Meta
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700">Título</label>
          <input type="text" name="title" required className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm" placeholder="Ex: Padronizar fechamento do turno" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Prazo (Data Alvo)</label>
          <input type="date" name="target_date" className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Descrição Detalhada</label>
        <textarea name="description" rows={2} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm" />
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <label className="mb-3 block text-sm font-medium text-slate-700">Público Alvo da Meta</label>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" value="company" checked={targetType === 'company'} onChange={() => setTargetType('company')} />
            Toda a Empresa
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" value="sector" checked={targetType === 'sector'} onChange={() => setTargetType('sector')} />
            Apenas um Setor
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" value="user" checked={targetType === 'user'} onChange={() => setTargetType('user')} />
            Colaborador Específico
          </label>
        </div>

        {targetType === 'company' ? <input type="hidden" name="company_wide" value="on" /> : null}

        {targetType === 'sector' ? (
          <select name="sector_id" className="mt-3 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm md:w-1/2">
            {sectors.map(sector => <option key={sector.id} value={sector.id}>{sector.name}</option>)}
          </select>
        ) : null}

        {targetType === 'user' ? (
          <select name="user_id" className="mt-3 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm md:w-1/2">
            {users.map(user => <option key={user.id} value={user.id}>{user.full_name} ({user.role})</option>)}
          </select>
        ) : null}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Itens Operacionais da Meta</h3>
            <p className="text-xs text-slate-500">Esses itens serão executados e medirão o avanço da meta.</p>
          </div>
          <button type="button" onClick={addItem} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
            <Plus size={16} />
            Adicionar item
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="grid gap-3 md:grid-cols-[1.5fr_180px_140px_auto] md:items-end">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Item {index + 1}</label>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(event) => updateItem(item.id, 'title', event.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm"
                    placeholder="Ex: Validar limpeza do ambiente"
                    required
                  />
                  <input type="hidden" name="item_title" value={item.title} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Tipo</label>
                  <select
                    value={item.type}
                    onChange={(event) => updateItem(item.id, 'type', event.target.value as GoalItemDraft['type'])}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm"
                  >
                    <option value="boolean">Avaliação</option>
                    <option value="text">Texto</option>
                    <option value="photo">Foto</option>
                  </select>
                  <input type="hidden" name="item_type" value={item.type} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Obrigatoriedade</label>
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, 'is_mandatory', !item.is_mandatory)}
                    className={`mt-1 w-full rounded-md px-3 py-2 text-sm font-semibold ${
                      item.is_mandatory ? 'bg-red-50 text-red-700 ring-1 ring-red-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                    }`}
                  >
                    {item.is_mandatory ? 'Obrigatório' : 'Opcional'}
                  </button>
                  <input type="hidden" name="item_is_mandatory" value={item.is_mandatory ? 'true' : 'false'} />
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  disabled={items.length === 1}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 px-3 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Remover item ${index + 1}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <SubmitBtn />
      </div>
    </form>
  )
}
