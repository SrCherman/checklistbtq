import { TemplateBuilder } from './TemplateBuilder'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function NewTemplatePage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <Link 
          href="/dashboard/templates" 
          className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-600"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Novo Checklist</h1>
          <p className="text-sm text-slate-500">Crie perguntas e regras para suas auditorias.</p>
        </div>
      </div>

      <TemplateBuilder />
    </div>
  )
}
