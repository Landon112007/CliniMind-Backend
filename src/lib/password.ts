import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_PREFIX = "scrypt$";
const KEY_LENGTH = 64;

/**
 * Genera un hash seguro con scrypt y salt aleatorio (`scrypt$<saltHex>$<hashHex>`).
 */
export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(plainPassword, salt, KEY_LENGTH).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Verifica la contraseña contra un hash `scrypt$...` o, como respaldo para usuarios
 * insertados manualmente en BD durante desarrollo, contra texto plano.
 */
export function verifyPassword(plainPassword: string, storedPassword: string): boolean {
  if (storedPassword.startsWith(SCRYPT_PREFIX)) {
    const parts = storedPassword.split("$");
    if (parts.length !== 3) return false;
    const [, salt, storedHex] = parts;
    const derived = scryptSync(plainPassword, salt, KEY_LENGTH);
    const storedBuf = Buffer.from(storedHex, "hex");
    if (derived.length !== storedBuf.length) return false;
    return timingSafeEqual(derived, storedBuf);
  }

  const plainBuf = Buffer.from(plainPassword, "utf8");
  const storedBuf = Buffer.from(storedPassword, "utf8");
  if (plainBuf.length !== storedBuf.length) return false;
  return timingSafeEqual(plainBuf, storedBuf);
}
