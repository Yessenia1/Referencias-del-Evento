export const CATEGORIAS = ['Parque', 'Grupo', 'Individual', 'Otras'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export const TIPOS = ['Foto', 'Video'] as const
export type TipoReferencia = (typeof TIPOS)[number]

export type FiltroCategoria = 'Todas' | Categoria

export interface Referencia {
  id: string
  user_id: string
  titulo: string
  url: string | null
  categoria: Categoria
  tipo: TipoReferencia
  notas: string | null
  transicion: boolean
  recreada: boolean
  archivo_path: string | null
  created_at: string
}

export interface ReferenciaUpdate {
  titulo: string
  url: string | null
  categoria: Categoria
  tipo: TipoReferencia
  notas: string | null
  transicion: boolean
}
