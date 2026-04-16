'use client'

import { Trash2 } from 'lucide-react'
import { deleteTaskRun } from '@/app/dashboard/tasks/actions'
import { useState } from 'react'

interface DeleteTaskButtonProps {
  id: string
}

export function DeleteTaskButton({ id }: DeleteTaskButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!confirm('Deseja realmente excluir esta execução de tarefa?')) return

    setIsDeleting(true)
    try {
      await deleteTaskRun(id)
    } catch (error) {
      alert('Erro ao excluir tarefa: ' + (error instanceof Error ? error.message : 'Erro desconhecido'))
      setIsDeleting(false)
    }
  }

  return (
    <form onSubmit={handleDelete} className="inline-block ml-2">
      <button 
        type="submit" 
        disabled={isDeleting}
        className={`p-2 transition-colors rounded-lg ${
          isDeleting 
            ? 'text-neutral-300 bg-neutral-100 cursor-not-allowed' 
            : 'text-neutral-400 hover:text-red-600 bg-neutral-50 hover:bg-red-50'
        }`}
        title="Excluir tarefa"
      >
        <Trash2 size={18} className={isDeleting ? 'animate-pulse' : ''} />
      </button>
    </form>
  )
}
