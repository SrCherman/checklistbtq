import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'
import { TaskPlayer } from './TaskPlayer'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function TaskRunPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) redirect('/login')

  const { data: run, error } = await supabase.from('task_runs')
     .select('id, status, template_id')
     .eq('id', params.id)
     .single()

  if (error || !run || run.status === 'pending') {
     redirect('/dashboard/tasks')
  }

  const { data: template } = await supabase.from('checklist_templates').select('*').eq('id', run.template_id).single()
  const { data: items } = await supabase.from('checklist_template_items').select('*').eq('template_id', run.template_id).order('order_index', { ascending: true })
  const { data: runItems } = await supabase.from('task_run_items').select('*').eq('task_run_id', run.id)

  const runItemsMap = runItems?.reduce((acc: any, curr: any) => {
    acc[curr.item_id] = curr
    return acc
  }, {}) || {}

  // Fetch existing evidences grouped by item_id
  const runItemIds = runItems?.map((ri: any) => ri.id) || []
  let existingEvidences: Record<string, string[]> = {}

  if (runItemIds.length > 0) {
    const { data: evidenceRows } = await supabase
      .from('task_evidences')
      .select('task_run_item_id, file_url')
      .in('task_run_item_id', runItemIds)

    if (evidenceRows) {
      // Map back to template item ids for the UI
      const runItemToTemplateItem: Record<string, string> = {}
      runItems?.forEach((ri: any) => {
        runItemToTemplateItem[ri.id] = ri.item_id
      })

      evidenceRows.forEach((ev: any) => {
        const templateItemId = runItemToTemplateItem[ev.task_run_item_id]
        if (templateItemId) {
          if (!existingEvidences[templateItemId]) existingEvidences[templateItemId] = []
          existingEvidences[templateItemId].push(ev.file_url)
        }
      })
    }
  }

  return (
    <div className="pb-12">
      <div className="max-w-3xl mx-auto mb-4">
        <Link href="/dashboard/tasks" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors py-2">
          <ArrowLeft size={16} /> Voltar para Tarefas
        </Link>
      </div>
      <TaskPlayer 
        run={run} 
        template={template} 
        items={items || []} 
        runItemsMap={runItemsMap}
        existingEvidences={existingEvidences}
      />
    </div>
  )
}
