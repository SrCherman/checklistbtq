'use client'

import { createUser } from './actions'
import { useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { toast } from 'sonner'
import { Unit, Sector } from '@/types/database.types'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50"
    >
      {pending ? 'Salvando...' : 'Adicionar Usuário'}
    </button>
  )
}

export function UserForm({ units, sectors }: { units: Unit[], sectors: Sector[] }) {
  const ref = useRef<HTMLFormElement>(null)

  return (
    <form
      ref={ref}
      action={async (formData) => {
        try {
          await createUser(formData)
          ref.current?.reset()
          toast.success('Usuário criado com sucesso!')
        } catch (e: any) {
          console.error(e)
          toast.error('Erro ao criar usuário: ' + e.message)
        }
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="full_name" className="block text-sm font-medium leading-6 text-slate-900">Nome Completo</label>
        <div className="mt-2 text-slate-900">
          <input id="full_name" name="full_name" type="text" required className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600 sm:text-sm" />
        </div>
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium leading-6 text-slate-900">E-mail</label>
        <div className="mt-2 text-slate-900">
          <input id="email" name="email" type="email" required className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600 sm:text-sm" />
        </div>
      </div>
      
      <div>
        <label htmlFor="password" className="block text-sm font-medium leading-6 text-slate-900">Senha Inicial</label>
        <div className="mt-2 text-slate-900">
          <input id="password" name="password" type="text" required minLength={6} className="block w-full rounded-md border-0 py-1.5 px-3 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600 sm:text-sm" placeholder="Mín. 6 caracteres" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="role" className="block text-sm font-medium leading-6 text-slate-900">Papel / Acesso</label>
          <div className="mt-2 text-slate-900">
            <select id="role" name="role" required className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm">
              <option value="colaborador">Colaborador</option>
              <option value="gestor">Gestor</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="unit_id" className="block text-sm font-medium leading-6 text-slate-900">Unidade Recomendada</label>
          <div className="mt-2 text-slate-900">
            <select id="unit_id" name="unit_id" className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm">
              <option value="">(Nenhuma / Gestão Global)</option>
              {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        </div>
      </div>
      
      <div>
        <label htmlFor="sector_id" className="block text-sm font-medium leading-6 text-slate-900">Vincular Setor Específico</label>
        <div className="mt-2 text-slate-900">
          <select id="sector_id" name="sector_id" className="block w-full rounded-md border-0 py-1.5 px-3 bg-white text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-blue-600 sm:text-sm">
            <option value="">Todos (ou Global)</option>
            {sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div className="pt-2">
        <SubmitButton />
      </div>
    </form>
  )
}
