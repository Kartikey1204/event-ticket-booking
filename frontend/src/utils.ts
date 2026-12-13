export function formatDate(date: string) {
  return new Date(date).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatPrice(amount: number) {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function hasStarted(date: string) {
  return new Date(date) <= new Date()
}

export const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-pink-100 text-pink-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-700',
}