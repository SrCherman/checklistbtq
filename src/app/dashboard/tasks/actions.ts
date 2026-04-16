'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'
import { notifyNewTask, notifyTaskCompleted, notifyTaskReviewed } from '@/services/push.service'

export async function assignTask(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) {
    throw new Error('Unauthorized')
  }

  const template_id = formData.get('template_id') as string
  const assigned_to_type = formData.get('assigned_to_type') as 'user' | 'sector'
  const assigned_id = formData.get('assigned_id') as string
  const deadline = formData.get('deadline') as string
  const recurrence_pattern = (formData.get('recurrence_pattern') || 'none') as 'none' | 'daily' | 'weekly' | 'monthly'
  
  let next_run_at = null
  if (recurrence_pattern !== 'none') {
    const now = new Date()
    if (recurrence_pattern === 'daily') now.setDate(now.getDate() + 1)
    if (recurrence_pattern === 'weekly') now.setDate(now.getDate() + 7)
    if (recurrence_pattern === 'monthly') now.setMonth(now.getMonth() + 1)
    next_run_at = now.toISOString()
  }

  const { data: assignment, error: assignError } = await supabase.from('task_assignments').insert({
    company_id: profile.company_id,
    template_id,
    assigned_user_id: assigned_to_type === 'user' ? assigned_id : null,
    assigned_sector_id: assigned_to_type === 'sector' ? assigned_id : null,
    created_by: profile.id,
    deadline: deadline ? new Date(deadline).toISOString() : null,
    recurrence_pattern,
    next_run_at
  }).select('id').single()

  if (assignError || !assignment) throw new Error(assignError?.message || 'Erro ao atribuir')

  const { error: runError } = await supabase.from('task_runs').insert({
    company_id: profile.company_id,
    assignment_id: assignment.id,
    template_id: template_id,
    status: 'pending'
  })

  if (runError) throw new Error(runError.message)

  // Send push notification to assigned user
  try {
    if (assigned_to_type === 'user' && assigned_id) {
      const { data: tmpl } = await supabase.from('checklist_templates').select('name').eq('id', template_id).single()
      notifyNewTask(assigned_id, tmpl?.name || 'Nova tarefa').catch(console.error)
    }
  } catch (e) { /* non-blocking */ }

  revalidatePath('/dashboard/tasks')
  redirect('/dashboard/tasks')
}

export async function startTaskRun(runId: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) throw new Error('Unauthorized')

  const { data: run } = await supabase
    .from('task_runs')
    .select('template_id, status')
    .eq('id', runId)
    .single()

  if (!run || run.status !== 'pending') {
    redirect(`/dashboard/tasks/${runId}`)
  }

  const { error } = await supabase.from('task_runs')
    .update({ 
      status: 'in_progress', 
      executed_by: profile.id, 
      started_at: new Date().toISOString() 
    })
    .eq('id', runId)

  if (error) throw new Error(error.message)

  const { data: templateItems } = await supabase
     .from('checklist_template_items')
     .select('id')
     .eq('template_id', run.template_id)

  if (templateItems && templateItems.length > 0) {
      const inserts = templateItems.map(item => ({
         task_run_id: runId,
         item_id: item.id
      }))
      await supabase.from('task_run_items').insert(inserts)
  }

  revalidatePath(`/dashboard/tasks/${runId}`)
  redirect(`/dashboard/tasks/${runId}`)
}

export async function submitItemAnswer(
  runItemId: string, 
  answerBool: boolean | null, 
  answerText: string | null, 
  observation: string | null
) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) return { error: 'Unauthorized' }

  const { error } = await supabase.from('task_run_items')
     .update({
         answer_boolean: answerBool !== null ? answerBool : null,
         answer_text: answerText !== null ? answerText : null,
         observation: observation !== null ? observation : null,
     })
     .eq('id', runItemId)

  if (error) return { error: error.message }
  return { success: true }
}

export async function uploadEvidence(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) return { error: 'Não autorizado' }

  const file = formData.get('file') as File
  const taskRunItemId = formData.get('task_run_item_id') as string
  const taskRunId = formData.get('task_run_id') as string

  if (!file || !taskRunItemId) return { error: 'Arquivo ou item inválido' }

  // Max 5MB
  if (file.size > 5 * 1024 * 1024) return { error: 'Arquivo deve ser menor que 5MB' }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const fileName = `${profile.company_id}/${taskRunId}/${crypto.randomUUID()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('evidences')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) return { error: `Erro no upload: ${uploadError.message}` }

  // Get public URL
  const { data: urlData } = supabase.storage.from('evidences').getPublicUrl(fileName)

  // Insert evidence record
  const { error: dbError } = await supabase.from('task_evidences').insert({
    company_id: profile.company_id,
    task_run_item_id: taskRunItemId,
    uploaded_by: profile.id,
    file_url: urlData.publicUrl,
    file_type: file.type || 'image/jpeg',
  })

  if (dbError) return { error: `Erro ao salvar evidência: ${dbError.message}` }

  revalidatePath(`/dashboard/tasks/${taskRunId}`)
  return { success: true, url: urlData.publicUrl }
}

export async function finishTaskRun(runId: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) throw new Error('Unauthorized')

  const { error } = await supabase.from('task_runs')
    .update({ 
      status: 'completed', 
      completed_at: new Date().toISOString() 
    })
    .eq('id', runId)
    .eq('status', 'in_progress')

  if (error) throw new Error(error.message)

  // Notify gestores/admins that a task was completed
  try {
    const { data: runData } = await supabase
      .from('task_runs')
      .select('template_id, task_assignments(created_by)')
      .eq('id', runId)
      .single()
    const createdBy = (runData?.task_assignments as any)?.created_by
    if (createdBy) {
      const { data: tmpl } = await supabase.from('checklist_templates').select('name').eq('id', runData?.template_id).single()
      notifyTaskCompleted([createdBy], tmpl?.name || 'Tarefa', profile.full_name || 'Colaborador').catch(console.error)
    }
  } catch (e) { /* non-blocking */ }
  
  revalidatePath(`/dashboard/tasks`)
  redirect(`/dashboard/tasks`)
}

export async function reviewTaskRun(runId: string, decision: 'approved' | 'rejected') {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) {
    throw new Error('Sem permissão para aprovar/rejeitar')
  }

  if (decision === 'approved') {
    const { error } = await supabase.from('task_runs')
      .update({ 
        status: 'approved', 
        reviewed_by: profile.id,
        reviewed_at: new Date().toISOString() 
      })
      .eq('id', runId)
      .eq('status', 'completed')

    if (error) throw new Error(error.message)
  } else {
    // Rejected: send back to pending so the collaborator can redo
    const { error } = await supabase.from('task_runs')
      .update({ 
        status: 'rejected', 
        reviewed_by: profile.id,
        reviewed_at: new Date().toISOString() 
      })
      .eq('id', runId)
      .eq('status', 'completed')

    if (error) throw new Error(error.message)
  }

  revalidatePath('/dashboard/tasks')
  revalidatePath('/dashboard/review')
  revalidatePath('/dashboard')

  // Notify the executor about the review decision
  try {
    const { data: runInfo } = await supabase
      .from('task_runs')
      .select('executed_by, template_id')
      .eq('id', runId)
      .single()
    if (runInfo?.executed_by) {
      const { data: tmpl } = await supabase.from('checklist_templates').select('name').eq('id', runInfo.template_id).single()
      notifyTaskReviewed(runInfo.executed_by, tmpl?.name || 'Tarefa', decision).catch(console.error)
    }
  } catch (e) { /* non-blocking */ }
}

export async function deleteTaskAssignment(id: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    throw new Error('Apenas administradores podem excluir programações.')
  }

  const { error } = await supabase
    .from('task_assignments')
    .delete()
    .eq('id', id)
    .eq('company_id', profile.company_id)

  if (error) throw new Error(error.message)

  revalidatePath('/dashboard/tasks')
}

export async function deleteTaskRun(id: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    throw new Error('Apenas administradores podem excluir execuções de tarefas.')
  }

  const { error } = await supabase
    .from('task_runs')
    .delete()
    .eq('id', id)
    .eq('company_id', profile.company_id)

  if (error) throw new Error(error.message)

  revalidatePath('/dashboard/tasks')
}
