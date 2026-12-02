import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";
import { UnauthorizedError } from "@/lib/errors";
import type { RolUsuario } from "@/models/usuario.model";

export interface JwtPayload {
  sub: number;
  username: string;
  rol: RolUsuario | string;
  iat: number;
  exp: number;
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, "base64");
}

/**
 * Convierte expresiones como "8h", "30m", "7d" o segundos numéricos a segundos.
 */
function parseExpiresInSeconds(value: string): number {
  const trimmed = value.trim();
  const match = /^(\d+)([smhd])?$/i.exec(trimmed);
  if (!match) return 8 * 3600;

  const amount = Number(match[1]);
  const unit = (match[2] ?? "s").toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };
  return amount * (multipliers[unit] ?? 1);
}

/**
 * Firma un token JWT HS256 usando `env.jwtSecret`.
 */
export function signJwt(
  claims: Omit<JwtPayload, "iat" | "exp">,
  expiresIn = env.jwtExpiresIn
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: JwtPayload = {
    ...claims,
    iat: now,
    exp: now + parseExpiresInSeconds(expiresIn),
  };

  const headerSegment = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadSegment = toBase64Url(JSON.stringify(payload));
  const signingInput = `${headerSegment}.${payloadSegment}`;

  const signature = createHmac("sha256", env.jwtSecret)
    .update(signingInput)
    .digest();

  return `${signingInput}.${toBase64Url(signature)}`;
}

/**
 * Verifica la firma y expiración de un token JWT HS256.
 */
export function verifyJwt(token: string): JwtPayload {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new UnauthorizedError("Token JWT con formato inválido.");
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  const signingInput = `${headerSegment}.${payloadSegment}`;

  const expectedSignature = createHmac("sha256", env.jwtSecret)
    .update(signingInput)
    .digest();
  const providedSignature = fromBase64Url(signatureSegment);

  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    throw new UnauthorizedError("Token JWT inválido.");
  }

  let payload: JwtPayload;
  try {
    payload = JSON.parse(fromBase64Url(payloadSegment).toString("utf8")) as JwtPayload;
  } catch {
    throw new UnauthorizedError("No se pudo decodificar el token JWT.");
  }

  const now = Math.floor(Date.now() / 1000);
  if (!payload.sub || !payload.rol || typeof payload.exp !== "number" || payload.exp <= now) {
    throw new UnauthorizedError("La sesión ha expirado o es inválida.");
  }

  return payload;
}
