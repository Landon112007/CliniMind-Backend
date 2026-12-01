import type { NextRequest } from "next/server";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { RolUsuario } from "@/models/usuario.model";

export interface AuthUserContext {
  id_usuario: number;
  correo: string;
  rol: RolUsuario;
}

/**
 * Extrae y valida el usuario autenticado desde el header `Authorization: Bearer <token>`.
 *
 * TODO (Encargado de Auth/JWT):
 * Reemplazar la lectura simulada por la verificación real con `jose` o `jsonwebtoken`
 * usando `env.jwtSecret`.
 */
export async function requireAuth(request: NextRequest): Promise<AuthUserContext> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError("Token de autorización requerido (Bearer).");
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new UnauthorizedError("Token inválido o vacío.");
  }

  // Stub temporal para desarrollo mientras se integra JWT real:
  // Formato esperado de prueba: "dev-<id>-<ROL>" (ej: "dev-1-MEDICO")
  if (token.startsWith("dev-")) {
    const [, rawId, rawRol] = token.split("-");
    const id_usuario = Number(rawId) || 1;
    const rol = (rawRol as RolUsuario) || "MEDICO";
    return {
      id_usuario,
      correo: "dev@clinimind.local",
      rol,
    };
  }

  throw new UnauthorizedError(
    "Verificación JWT pendiente de implementar en src/middlewares/auth.middleware.ts."
  );
}

/**
 * Verifica que el usuario autenticado posea alguno de los roles permitidos (RBAC).
 */
export function requireRoles(
  user: AuthUserContext,
  allowedRoles: RolUsuario[]
): void {
  if (!allowedRoles.includes(user.rol)) {
    throw new ForbiddenError(
      `El rol '${user.rol}' no tiene permisos para acceder a este recurso.`
    );
  }
}
