import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { SectorForm } from './SectorForm'
import { redirect } from 'next/navigation'
import { Trash2, Building2 } from 'lucide-react'
import { deleteSector } from './actions'

export default async function SectorsPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/dashboard')
  }

  // Fetch Sectors and inner join with Units (to display unit name)
  const { data: sectors } = await supabase
    .from('sectors')
    .select('*, units(name)')
    .order('created_at', { ascending: false })

  const { data: units } = await supabase
    .from('units')
    .select('*')
    .order('name', { ascending: true })

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Gestão de Setores</h1>
        <p className="text-sm text-slate-500">Divisões organizacionais</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-3 items-start">
        {/* Formulário Criação */}
        <div className="md:col-span-1 border border-slate-200 bg-white rounded-xl shadow-sm p-6 sticky top-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Novo Setor</h2>
          {units && units.length > 0 ? (
            <SectorForm units={units} />
          ) : (
            <div className="text-sm text-orange-600 bg-orange-50 p-4 rounded-md">
              Você precisa cadastrar uma <a href="/dashboard/units" className="underline font-bold">Unidade</a> primeiro.
            </div>
          )}
        </div>
        
        {/* Listagem */}
        <div className="md:col-span-2 border border-slate-200 bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
             <h2 className="text-sm font-medium text-slate-900">Setores Cadastrados ({sectors?.length || 0})</h2>
          </div>
          <div className="p-0">
             {sectors && sectors.length > 0 ? (
               <ul className="divide-y divide-slate-100">
                 {sectors.map((s: any) => (
                   <li key={s.id} className="flex items-center justify-between p-4 hover:bg-slate-50">
                     <div>
                       <p className="font-medium text-slate-900">{s.name}</p>
                       <div className="flex items-center text-sm text-slate-500 mt-1">
                         <Building2 className="mr-1.5 h-3.5 w-3.5" />
                         {s.units?.name || 'Unidade apagada'}
                       </div>
                     </div>
                     <form action={deleteSector.bind(null, s.id)}>
                       <button
                         type="submit"
                         className="p-2 text-slate-400 hover:text-red-500 bg-white shadow-sm border border-slate-200 rounded-md transition-colors"
                         title="Excluir setor"
                       >
                         <Trash2 size={16} />
                       </button>
                     </form>
                   </li>
                 ))}
               </ul>
             ) : (
                <div className="p-8 text-center text-slate-500 text-sm">Nenhum setor cadastrado.</div>
             )}
          </div>
        </div>
      </div>
    </div>
  )
}
