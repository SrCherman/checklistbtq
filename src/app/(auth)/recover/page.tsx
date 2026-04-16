import { recoverPassword } from './actions'
import { CheckCircle2, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default async function RecoverPage(props: {
  searchParams: Promise<{ message?: string; success?: string }>
}) {
  const searchParams = await props.searchParams

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="h-12 w-12 bg-blue-600 text-white flex items-center justify-center rounded-xl mb-4">
            <CheckCircle2 size={28} strokeWidth={2.5} />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Recuperar Senha
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Insira seu e-mail para receber o link de redefinição
          </p>
        </div>

        <form className="mt-8 space-y-6" action={recoverPassword}>
          <div>
            <label htmlFor="email" className="sr-only">E-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="relative block w-full rounded-md border-0 py-3 px-4 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:z-10 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm sm:leading-6"
              placeholder="Seu E-mail"
            />
          </div>

          <div>
            <button
              type="submit"
              className="group relative flex w-full justify-center rounded-md bg-blue-600 py-3 px-4 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-colors"
            >
              Enviar Link de Recuperação
            </button>
          </div>

          {searchParams?.message && (
            <p className={`mt-4 text-center text-sm font-medium p-3 rounded-md border ${
              searchParams.success === '1' 
                ? 'text-emerald-700 bg-emerald-50 border-emerald-100' 
                : 'text-red-600 bg-red-50 border-red-100'
            }`}>
              {searchParams.message}
            </p>
          )}
        </form>

        <div className="text-center">
          <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-500 transition-colors">
            <ArrowLeft size={14} /> Voltar ao Login
          </Link>
        </div>
      </div>
    </div>
  )
}
