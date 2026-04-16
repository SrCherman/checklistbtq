'use client'

import { createUnit } from './actions'
import { useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { toast } from 'sonner'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50"
    >
      {pending ? 'Salvando...' : 'Adicionar Unidade'}
    </button>
  )
}

export function UnitForm() {
  const ref = useRef<HTMLFormElement>(null)

  return (
    <form
      ref={ref}
      action={async (formData) => {
        try {
          await createUnit(formData)
          ref.current?.reset()
        } catch (e) {
          console.error(e)
          toast.error('Erro ao criar unidade')
        }
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="name" className="block text-sm font-medium leading-6 text-slate-900">
          Nome da Unidade
        </label>
        <div className="mt-2">
          <input
            id="name"
            name="name"
            type="text"
            required
            className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
            placeholder="Ex: Matriz"
          />
        </div>
      </div>

      <div>
        <label htmlFor="location" className="block text-sm font-medium leading-6 text-slate-900">
          Localização <span className="text-slate-400 font-normal">(opcional)</span>
        </label>
        <div className="mt-2">
          <input
            id="location"
            name="location"
            type="text"
            className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
            placeholder="Ex: Rua A, 123"
          />
        </div>
      </div>
      
      <div className="pt-2">
        <SubmitButton />
      </div>
    </form>
  )
}
