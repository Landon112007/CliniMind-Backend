import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { normalizeRole, verifyJwt } from "@/lib/jwt";
import type { RolUsuario } from "@/models/usuario.model";

export interface AuthUserContext {
  id_usuario: number;
  username: string;
  rol: string;
}

export async function requireAuth(request: Request): Promise<AuthUserContext> {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw new UnauthorizedError("Inicia sesión para acceder al sistema clínico.");
  const payload = await verifyJwt(token);
  return { id_usuario: payload.sub, username: payload.username, rol: payload.rol };
}

export function requireRoles(user: AuthUserContext, allowedRoles: RolUsuario[]): void {
  if (!allowedRoles.some((rol) => normalizeRole(rol) === normalizeRole(user.rol))) {
    throw new ForbiddenError(`El rol '${user.rol}' no tiene permisos para acceder a este recurso.`);
  }
}
