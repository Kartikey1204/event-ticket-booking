import { useEffect, useState } from 'react'

type ToastState = { message: string; type: 'success' | 'error' } | null

// shows a message for a few seconds, then hides it
export function useToast() {
  const [toast, setToast] = useState<ToastState>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  return {
    toast,
    showSuccess: (message: string) => setToast({ message, type: 'success' }),
    showError: (message: string) => setToast({ message, type: 'error' }),
    hideToast: () => setToast(null),
  }
}