import { login } from './actions'
import Link from 'next/link'

export default async function LoginPage(props: {
  searchParams: Promise<{ message?: string }>
}) {
  const searchParams = await props.searchParams;
  
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center p-4 bg-neutral-950 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-white/[0.02] rounded-full blur-3xl" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-white/[0.015] rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-[400px] space-y-8 relative z-10">
        {/* Logo & branding */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/[0.06] border border-white/[0.08] shadow-2xl shadow-black/50 mb-6 backdrop-blur-sm">
            <img src="/logo-btq.svg" alt="BTQ Logo" className="w-14 h-14 object-contain" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            Check List BTQ
          </h1>
          <p className="mt-2 text-sm font-medium text-white/30 tracking-wide">
            Gestão Operacional de Alta Performance
          </p>
        </div>

        {/* Login form card */}
        <div className="bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-2xl">
          <form className="space-y-5" action={login}>
            <div className="space-y-3">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-white/40 uppercase tracking-wider mb-1.5">
                  E-mail
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="block w-full rounded-xl border-0 bg-white/[0.06] py-3 px-4 text-white text-sm ring-1 ring-inset ring-white/[0.08] placeholder:text-white/20 focus:ring-2 focus:ring-white/30 transition-all duration-200 outline-none"
                  placeholder="seu@email.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-white/40 uppercase tracking-wider mb-1.5">
                  Senha
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="block w-full rounded-xl border-0 bg-white/[0.06] py-3 px-4 text-white text-sm ring-1 ring-inset ring-white/[0.08] placeholder:text-white/20 focus:ring-2 focus:ring-white/30 transition-all duration-200 outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex items-center justify-end">
              <Link href="/recover" className="text-xs font-semibold text-white/30 hover:text-white/60 transition-colors duration-200">
                Esqueci minha senha
              </Link>
            </div>

            <button
              type="submit"
              className="relative w-full rounded-xl bg-white py-3 px-4 text-sm font-bold text-black shadow-lg shadow-white/5 hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-all duration-200 active:scale-[0.98]"
            >
              Entrar no Sistema
            </button>

            {searchParams?.message && (
              <div className="mt-3 text-center text-sm font-medium text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20">
                {searchParams.message}
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-white/15 font-medium">
          © {new Date().getFullYear()} BTQ · Todos os direitos reservados
        </p>
      </div>
    </div>
  )
}
