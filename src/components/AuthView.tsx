import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export function AuthView() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Ingresa un correo electrónico válido.')
      return
    }

    setLoading(true)
    setError(null)

    const { error: authError } = await supabase.auth.signInWithOtp({
      email: trimmedEmail,
      options: {
        emailRedirectTo: new URL(
          import.meta.env.BASE_URL,
          window.location.origin,
        ).toString(),
      },
    })

    setLoading(false)

    if (authError) {
      setError(authError.message || 'No se pudo enviar el enlace.')
      return
    }

    setSent(true)
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div
        className="w-full max-w-sm rounded-[14px] border p-6 sm:p-7"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-card)',
        }}
      >
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight">
            Referencias del evento
          </h1>
          <p
            className="mt-1.5 text-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Organiza tus fotos, videos y transiciones. Entra con tu correo mediante
            un enlace mágico.
          </p>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div
              className="rounded-[10px] border p-4 text-sm leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-card)',
              }}
            >
              <p className="font-medium">Revisa tu correo</p>
              <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                Enviamos un enlace de acceso a{' '}
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                  {email.trim()}
                </span>
                . Ábrelo desde este dispositivo para iniciar sesión.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSent(false)
                setError(null)
              }}
              className="w-full rounded-[10px] border px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                borderColor: 'var(--border-card)',
                color: 'var(--text-secondary)',
              }}
            >
              Usar otro correo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="magic-email"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Correo electrónico
              </label>
              <input
                id="magic-email"
                type="email"
                required
                autoComplete="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[10px] border px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#c2410c]/40"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-card)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-[10px] px-4 py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {loading ? 'Enviando enlace...' : 'Enviar enlace mágico'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
