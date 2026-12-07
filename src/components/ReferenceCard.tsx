import { useState } from 'react'
import type { Referencia } from '../types'
import { formatLinkHost } from '../lib/utils'

interface ReferenceCardProps {
  referencia: Referencia
  signedUrl?: string
  onToggleRecreada: (id: string, nextValue: boolean) => void
  onEdit: (referencia: Referencia) => void
  onDelete: (referencia: Referencia) => Promise<void>
  onPreviewImage: (src: string, title: string) => void
}

export function ReferenceCard({
  referencia,
  signedUrl,
  onToggleRecreada,
  onEdit,
  onDelete,
  onPreviewImage,
}: ReferenceCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const hasMediaFile = Boolean(referencia.archivo_path)
  const isVideo = referencia.tipo === 'Video'

  async function handleConfirmDelete() {
    setDeleting(true)
    try {
      await onDelete(referencia)
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-[14px] border transition-opacity duration-200 ${
        referencia.recreada ? 'opacity-55' : 'opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-card)',
      }}
    >
      {/* Multimedia o cabecera de enlace */}
      {hasMediaFile ? (
        <div
          className="relative aspect-[4/3] w-full overflow-hidden border-b"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-card)',
          }}
        >
          {!signedUrl ? (
            <div
              className="flex h-full w-full items-center justify-center text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cargando medio...
            </div>
          ) : isVideo ? (
            <video
              src={signedUrl}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : (
            <button
              type="button"
              onClick={() => onPreviewImage(signedUrl, referencia.titulo)}
              className="block h-full w-full cursor-zoom-in"
              aria-label={`Ampliar ${referencia.titulo}`}
            >
              <img
                src={signedUrl}
                alt={referencia.titulo}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
          )}
        </div>
      ) : referencia.url ? (
        <div
          className="flex items-center justify-between border-b px-4 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-card)',
            color: 'var(--text-secondary)',
          }}
        >
          <span className="truncate font-medium">
            {formatLinkHost(referencia.url)}
          </span>
          <span>{referencia.tipo}</span>
        </div>
      ) : null}

      {/* Contenido */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          <span
            className="rounded-md px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {referencia.categoria}
          </span>
          <span
            className="rounded-md px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {referencia.tipo}
          </span>
          {referencia.transicion && (
            <span
              className="rounded-md px-2 py-0.5 text-[11px] font-medium text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              ⭐ Transición
            </span>
          )}
        </div>

        <h3
          className={`text-sm font-semibold leading-snug ${
            referencia.recreada ? 'line-through' : ''
          }`}
        >
          {referencia.titulo}
        </h3>

        {referencia.notas && (
          <p
            className="mt-1.5 text-xs leading-relaxed whitespace-pre-line"
            style={{ color: 'var(--text-secondary)' }}
          >
            {referencia.notas}
          </p>
        )}

        {/* Pie de tarjeta */}
        <div
          className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2 border-t mt-4"
          style={{ borderColor: 'var(--border-card)' }}
        >
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={referencia.recreada}
              onChange={(e) => onToggleRecreada(referencia.id, e.target.checked)}
              className="h-4 w-4 rounded accent-[#c2410c] cursor-pointer"
            />
            <span style={{ color: 'var(--text-secondary)' }}>Recreada</span>
          </label>

          <div className="flex items-center gap-1.5">
            {referencia.url && (
              <a
                href={referencia.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-[8px] px-2.5 py-1 text-xs font-medium text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Abrir ↗
              </a>
            )}

            <button
              type="button"
              onClick={() => onEdit(referencia)}
              className="rounded-[8px] border px-2 py-1 text-xs font-medium transition-opacity hover:opacity-75 cursor-pointer"
              style={{
                borderColor: 'var(--border-card)',
                color: 'var(--text-secondary)',
              }}
            >
              Editar
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="rounded-[8px] bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                >
                  {deleting ? '...' : 'Sí'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-[8px] border px-2 py-1 text-xs font-medium cursor-pointer"
                  style={{
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-[8px] border px-2 py-1 text-xs font-medium transition-colors hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                style={{
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-secondary)',
                }}
                aria-label="Eliminar referencia"
              >
                Eliminar
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
