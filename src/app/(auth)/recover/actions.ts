'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function recoverPassword(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get('email') as string

  if (!email) {
    return redirect('/recover?message=Informe um e-mail válido')
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/callback?next=/reset-password`,
  })

  if (error) {
    return redirect('/recover?message=Erro ao enviar link. Verifique o e-mail.')
  }

  redirect('/recover?message=Link de recuperação enviado! Verifique seu e-mail.&success=1')
}
