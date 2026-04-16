import { redirect } from 'next/navigation'

export default function Home() {
  // O middleware já cuidará de redirecionar para /login se não houver acesso
  redirect('/dashboard')
}
