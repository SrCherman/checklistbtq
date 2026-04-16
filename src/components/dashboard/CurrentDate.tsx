'use client'

import { useEffect, useState } from 'react'

export function CurrentDate() {
  const [date, setDate] = useState<string>('')

  useEffect(() => {
    // Definimos a data no client-side para pegar o timezone local do navegador
    const now = new Date()
    const formatted = now.toLocaleDateString('pt-BR', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'long' 
    })
    // Ajuste para capitalizar a primeira letra do dia da semana
    setDate(formatted.charAt(0).toUpperCase() + formatted.slice(1))
  }, [])

  // Renderizamos um esqueleto ou vazio no SSR para evitar mismatch
  if (!date) return <div className="h-5 w-48 bg-slate-100 animate-pulse rounded" />

  return (
    <p className="text-sm text-neutral-500 mt-0.5 font-medium">
      {date}
    </p>
  )
}
