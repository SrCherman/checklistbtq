import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { TaskAssignForm } from './TaskAssignForm'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function NewTaskPage() {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) {
    redirect('/dashboard/tasks')
  }

  const { data: templates } = await supabase.from('checklist_templates').select('id, title').order('title')
  const { data: users } = await supabase.from('user_profiles').select('*').eq('active', true).order('full_name')
  const { data: sectors } = await supabase.from('sectors').select('*').order('name')

  return (
    <div className="max-w-xl space-y-6 mx-auto mt-8">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/tasks" className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-600">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Atribuir Tarefa</h1>
          <p className="text-sm text-slate-500">Envie um checklist para ser executado.</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm">
         <TaskAssignForm templates={templates || []} users={users || []} sectors={sectors || []} />
      </div>
    </div>
  )
}
