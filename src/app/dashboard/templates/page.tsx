import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import Link from 'next/link'
import { Plus, ClipboardList, Trash2, Edit2 } from 'lucide-react'
import { deleteTemplate } from './actions'

export default async function TemplatesPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  const { data: templates } = await supabase
    .from('checklist_templates')
    .select('*, checklist_template_items(count)')
    .order('created_at', { ascending: false })

  // Type coercing the Supabase relationship count payload since strict types aren't inferred perfectly
  const typedTemplates = templates as unknown as Array<{
    id: string
    title: string
    description: string
    created_at: string
    checklist_template_items: [{ count: number }] 
  }>

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Modelos de Checklist</h1>
          <p className="text-sm text-slate-500">Gerencie todos os formulários da linha de frente.</p>
        </div>
        {(profile?.role === 'admin' || profile?.role === 'gestor') && (
          <Link
            href="/dashboard/templates/new"
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
          >
            <Plus size={18} /> Novo Checklist
          </Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {typedTemplates && typedTemplates.length > 0 ? (
          typedTemplates.map((template) => {
             const itemsCount = template.checklist_template_items?.[0]?.count || 0
             
             return (
               <div key={template.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col hover:border-blue-300 transition-colors">
                 <div className="flex items-start justify-between">
                   <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                     <ClipboardList size={24} />
                   </div>
                   {(profile?.role === 'admin' || profile?.role === 'gestor') && (
                     <div className="flex items-center gap-1">
                       <form action={deleteTemplate.bind(null, template.id)}>
                         <button type="submit" className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors" title="Deletar">
                           <Trash2 size={16} />
                         </button>
                       </form>
                     </div>
                   )}
                 </div>
                 <div className="mt-4 flex-1">
                   <h3 className="text-lg font-semibold text-slate-900">{template.title}</h3>
                   <p className="mt-1 text-sm text-slate-500 line-clamp-2">{template.description || "Sem descrição..."}</p>
                 </div>
                 <div className="mt-6 border-t border-slate-100 pt-4 flex items-center justify-between">
                   <div className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                     {itemsCount} {itemsCount === 1 ? 'item' : 'itens'}
                   </div>
                   <div className="text-xs text-slate-400">
                     {new Date(template.created_at).toLocaleDateString('pt-BR')}
                   </div>
                 </div>
               </div>
             )
          })
        ) : (
          <div className="col-span-full py-12 text-center bg-white border border-dashed border-slate-300 rounded-xl">
            <ClipboardList className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-2 text-sm font-semibold text-slate-900">Sem Modelos</h3>
            <p className="mt-1 text-sm text-slate-500">Comece criando o primeiro checklist da sua operação.</p>
          </div>
        )}
      </div>
    </div>
  )
}
