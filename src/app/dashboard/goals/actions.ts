'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'

async function refreshGoalStatus(supabase: Awaited<ReturnType<typeof createClient>>, goalId: string) {
  const { data: items, error: itemsError } = await supabase
    .from('goal_items')
    .select('id, is_mandatory')
    .eq('goal_id', goalId)

  if (itemsError) throw new Error(itemsError.message)

  const mandatoryItems = (items || []).filter(item => item.is_mandatory)

  if (mandatoryItems.length === 0) {
    await supabase.from('goals').update({ status: 'active' }).eq('id', goalId)
    return
  }

  const mandatoryIds = mandatoryItems.map(item => item.id)
  const { data: completions, error: completionsError } = await supabase
    .from('goal_item_completions')
    .select('goal_item_id')
    .in('goal_item_id', mandatoryIds)

  if (completionsError) throw new Error(completionsError.message)

  const completedMandatoryIds = new Set((completions || []).map(item => item.goal_item_id))
  const nextStatus = completedMandatoryIds.size === mandatoryIds.length ? 'completed' : 'active'

  const { error: updateError } = await supabase
    .from('goals')
    .update({ status: nextStatus })
    .eq('id', goalId)

  if (updateError) throw new Error(updateError.message)
}

export async function createGoal(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) {
    throw new Error('Unauthorized')
  }

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const target_date = formData.get('target_date') as string
  const company_wide = formData.get('company_wide') === 'on'
  const sector_id = formData.get('sector_id') as string | null
  const user_id = formData.get('user_id') as string | null
  const itemTitles = formData.getAll('item_title').map(value => String(value).trim())
  const itemTypes = formData.getAll('item_type').map(value => String(value))
  const mandatoryFlags = formData.getAll('item_is_mandatory').map(value => String(value))

  const items = itemTitles
    .map((title, index) => ({
      title,
      type: itemTypes[index] === 'text' || itemTypes[index] === 'photo' ? itemTypes[index] : 'boolean',
      is_mandatory: mandatoryFlags[index] === 'true',
      order_index: index,
    }))
    .filter(item => item.title.length > 0)

  if (!title.trim()) throw new Error('Título da meta é obrigatório')
  if (!company_wide && !sector_id && !user_id) throw new Error('Selecione um responsável para a meta')
  if (items.length === 0) throw new Error('Cadastre pelo menos um item operacional para a meta')

  // Insert Goal
  const { data: goal, error: goalError } = await supabase.from('goals').insert({
    company_id: profile.company_id,
    title,
    description: description || null,
    target_date: target_date ? new Date(target_date).toISOString() : null,
    created_by: profile.id
  }).select('id').single()

  if (goalError || !goal) throw new Error(goalError?.message || 'Erro ao criar meta')

  // Assign Participants
  const { error: partError } = await supabase.from('goal_participants').insert({
    goal_id: goal.id,
    company_wide,
    sector_id: !company_wide && sector_id ? sector_id : null,
    user_id: !company_wide && !sector_id && user_id ? user_id : null
  })

  if (partError) throw new Error(partError.message)

  const { error: itemsError } = await supabase.from('goal_items').insert(
    items.map(item => ({
      goal_id: goal.id,
      title: item.title,
      type: item.type,
      is_mandatory: item.is_mandatory,
      order_index: item.order_index,
    }))
  )

  if (itemsError) throw new Error(itemsError.message)

  revalidatePath('/dashboard/goals')
  redirect('/dashboard/goals')
}

export async function saveGoalItemCompletion(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) return { error: 'Unauthorized' }

  const goalId = String(formData.get('goal_id') || '')
  const goalItemId = String(formData.get('goal_item_id') || '')
  const itemType = String(formData.get('item_type') || 'boolean')
  const answerBooleanRaw = formData.get('answer_boolean')
  const answerText = String(formData.get('answer_text') || '').trim()
  const observation = String(formData.get('observation') || '').trim()
  const evidenceUrl = String(formData.get('evidence_url') || '').trim()

  if (!goalId || !goalItemId) return { error: 'Meta inválida' }
  if (itemType === 'text' && !answerText) return { error: 'Informe a resposta em texto' }
  if (itemType === 'photo' && !evidenceUrl) return { error: 'Envie uma evidência antes de concluir o item' }
  if (itemType === 'boolean' && answerBooleanRaw !== 'true' && answerBooleanRaw !== 'false') {
    return { error: 'Escolha um resultado para o item' }
  }

  const payload = {
    goal_item_id: goalItemId,
    completed_by: profile.id,
    answer_boolean: itemType === 'boolean' ? answerBooleanRaw === 'true' : null,
    answer_text: itemType === 'text' ? answerText : null,
    evidence_url: itemType === 'photo' ? evidenceUrl : null,
    observation: observation || null,
  }

  const { data: existingCompletion, error: existingError } = await supabase
    .from('goal_item_completions')
    .select('id')
    .eq('goal_item_id', goalItemId)
    .eq('completed_by', profile.id)
    .maybeSingle()

  if (existingError) return { error: existingError.message }

  const mutation = existingCompletion
    ? supabase.from('goal_item_completions').update(payload).eq('id', existingCompletion.id)
    : supabase.from('goal_item_completions').insert(payload)

  const { error } = await mutation
  if (error) return { error: error.message }

  await refreshGoalStatus(supabase, goalId)
  revalidatePath('/dashboard/goals')
  revalidatePath(`/dashboard/goals/${goalId}`)

  return { success: true }
}

export async function uploadGoalEvidence(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) return { error: 'Não autorizado' }

  const file = formData.get('file') as File
  const goalId = String(formData.get('goal_id') || '')
  const goalItemId = String(formData.get('goal_item_id') || '')

  if (!file || !goalId || !goalItemId) return { error: 'Arquivo ou item inválido' }
  if (file.size > 5 * 1024 * 1024) return { error: 'Arquivo deve ser menor que 5MB' }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const fileName = `${profile.company_id}/goals/${goalId}/${goalItemId}/${crypto.randomUUID()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('evidences')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) return { error: `Erro no upload: ${uploadError.message}` }

  const { data } = supabase.storage.from('evidences').getPublicUrl(fileName)
  return { success: true, url: data.publicUrl }
}

export async function addGoalUpdate(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile) throw new Error('Unauthorized')

  const goal_id = formData.get('goal_id') as string
  const progress_percentage = parseInt(formData.get('progress_percentage') as string || '0', 10)
  const observation = formData.get('observation') as string

  const { error } = await supabase.from('goal_updates').insert({
    goal_id,
    user_id: profile.id,
    progress_percentage,
    observation: observation || null
  })

  if (error) throw new Error(error.message)

  // If 100%, maybe update Goal Status?
  if (progress_percentage === 100) {
    if (profile.role === 'admin' || profile.role === 'gestor') {
       await supabase.from('goals').update({ status: 'completed' }).eq('id', goal_id)
    }
  }

  revalidatePath('/dashboard/goals')
}

export async function finishGoal(goalId: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()
  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor')) throw new Error('Unauthorized')

  await supabase.from('goals').update({ status: 'completed' }).eq('id', goalId)
  revalidatePath('/dashboard/goals')
}
