'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'

export async function createUnit(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()
  
  if (!profile || profile.role !== 'admin' && profile.role !== 'super_admin') {
    throw new Error('Unauthorized')
  }

  const name = formData.get('name') as string
  const location = formData.get('location') as string

  const { error } = await supabase.from('units').insert({
    company_id: profile.company_id,
    name,
    location,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/units')
}

export async function deleteUnit(id: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()
  
  if (!profile || profile.role !== 'admin' && profile.role !== 'super_admin') {
    throw new Error('Unauthorized')
  }

  const { error } = await supabase.from('units').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/units')
}
