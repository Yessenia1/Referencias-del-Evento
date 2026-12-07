import { useEffect } from 'react'

interface MediaLightboxProps {
  src: string
  title: string
  onClose: () => void
}

export function MediaLightbox({ src, title, onClose }: MediaLightboxProps) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="relative max-h-[90vh] max-w-3xl w-full flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="self-end mb-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white hover:bg-white/25 cursor-pointer"
        >
          Cerrar ✕
        </button>
        <img
          src={src}
          alt={title}
          className="max-h-[82vh] w-auto max-w-full rounded-[14px] object-contain"
        />
        <p className="mt-2 text-center text-sm text-white/90">{title}</p>
      </div>
    </div>
  )
}
