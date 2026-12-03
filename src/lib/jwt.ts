import { SignJWT, jwtVerify } from "jose";
import { env } from "@/config/env";
import { AppError, UnauthorizedError } from "@/lib/errors";
import type { RolUsuario } from "@/models/usuario.model";

const roles = new Set<string>(["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);
const unidades: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

export function normalizeRole(raw: string): string {
  const rol = raw.trim().toUpperCase();
  if (rol === "DOCTOR") return "MEDICO";
  if (["ADMINISTRADOR", "ADMINISTRACION", "ADMINISTRACIÓN"].includes(rol)) return "ADMIN";
  return rol;
}

export function rolClinico(raw: string): RolUsuario | null {
  const rol = normalizeRole(raw);
  return roles.has(rol) ? rol as RolUsuario : null;
}

function claveJWT() {
  const secret = process.env.HISTORIAS_JWT_SECRET?.trim() || env.jwtSecret.trim();
  if (!secret || secret.length < 32 || secret === "cambia-esta-clave-secreta-en-produccion") {
    throw new AppError("Configura JWT_SECRET con una clave de al menos 32 caracteres.", 503, "JWT_NOT_CONFIGURED");
  }
  return new TextEncoder().encode(secret);
}

function duracionSesion(): number {
  const match = /^(\d+)([smhd])?$/i.exec(env.jwtExpiresIn.trim());
  if (!match) return 8 * 3600;
  const segundos = Number(match[1]) * unidades[(match[2] ?? "s").toLowerCase()];
  return Number.isSafeInteger(segundos) && segundos > 0 ? segundos : 8 * 3600;
}

export async function signJwt(claims: { sub: number; username: string; rol: RolUsuario }) {
  const expires_in = duracionSesion();
  const token = await new SignJWT({ rol: claims.rol, username: claims.username })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(String(claims.sub))
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expires_in)
    .sign(claveJWT());
  return { token, expires_in };
}

export async function verifyJwt(token: string) {
  const secret = claveJWT();
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"], requiredClaims: ["sub", "exp"],
    });
    const sub: unknown = payload.sub;
    const id = typeof sub === "number" || typeof sub === "string" ? Number(sub) : NaN;
    const rol = typeof payload.rol === "string" ? rolClinico(payload.rol) : null;
    if (Number.isSafeInteger(id) && id > 0 && rol) {
      return { sub: id, username: typeof payload.username === "string" ? payload.username : "", rol };
    }
  } catch {
    throw new UnauthorizedError("La sesión ha expirado o es inválida.");
  }
  throw new UnauthorizedError("La sesión ha expirado o es inválida.");
}
