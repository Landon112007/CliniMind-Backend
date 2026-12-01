import { ErrorView } from "@/views/error.view";

/**
 * Wrapper reutilizable para Route Handlers / Controladores.
 * Centraliza el manejo de errores para evitar repetir bloques try/catch en cada ruta.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>
) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return ErrorView.fromError(error);
    }
  };
}
