import type { NextRequest } from "next/server";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { verifyJwt } from "@/lib/jwt";
import type { RolUsuario } from "@/models/usuario.model";

export interface AuthUserContext {
  id_usuario: number;
  username: string;
  rol: string;
}

function normalizeRole(rawRol: string): string {
  const upper = rawRol.trim().toUpperCase();
  if (upper === "DOCTOR") return "MEDICO";
  if (upper === "ADMINISTRACION" || upper === "ADMINISTRACIÓN") return "ADMIN";
  return upper;
}

/**
 * Extrae y valida el usuario autenticado desde el header `Authorization: Bearer <token>`.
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

  const payload = verifyJwt(token);
  return {
    id_usuario: payload.sub,
    username: payload.username,
    rol: String(payload.rol),
  };
}

/**
 * Verifica que el usuario autenticado posea alguno de los roles permitidos (RBAC).
 */
export function requireRoles(
  user: AuthUserContext,
  allowedRoles: RolUsuario[]
): void {
  const normalizedUserRole = normalizeRole(user.rol);
  const normalizedAllowed = allowedRoles.map(normalizeRole);

  if (!normalizedAllowed.includes(normalizedUserRole)) {
    throw new ForbiddenError(
      `El rol '${user.rol}' no tiene permisos para acceder a este recurso.`
    );
  }
}
