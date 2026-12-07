import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  CATEGORIAS,
  TIPOS,
  type Categoria,
  type Referencia,
  type ReferenciaUpdate,
  type TipoReferencia,
} from '../types'
import { formatFileSize, normalizeUrl } from '../lib/utils'
import { validateMediaFile } from '../lib/storage'

export interface CreateReferencePayload {
  titulo: string
  url: string | null
  categoria: Categoria
  tipo: TipoReferencia
  notas: string | null
  transicion: boolean
  file: File | null
}

interface ReferenceFormModalProps {
  isOpen: boolean
  editingItem: Referencia | null
  uploadProgress: number | null
  submitting: boolean
  error: string | null
  onClose: () => void
  onCreate: (payload: CreateReferencePayload) => Promise<void>
  onUpdate: (id: string, payload: ReferenciaUpdate) => Promise<void>
}

export function ReferenceFormModal({
  isOpen,
  editingItem,
  uploadProgress,
  submitting,
  error,
  onClose,
  onCreate,
  onUpdate,
}: ReferenceFormModalProps) {
  const isEditing = Boolean(editingItem)

  const [titulo, setTitulo] = useState('')
  const [url, setUrl] = useState('')
  const [categoria, setCategoria] = useState<Categoria>('Parque')
  const [tipo, setTipo] = useState<TipoReferencia>('Foto')
  const [notas, setNotas] = useState('')
  const [transicion, setTransicion] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    if (editingItem) {
      setTitulo(editingItem.titulo)
      setUrl(editingItem.url ?? '')
      setCategoria(editingItem.categoria)
      setTipo(editingItem.tipo)
      setNotas(editingItem.notas ?? '')
      setTransicion(editingItem.transicion)
      setFile(null)
    } else {
      setTitulo('')
      setUrl('')
      setCategoria('Parque')
      setTipo('Foto')
      setNotas('')
      setTransicion(false)
      setFile(null)
    }
    setLocalError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [isOpen, editingItem])

  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, submitting, onClose])

  if (!isOpen) return null

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    setLocalError(null)

    if (!selected) {
      setFile(null)
      return
    }

    const validationError = validateMediaFile(selected)
    if (validationError) {
      setLocalError(validationError)
      setFile(null)
      event.target.value = ''
      return
    }

    setFile(selected)
    if (selected.type.startsWith('video/')) {
      setTipo('Video')
    } else if (selected.type.startsWith('image/')) {
      setTipo('Foto')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setLocalError(null)

    const trimmedTitle = titulo.trim()
    if (!trimmedTitle) {
      setLocalError('Escribe un título para la referencia.')
      return
    }

    const rawUrl = url.trim()
    const normalizedUrl = rawUrl ? normalizeUrl(rawUrl) : null
    if (rawUrl && !normalizedUrl) {
      setLocalError('El enlace no tiene un formato válido.')
      return
    }

    const trimmedNotes = notas.trim() || null

    if (editingItem) {
      await onUpdate(editingItem.id, {
        titulo: trimmedTitle,
        url: normalizedUrl,
        categoria,
        tipo,
        notas: trimmedNotes,
        transicion,
      })
      return
    }

    await onCreate({
      titulo: trimmedTitle,
      url: normalizedUrl,
      categoria,
      tipo,
      notas: trimmedNotes,
      transicion,
      file,
    })
  }

  const displayError = localError || error

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      onClick={() => {
        if (!submitting) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-form-title"
    >
      <div
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-[14px] sm:rounded-[14px] border p-5 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-card)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="modal-form-title" className="text-base font-semibold">
            {isEditing ? 'Editar referencia' : 'Nueva referencia'}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm transition-opacity hover:opacity-75 disabled:opacity-40 cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Título */}
          <div>
            <label
              htmlFor="ref-titulo"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Título *
            </label>
            <input
              id="ref-titulo"
              type="text"
              required
              disabled={submitting}
              placeholder="Ej. Giro con ramo bajo los árboles"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full rounded-[10px] border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#c2410c]/40"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Categoría */}
          <div>
            <span
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Categoría
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {CATEGORIAS.map((cat) => {
                const active = categoria === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    disabled={submitting}
                    onClick={() => setCategoria(cat)}
                    className="rounded-[10px] border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--bg-page)',
                            borderColor: 'var(--border-card)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tipo */}
          <div>
            <span
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Tipo
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {TIPOS.map((itemTipo) => {
                const active = tipo === itemTipo
                return (
                  <button
                    key={itemTipo}
                    type="button"
                    disabled={submitting}
                    onClick={() => setTipo(itemTipo)}
                    className="rounded-[10px] border px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                            color: '#ffffff',
                          }
                        : {
                            backgroundColor: 'var(--bg-page)',
                            borderColor: 'var(--border-card)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {itemTipo}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Link opcional */}
          <div>
            <label
              htmlFor="ref-url"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Link (opcional — Instagram, TikTok, YouTube, Pinterest)
            </label>
            <input
              id="ref-url"
              type="text"
              inputMode="url"
              disabled={submitting}
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-[10px] border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#c2410c]/40"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Archivo subido (solo al crear) */}
          {!isEditing && (
            <div>
              <label
                htmlFor="ref-file"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Subir foto o video (opcional, máx. 50 MB)
              </label>
              <input
                ref={fileInputRef}
                id="ref-file"
                type="file"
                accept="image/*,video/*"
                disabled={submitting}
                onChange={handleFileChange}
                className="block w-full text-xs file:mr-3 file:rounded-[8px] file:border file:border-transparent file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white file:cursor-pointer file:bg-[#c2410c] hover:file:opacity-90"
                style={{ color: 'var(--text-secondary)' }}
              />
              {file && (
                <div className="mt-1.5 flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <span className="truncate pr-2">
                    {file.name} ({formatFileSize(file.size)})
                  </span>
                  {!submitting && (
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null)
                        if (fileInputRef.current) fileInputRef.current.value = ''
                      }}
                      className="shrink-0 underline cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Barra de progreso */}
          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                <span>Subiendo archivo...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${uploadProgress}%`,
                    backgroundColor: 'var(--accent)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Notas */}
          <div>
            <label
              htmlFor="ref-notas"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Notas (opcional)
            </label>
            <textarea
              id="ref-notas"
              rows={2}
              disabled={submitting}
              placeholder="Encuadre, música, momento del evento..."
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              className="w-full resize-y rounded-[10px] border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#c2410c]/40"
              style={{
                backgroundColor: 'var(--bg-page)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Marca Transición */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none py-1">
            <input
              type="checkbox"
              disabled={submitting}
              checked={transicion}
              onChange={(e) => setTransicion(e.target.checked)}
              className="h-4 w-4 rounded accent-[#c2410c] cursor-pointer"
            />
            <span className="text-sm font-medium">
              ⭐ Es una transición
            </span>
          </label>

          {displayError && (
            <p className="text-xs text-red-600 dark:text-red-400">{displayError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-[10px] border px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-40 cursor-pointer"
              style={{
                borderColor: 'var(--border-card)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[10px] px-4 py-2 text-sm font-medium text-white transition-opacity disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {submitting
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Agregar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
