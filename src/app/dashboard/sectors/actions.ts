'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/services/auth.service'

export async function createSector(formData: FormData) {
  const supabase = await createClient()
  const profile = await getUserProfile()
  
  if (!profile || profile.role !== 'admin' && profile.role !== 'super_admin') {
    throw new Error('Unauthorized')
  }

  const name = formData.get('name') as string
  const unit_id = formData.get('unit_id') as string

  const { error } = await supabase.from('sectors').insert({
    company_id: profile.company_id,
    unit_id,
    name,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/sectors')
}

export async function deleteSector(id: string) {
  const supabase = await createClient()
  const profile = await getUserProfile()
  
  if (!profile || profile.role !== 'admin' && profile.role !== 'super_admin') {
    throw new Error('Unauthorized')
  }

  const { error } = await supabase.from('sectors').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/sectors')
}
