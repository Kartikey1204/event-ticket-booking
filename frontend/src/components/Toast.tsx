type Props = { message: string; type: 'success' | 'error'; onClose: () => void }

export default function Toast({ message, type, onClose }: Props) {
  const colors = type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
  return (
    <div className={`fixed bottom-6 right-6 z-20 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white shadow-lg ${colors}`}>
      <span>{message}</span>
      <button onClick={onClose} className="font-bold opacity-80 hover:opacity-100" aria-label="Close">
        ✕
      </button>
    </div>
  )
}