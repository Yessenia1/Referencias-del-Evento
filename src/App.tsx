import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import {
  createSignedUrlsMap,
  createSingleSignedUrl,
  deleteMediaFile,
  uploadMediaWithProgress,
} from './lib/storage'
import {
  CATEGORIAS,
  type FiltroCategoria,
  type Referencia,
  type ReferenciaUpdate,
} from './types'
import { AuthView } from './components/AuthView'
import { ReferenceCard } from './components/ReferenceCard'
import {
  ReferenceFormModal,
  type CreateReferencePayload,
} from './components/ReferenceFormModal'
import { MediaLightbox } from './components/MediaLightbox'

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [referencias, setReferencias] = useState<Referencia[]>([])
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [dataLoading, setDataLoading] = useState(false)
  const [globalError, setGlobalError] = useState<string | null>(null)

  const [selectedCategoria, setSelectedCategoria] =
    useState<FiltroCategoria>('Todas')
  const [onlyTransitions, setOnlyTransitions] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Referencia | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const [lightbox, setLightbox] = useState<{
    src: string
    title: string
  } | null>(null)

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false)
      return
    }

    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session ?? null)
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const fetchReferencias = useCallback(async () => {
    if (!supabase || !session?.user) return

    setDataLoading(true)
    setGlobalError(null)

    const { data, error } = await supabase
      .from('referencias')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setGlobalError('No se pudieron cargar las referencias.')
      setDataLoading(false)
      return
    }

    const rows = (data ?? []) as Referencia[]
    setReferencias(rows)

    const paths = rows
      .map((item) => item.archivo_path)
      .filter((path): path is string => Boolean(path))

    if (paths.length > 0) {
      const urls = await createSignedUrlsMap(paths)
      setSignedUrls(urls)
    } else {
      setSignedUrls({})
    }

    setDataLoading(false)
  }, [session?.user])

  useEffect(() => {
    if (!session?.user) {
      setReferencias([])
      setSignedUrls({})
      return
    }

    void fetchReferencias()
  }, [session?.user, fetchReferencias])

  // Sincronización en tiempo real y al volver a la pestaña
  useEffect(() => {
    if (!supabase || !session?.user) return
    const userId = session.user.id

    const channel = supabase
      .channel(`referencias-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'referencias',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void fetchReferencias()
        },
      )
      .subscribe()

    function handleFocus() {
      void fetchReferencias()
    }

    window.addEventListener('focus', handleFocus)

    return () => {
      window.removeEventListener('focus', handleFocus)
      void supabase?.removeChannel(channel)
    }
  }, [session?.user, fetchReferencias])

  const categoryCounts = useMemo(() => {
    const counts: Record<FiltroCategoria, number> = {
      Todas: referencias.length,
      Parque: 0,
      Grupo: 0,
      Individual: 0,
      Otras: 0,
    }

    for (const item of referencias) {
      counts[item.categoria] = (counts[item.categoria] ?? 0) + 1
    }
    return counts
  }, [referencias])

  const transitionsCount = useMemo(
    () => referencias.filter((item) => item.transicion).length,
    [referencias],
  )

  const filteredReferencias = useMemo(() => {
    return referencias.filter((item) => {
      if (selectedCategoria !== 'Todas' && item.categoria !== selectedCategoria) {
        return false
      }
      if (onlyTransitions && !item.transicion) {
        return false
      }
      return true
    })
  }, [referencias, selectedCategoria, onlyTransitions])

  function openCreateModal() {
    setEditingItem(null)
    setFormError(null)
    setUploadProgress(null)
    setModalOpen(true)
  }

  function openEditModal(item: Referencia) {
    setEditingItem(item)
    setFormError(null)
    setUploadProgress(null)
    setModalOpen(true)
  }

  function closeModal() {
    if (submitting) return
    setModalOpen(false)
    setEditingItem(null)
    setFormError(null)
    setUploadProgress(null)
  }

  async function handleCreate(payload: CreateReferencePayload) {
    if (!supabase || !session?.user) return

    setSubmitting(true)
    setFormError(null)
    let uploadedPath: string | null = null

    try {
      if (payload.file) {
        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) {
          throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')
        }

        setUploadProgress(0)
        uploadedPath = await uploadMediaWithProgress({
          file: payload.file,
          userId: session.user.id,
          accessToken,
          onProgress: (percent) => setUploadProgress(percent),
        })
      }

      const { data, error } = await supabase
        .from('referencias')
        .insert({
          user_id: session.user.id,
          titulo: payload.titulo,
          url: payload.url,
          categoria: payload.categoria,
          tipo: payload.tipo,
          notas: payload.notas,
          transicion: payload.transicion,
          archivo_path: uploadedPath,
        })
        .select('*')
        .single()

      if (error) {
        if (uploadedPath) {
          await deleteMediaFile(uploadedPath).catch(() => undefined)
        }
        throw new Error(error.message || 'No se pudo guardar la referencia.')
      }

      const created = data as Referencia
      setReferencias((prev) => [created, ...prev])

      if (created.archivo_path) {
        const signed = await createSingleSignedUrl(created.archivo_path)
        if (signed) {
          setSignedUrls((prev) => ({
            ...prev,
            [created.archivo_path as string]: signed,
          }))
        }
      }

      setModalOpen(false)
      setUploadProgress(null)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ocurrió un error inesperado.'
      setFormError(message)
      setUploadProgress(null)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(id: string, payload: ReferenciaUpdate) {
    if (!supabase) return

    setSubmitting(true)
    setFormError(null)

    try {
      const { data, error } = await supabase
        .from('referencias')
        .update({
          titulo: payload.titulo,
          url: payload.url,
          categoria: payload.categoria,
          tipo: payload.tipo,
          notas: payload.notas,
          transicion: payload.transicion,
        })
        .eq('id', id)
        .select('*')
        .single()

      if (error) {
        throw new Error(error.message || 'No se pudieron guardar los cambios.')
      }

      const updated = data as Referencia
      setReferencias((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )
      setModalOpen(false)
      setEditingItem(null)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo editar la referencia.'
      setFormError(message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleRecreada(id: string, nextValue: boolean) {
    if (!supabase) return

    setReferencias((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, recreada: nextValue } : item,
      ),
    )

    const { error } = await supabase
      .from('referencias')
      .update({ recreada: nextValue })
      .eq('id', id)

    if (error) {
      setReferencias((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, recreada: !nextValue } : item,
        ),
      )
      setGlobalError('No se pudo actualizar el estado de la referencia.')
    }
  }

  async function handleDelete(item: Referencia) {
    if (!supabase) return
    setGlobalError(null)

    const { error } = await supabase
      .from('referencias')
      .delete()
      .eq('id', item.id)

    if (error) {
      setGlobalError('No se pudo eliminar la referencia.')
      return
    }

    if (item.archivo_path) {
      await deleteMediaFile(item.archivo_path).catch(() => undefined)
      setSignedUrls((prev) => {
        const next = { ...prev }
        delete next[item.archivo_path as string]
        return next
      })
    }

    setReferencias((prev) => prev.filter((row) => row.id !== item.id))
  }

  async function handleSignOut() {
    if (!supabase) return
    await supabase.auth.signOut()
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-12">
        <div
          className="w-full max-w-md rounded-[14px] border p-6 space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-card)',
          }}
        >
          <h1 className="text-lg font-semibold">Falta configurar Supabase</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Crea un archivo <code className="font-mono">.env</code> en la raíz del proyecto con las variables{' '}
            <code className="font-mono">SUPABASE_URL</code> y{' '}
            <code className="font-mono">SUPABASE_ANON_KEY</code> (puedes copiar{' '}
            <code className="font-mono">.env.example</code>) y ejecuta el script{' '}
            <code className="font-mono">supabase/schema.sql</code> en el editor SQL de tu proyecto.
          </p>
        </div>
      </main>
    )
  }

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Cargando...
        </p>
      </main>
    )
  }

  if (!session) {
    return <AuthView />
  }

  const tabs: FiltroCategoria[] = ['Todas', ...CATEGORIAS]

  return (
    <div className="min-h-screen pb-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 sm:pt-8">
        {/* Cabecera */}
        <header className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              Referencias del evento
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {session.user.email}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-[10px] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              + Agregar
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-[10px] border px-3 py-2 text-sm font-medium transition-opacity hover:opacity-75 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-card)',
                color: 'var(--text-secondary)',
              }}
            >
              Salir
            </button>
          </div>
        </header>

        {/* Pestañas de categoría + filtro rápido */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {tabs.map((tab) => {
              const active = selectedCategoria === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedCategoria(tab)}
                  className="shrink-0 rounded-[10px] border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          borderColor: 'var(--accent)',
                          color: '#ffffff',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-card)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  {tab}{' '}
                  <span className={active ? 'opacity-85' : 'opacity-60'}>
                    ({categoryCounts[tab]})
                  </span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyTransitions((prev) => !prev)}
            aria-pressed={onlyTransitions}
            className="self-start sm:self-auto shrink-0 rounded-[10px] border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            style={
              onlyTransitions
                ? {
                    backgroundColor: 'var(--accent)',
                    borderColor: 'var(--accent)',
                    color: '#ffffff',
                  }
                : {
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-card)',
                    color: 'var(--text-primary)',
                  }
            }
          >
            ⭐ Solo transiciones ({transitionsCount})
          </button>
        </section>

        {globalError && (
          <div
            className="mb-5 flex items-center justify-between rounded-[14px] border px-4 py-3 text-sm text-red-600 dark:text-red-400"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-card)',
            }}
          >
            <span>{globalError}</span>
            <button
              type="button"
              onClick={() => setGlobalError(null)}
              className="text-xs underline ml-3 cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Contenido */}
        {dataLoading && referencias.length === 0 ? (
          <div className="py-16 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            Cargando referencias...
          </div>
        ) : referencias.length === 0 ? (
          <div
            className="rounded-[14px] border px-6 py-14 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-card)',
            }}
          >
            <p className="text-base font-medium">Aún no tienes referencias</p>
            <p
              className="mt-1.5 text-sm max-w-sm mx-auto"
              style={{ color: 'var(--text-secondary)' }}
            >
              Agrega tu primera foto, video o enlace de redes sociales para tenerlo
              listo el día del evento.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 rounded-[10px] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              + Agregar primera referencia
            </button>
          </div>
        ) : filteredReferencias.length === 0 ? (
          <div
            className="rounded-[14px] border px-6 py-12 text-center"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-card)',
            }}
          >
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              No hay referencias que coincidan con este filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoria('Todas')
                setOnlyTransitions(false)
              }}
              className="mt-3 rounded-[10px] border px-3.5 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                borderColor: 'var(--border-card)',
                color: 'var(--text-primary)',
              }}
            >
              Ver todas
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
            {filteredReferencias.map((item) => (
              <ReferenceCard
                key={item.id}
                referencia={item}
                signedUrl={
                  item.archivo_path ? signedUrls[item.archivo_path] : undefined
                }
                onToggleRecreada={handleToggleRecreada}
                onEdit={openEditModal}
                onDelete={handleDelete}
                onPreviewImage={(src, title) => setLightbox({ src, title })}
              />
            ))}
          </section>
        )}
      </div>

      <ReferenceFormModal
        isOpen={modalOpen}
        editingItem={editingItem}
        uploadProgress={uploadProgress}
        submitting={submitting}
        error={formError}
        onClose={closeModal}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      {lightbox && (
        <MediaLightbox
          src={lightbox.src}
          title={lightbox.title}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  )
}

export default App
