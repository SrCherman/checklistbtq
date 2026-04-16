import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { UnitForm } from './UnitForm'
import { redirect } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { deleteUnit } from './actions'

export default async function UnitsPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/dashboard')
  }

  const { data: units } = await supabase
    .from('units')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Unidades da Empresa</h1>
        <p className="text-sm text-slate-500">Gestão das localidades físicas</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-3 items-start">
        {/* Formulário Criação */}
        <div className="md:col-span-1 border border-slate-200 bg-white rounded-xl shadow-sm p-6 sticky top-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Nova Unidade</h2>
          <UnitForm />
        </div>
        
        {/* Listagem */}
        <div className="md:col-span-2 border border-slate-200 bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
             <h2 className="text-sm font-medium text-slate-900">Unidades Cadastradas ({units?.length || 0})</h2>
          </div>
          <div className="p-0">
             {units && units.length > 0 ? (
               <ul className="divide-y divide-slate-100">
                 {units.map((u) => (
                   <li key={u.id} className="flex items-center justify-between p-4 hover:bg-slate-50">
                     <div>
                       <p className="font-medium text-slate-900">{u.name}</p>
                       <p className="text-sm text-slate-500">{u.location || 'Sem localização'}</p>
                     </div>
                     <form action={deleteUnit.bind(null, u.id)}>
                       <button
                         type="submit"
                         className="p-2 text-slate-400 hover:text-red-500 bg-white shadow-sm border border-slate-200 rounded-md transition-colors"
                         title="Excluir unidade"
                       >
                         <Trash2 size={16} />
                       </button>
                     </form>
                   </li>
                 ))}
               </ul>
             ) : (
                <div className="p-8 text-center text-slate-500 text-sm">Nenhuma unidade cadastrada.</div>
             )}
          </div>
        </div>
      </div>
    </div>
  )
}
