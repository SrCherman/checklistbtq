'use client'

import { useEffect, useState, useCallback } from 'react'
import { Bell, BellOff, BellRing, Loader2 } from 'lucide-react'

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

type NotifState = 'loading' | 'unsupported' | 'denied' | 'prompt' | 'subscribed' | 'unsubscribed'

export function NotificationToggle() {
  const [state, setState] = useState<NotifState>('loading')
  const [isProcessing, setIsProcessing] = useState(false)

  const checkState = useCallback(async () => {
    // Check if browser supports push
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setState('unsupported')
      return
    }

    const permission = Notification.permission

    if (permission === 'denied') {
      setState('denied')
      return
    }

    if (permission === 'default') {
      setState('prompt')
      return
    }

    // Permission is 'granted' — check if we have an active subscription
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      setState(subscription ? 'subscribed' : 'unsubscribed')
    } catch {
      setState('unsubscribed')
    }
  }, [])

  useEffect(() => {
    checkState()
  }, [checkState])

  // Register service worker on mount
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(console.error)
    }
  }, [])

  const subscribe = async () => {
    setIsProcessing(true)
    try {
      // Request permission if needed
      if (Notification.permission === 'default') {
        const perm = await Notification.requestPermission()
        if (perm !== 'granted') {
          setState('denied')
          return
        }
      }

      const registration = await navigator.serviceWorker.ready
      
      // Subscribe to push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      })

      // Send subscription to server
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: subscription.toJSON() })
      })

      if (res.ok) {
        setState('subscribed')
      } else {
        console.error('Failed to save subscription')
      }
    } catch (err) {
      console.error('Subscribe error:', err)
    } finally {
      setIsProcessing(false)
    }
  }

  const unsubscribe = async () => {
    setIsProcessing(true)
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      
      if (subscription) {
        // Unsubscribe from browser
        await subscription.unsubscribe()
        
        // Remove from server
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint })
        })
      }
      
      setState('unsubscribed')
    } catch (err) {
      console.error('Unsubscribe error:', err)
    } finally {
      setIsProcessing(false)
    }
  }

  // Don't show anything while loading
  if (state === 'loading') {
    return (
      <button
        disabled
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-300 dark:bg-white/5 dark:text-neutral-600"
        aria-label="Carregando..."
      >
        <Loader2 className="h-4 w-4 animate-spin" />
      </button>
    )
  }

  // Browser doesn't support push
  if (state === 'unsupported') {
    return null
  }

  // Permission denied by user
  if (state === 'denied') {
    return (
      <button
        disabled
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-50 px-2.5 text-red-400 dark:bg-red-500/10 dark:text-red-400 cursor-not-allowed"
        title="Notificações bloqueadas. Habilite nas configurações do navegador."
      >
        <BellOff className="h-4 w-4" />
        <span className="text-[11px] font-semibold hidden sm:inline">Bloqueada</span>
      </button>
    )
  }

  // Subscribed state
  if (state === 'subscribed') {
    return (
      <button
        onClick={unsubscribe}
        disabled={isProcessing}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 text-emerald-600 transition-all duration-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20 disabled:opacity-50"
        title="Notificações ativadas. Clique para desativar."
      >
        {isProcessing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <BellRing className="h-4 w-4" />
        )}
        <span className="text-[11px] font-semibold hidden sm:inline">Ativa</span>
      </button>
    )
  }

  // Prompt or unsubscribed — show subscribe button
  return (
    <button
      onClick={subscribe}
      disabled={isProcessing}
      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-neutral-100 px-2.5 text-neutral-500 transition-all duration-200 hover:bg-amber-50 hover:text-amber-600 dark:bg-white/5 dark:text-neutral-400 dark:hover:bg-amber-500/10 dark:hover:text-amber-400 disabled:opacity-50"
      title="Ativar notificações push"
    >
      {isProcessing ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Bell className="h-4 w-4" />
      )}
      <span className="text-[11px] font-semibold hidden sm:inline">Ativar</span>
    </button>
  )
}
