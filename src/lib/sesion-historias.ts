import { SignJWT, jwtVerify } from "jose";
import { AppError, UnauthorizedError } from "@/lib/errors";
import type { RolUsuario } from "@/models/usuario.model";

const duracionSegundos = 2 * 60 * 60;
const roles = new Set<string>(["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

export function rolClinico(rol: string): RolUsuario | null {
  const normalizado = rol === "ADMINISTRADOR" ? "ADMIN" : rol;
  return roles.has(normalizado) ? normalizado as RolUsuario : null;
}

function claveJWT() {
  const secret = process.env.HISTORIAS_JWT_SECRET?.trim() || process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32 || secret === "cambia-esta-clave-secreta-en-produccion") {
    throw new AppError("Configura JWT_SECRET con una clave de al menos 32 caracteres.", 503, "JWT_NOT_CONFIGURED");
  }
  return new TextEncoder().encode(secret);
}

export async function firmarSesion(id: number, rol: RolUsuario) {
  const token = await new SignJWT({ rol })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + duracionSegundos)
    .sign(claveJWT());
  return { token, expires_in: duracionSegundos };
}

export async function verificarSesion(token: string) {
  const secret = claveJWT();
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"], requiredClaims: ["sub", "exp"],
    });
    const id = Number(payload.sub);
    const rol = typeof payload.rol === "string" ? rolClinico(payload.rol) : null;
    if (Number.isSafeInteger(id) && id > 0 && rol) return { id_usuario: id, correo: "", rol };
  } catch {
    throw new UnauthorizedError("La sesión para historias clínicas no es válida o expiró.");
  }
  throw new UnauthorizedError("La sesión para historias clínicas no es válida o expiró.");
}
