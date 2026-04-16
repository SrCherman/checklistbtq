'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'
import { redirect } from 'next/navigation'

export async function createTemplate(title: string, description: string, items: any[]) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor' && profile.role !== 'super_admin')) {
    throw new Error('Unauthorized')
  }

  // Insert the Template header table
  const { data: template, error: tmplError } = await supabase.from('checklist_templates').insert({
    company_id: profile.company_id,
    title,
    description,
    created_by: profile.id
  }).select('id').single()

  if (tmplError || !template) throw new Error(tmplError?.message || 'Erro ao criar o modelo do checklist.')

  // Insert the associative children Template Items 
  if (items.length > 0) {
    const itemsToInsert = items.map((item, index) => ({
      template_id: template.id,
      title: item.title,
      type: item.type,
      is_mandatory: item.is_mandatory !== false,
      order_index: index,
    }))

    const { error: itemsError } = await supabase.from('checklist_template_items').insert(itemsToInsert)
    if (itemsError) throw new Error(itemsError.message)
  }

  revalidatePath('/dashboard/templates')
  redirect('/dashboard/templates')
}

export async function deleteTemplate(id: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'gestor' && profile.role !== 'super_admin')) {
    throw new Error('Unauthorized')
  }

  const { error } = await supabase.from('checklist_templates').delete().eq('id', id).eq('company_id', profile.company_id)
  
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/templates')
}
