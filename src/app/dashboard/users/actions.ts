'use server'

import { revalidatePath } from 'next/cache'
import { getUserProfile } from '@/services/auth.service'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function createUser(formData: FormData) {
  const profile = await getUserProfile()
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    throw new Error('Unauthorized')
  }

  const email = formData.get('email') as string
  const full_name = formData.get('full_name') as string
  const password = formData.get('password') as string
  const role = formData.get('role') as 'gestor' | 'colaborador'
  const unit_id = formData.get('unit_id') as string | null
  const sector_id = formData.get('sector_id') as string | null

  const adminClient = getSupabaseAdmin()
  
  // Create Supabase Auth logic bypassing initial email confirmation requirement
  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name,
      company_id: profile.company_id,
      role
    }
  })

  if (authError) {
    throw new Error(authError.message)
  }

  // The postgres trigger handles creating the user_profiles. We patch it with the assigned sector/unit.
  if (authData?.user) {
    await adminClient.from('user_profiles').update({
       unit_id: unit_id || null,
       sector_id: sector_id || null
    }).eq('id', authData.user.id)
  }

  revalidatePath('/dashboard/users')
}

export async function toggleUserStatus(id: string, currentStatus: boolean) {
  const profile = await getUserProfile()
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    throw new Error('Unauthorized')
  }
  
  const adminClient = getSupabaseAdmin()
  const { error } = await adminClient.from('user_profiles').update({ active: !currentStatus }).eq('id', id)
  
  if (error) throw new Error(error.message)
  revalidatePath('/dashboard/users')
}
