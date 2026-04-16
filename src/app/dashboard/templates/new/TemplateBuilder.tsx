'use client'

import { useState } from 'react'
import { createTemplate } from '../actions'
import { Plus, Trash2, Save, GripVertical } from 'lucide-react'
import { ItemType } from '@/types/database.types'
import { toast } from 'sonner'

interface TemplateItem {
  id: number
  title: string
  type: ItemType
  is_mandatory: boolean
}

export function TemplateBuilder() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [items, setItems] = useState<TemplateItem[]>([
    { id: 1, title: '', type: 'boolean', is_mandatory: true }
  ])
  const [saving, setSaving] = useState(false)

  const addItem = () => {
    setItems([...items, { id: Date.now(), title: '', type: 'boolean', is_mandatory: true }])
  }

  const updateItem = (id: number, field: keyof TemplateItem, value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item))
  }

  const removeItem = (id: number) => {
    setItems(items.filter(item => item.id !== id))
  }

  const handleSave = async () => {
    if (!title) return toast.warning('Dê um título para o Checklist')
    if (items.length === 0) return toast.warning('Adicione pelo menos um item.')
    
    // Validate empty titles
    if (items.some(i => !i.title.trim())) return toast.warning('Todos os itens precisam de uma pergunta/título.')

    setSaving(true)
    try {
      await createTemplate(title, description, items)
      toast.success('Checklist criado com sucesso!')
    } catch (error: any) {
      toast.error(error.message)
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="border border-slate-200 bg-white rounded-xl shadow-sm p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium leading-6 text-slate-900">Título do Checklist</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-2 block w-full rounded-md border-0 py-2 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm"
            placeholder="Ex: Inspeção Diária do Veículo"
          />
        </div>
        <div>
          <label className="block text-sm font-medium leading-6 text-slate-900">Descrição Fixa</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-2 block w-full rounded-md border-0 py-2 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm"
            placeholder="Ex: Instruções para realizar este checklist..."
          />
        </div>
      </div>

      <div className="border border-slate-200 bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex justify-between items-center">
          <h2 className="text-sm font-medium text-slate-900">Perguntas/Itens do Checklist</h2>
          <button onClick={addItem} className="text-sm font-medium text-blue-600 hover:text-blue-500 flex items-center gap-1">
            <Plus size={16} /> Adicionar Item
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          {items.map((item, idx) => (
            <div key={item.id} className="flex flex-col md:flex-row items-center gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div className="hidden md:flex flex-col items-center justify-center text-slate-400">
                <GripVertical size={20} />
                <span className="text-xs">{idx + 1}</span>
              </div>
              
              <div className="flex-1 w-full space-y-3">
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                  className="block w-full rounded-md border-0 py-2 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm"
                  placeholder="Nome do item a ser verificado"
                />
                
                <div className="flex items-center gap-4">
                  <select
                    value={item.type}
                    onChange={(e) => updateItem(item.id, 'type', e.target.value as ItemType)}
                    className="block rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm"
                  >
                    <option value="boolean">Sim / Não (Check)</option>
                    <option value="text">Texto / Número</option>
                    <option value="photo">Foto Obrigatória</option>
                  </select>
                  
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={item.is_mandatory}
                      onChange={(e) => updateItem(item.id, 'is_mandatory', e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-600 h-4 w-4"
                    />
                    Obrigatório
                  </label>
                </div>
              </div>

              <div className="self-end md:self-center">
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <div className="text-center text-slate-500 text-sm py-4">Nenhum item adicionado. Use o botão acima.</div>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 transition-colors"
        >
          {saving ? 'Criando...' : <><Save size={18} /> Salvar Checklist</>}
        </button>
      </div>
    </div>
  )
}
