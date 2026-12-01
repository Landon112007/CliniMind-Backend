/**
 * Metadatos estándar de paginación para listados.
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Formato estándar de respuesta JSON devuelto por la capa View.
 */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  meta?: PaginationMeta;
  error?: {
    code: string;
    details?: unknown;
  };
}
