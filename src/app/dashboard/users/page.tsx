import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { UserForm } from './UserForm'
import { redirect } from 'next/navigation'
import { UserCircle, Shield, Ban } from 'lucide-react'
import { toggleUserStatus } from './actions'

export default async function UsersPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/dashboard')
  }

  // Fetch users within the company and join their sectors/units
  const { data: users } = await supabase
    .from('user_profiles')
    .select('*, units(name), sectors(name)')
    .order('created_at', { ascending: false })

  const { data: units } = await supabase.from('units').select('*')
  const { data: sectors } = await supabase.from('sectors').select('*')

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Equipe</h1>
        <p className="text-sm text-slate-500">Gestão de colaboradores e acessos</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-3 items-start">
        {/* Formulário Criação */}
        <div className="md:col-span-1 border border-slate-200 bg-white rounded-xl shadow-sm p-6 sticky top-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Convidar Conta</h2>
          <UserForm units={units || []} sectors={sectors || []} />
        </div>
        
        {/* Listagem */}
        <div className="md:col-span-2 border border-slate-200 bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
             <h2 className="text-sm font-medium text-slate-900">Colaboradores ({users?.length || 0})</h2>
          </div>
          <div className="p-0">
             {users && users.length > 0 ? (
               <ul className="divide-y divide-slate-100">
                 {users.map((u: any) => (
                   <li key={u.id} className="flex items-center justify-between p-4 hover:bg-slate-50">
                     <div className="flex items-center gap-4">
                       <UserCircle className="h-8 w-8 text-slate-400" />
                       <div>
                         <p className="font-medium text-slate-900 flex items-center gap-2">
                           {u.full_name}
                           {!u.active && <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Inativo</span>}
                         </p>
                         <p className="text-sm text-slate-500 flex items-center gap-2">
                           {u.role === 'admin' && <Shield size={14} className="text-blue-600" />}
                           {u.role.toUpperCase()} • {u.sectors?.name || 'Geral'}
                         </p>
                       </div>
                     </div>
                     <form action={toggleUserStatus.bind(null, u.id, u.active)}>
                       <button
                         type="submit"
                         className={`p-2 rounded-md border transition-colors ${u.active ? 'text-slate-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50' : 'text-slate-500 hover:text-green-600 hover:bg-green-50'} shadow-sm bg-white border-slate-200`}
                         title={u.active ? "Desativar colaborador" : "Reativar colaborador"}
                       >
                         {u.active ? <Ban size={16} /> : <UserCircle size={16} />}
                       </button>
                     </form>
                   </li>
                 ))}
               </ul>
             ) : (
                <div className="p-8 text-center text-slate-500 text-sm">Nenhum colaborador encontrado.</div>
             )}
          </div>
        </div>
      </div>
    </div>
  )
}
