import { supabase, supabaseConfig } from './supabase'
import { sanitizeFileName } from './utils'

export const BUCKET_NAME = 'medios'
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB

export function validateMediaFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'El archivo supera el límite de 50 MB.'
  }
  const isImage = file.type.startsWith('image/')
  const isVideo = file.type.startsWith('video/')
  if (!isImage && !isVideo) {
    return 'Solo se permiten archivos de foto o video.'
  }
  return null
}

interface UploadOptions {
  file: File
  userId: string
  accessToken: string
  onProgress: (percent: number) => void
  signal?: AbortSignal
}

export function uploadMediaWithProgress({
  file,
  userId,
  accessToken,
  onProgress,
  signal,
}: UploadOptions): Promise<string> {
  const safeName = sanitizeFileName(file.name)
  const objectPath = `${userId}/${crypto.randomUUID()}-${safeName}`
  const encodedPath = objectPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')

  const uploadUrl = `${supabaseConfig.url}/storage/v1/object/${BUCKET_NAME}/${encodedPath}`

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', uploadUrl, true)
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`)
    xhr.setRequestHeader('apikey', supabaseConfig.anonKey)
    xhr.setRequestHeader('x-upsert', 'false')

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100))
        onProgress(percent)
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100)
        resolve(objectPath)
      } else {
        let message = `Error al subir el archivo (${xhr.status})`
        try {
          const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string }
          if (parsed.message || parsed.error) {
            message = parsed.message || parsed.error || message
          }
        } catch {
          // Mantener mensaje por defecto si la respuesta no es JSON
        }
        reject(new Error(message))
      }
    }

    xhr.onerror = () => {
      reject(new Error('Error de red al subir el archivo.'))
    }

    xhr.onabort = () => {
      reject(new Error('Subida cancelada.'))
    }

    if (signal) {
      if (signal.aborted) {
        xhr.abort()
        return
      }
      signal.addEventListener('abort', () => xhr.abort(), { once: true })
    }

    const formData = new FormData()
    formData.append('cacheControl', '3600')
    formData.append('', file)
    xhr.send(formData)
  })
}

export async function createSignedUrlsMap(
  paths: string[],
  expiresInSeconds = 3600,
): Promise<Record<string, string>> {
  if (!supabase || paths.length === 0) return {}

  const uniquePaths = Array.from(new Set(paths.filter(Boolean)))
  if (uniquePaths.length === 0) return {}

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrls(uniquePaths, expiresInSeconds)

  if (error || !data) {
    return {}
  }

  const map: Record<string, string> = {}
  for (const item of data) {
    if (item.path && item.signedUrl) {
      map[item.path] = item.signedUrl
    }
  }
  return map
}

export async function createSingleSignedUrl(
  path: string,
  expiresInSeconds = 3600,
): Promise<string | null> {
  if (!supabase || !path) return null
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(path, expiresInSeconds)

  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

export async function deleteMediaFile(path: string): Promise<void> {
  if (!supabase || !path) return
  const { error } = await supabase.storage.from(BUCKET_NAME).remove([path])
  if (error) {
    throw error
  }
}
