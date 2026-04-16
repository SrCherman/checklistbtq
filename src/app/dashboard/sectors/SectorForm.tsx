'use client'

import { createSector } from './actions'
import { useRef, useTransition } from 'react'
import { useFormStatus } from 'react-dom'
import { Unit } from '@/types/database.types'
import { toast } from 'sonner'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50"
    >
      {pending ? 'Salvando...' : 'Adicionar Setor'}
    </button>
  )
}

export function SectorForm({ units }: { units: Unit[] }) {
  const ref = useRef<HTMLFormElement>(null)

  return (
    <form
      ref={ref}
      action={async (formData) => {
        try {
          await createSector(formData)
          ref.current?.reset()
          toast.success('Setor criado com sucesso!')
        } catch (e) {
          console.error(e)
          toast.error('Erro ao criar setor.')
        }
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="unit_id" className="block text-sm font-medium leading-6 text-slate-900">
          Unidade Pertencente
        </label>
        <div className="mt-2">
          <select
            id="unit_id"
            name="unit_id"
            required
            defaultValue=""
            className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
          >
            <option value="" disabled>Selecione uma Unidade</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="name" className="block text-sm font-medium leading-6 text-slate-900">
          Nome do Setor
        </label>
        <div className="mt-2">
          <input
            id="name"
            name="name"
            type="text"
            required
            className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
            placeholder="Ex: Cozinha, Recepção..."
          />
        </div>
      </div>
      
      <div className="pt-2">
        <SubmitButton />
      </div>
    </form>
  )
}
