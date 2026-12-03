import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { compare, truncates } from "bcryptjs";

const formatoScrypt = /^scrypt\$([a-f\d]{32})\$([a-f\d]{128})$/i;
const formatoBcrypt = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const longitud = 64;
const derivar = promisify(scrypt);

export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plainPassword, salt, longitud).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export async function verifyPassword(plainPassword: string, storedPassword: string): Promise<boolean> {
  const match = formatoScrypt.exec(storedPassword);
  if (match) {
    const [, salt, storedHex] = match;
    const hash = await derivar(plainPassword, salt, longitud) as Buffer;
    return timingSafeEqual(hash, Buffer.from(storedHex, "hex"));
  }
  return formatoBcrypt.test(storedPassword) && !truncates(plainPassword) &&
    await compare(plainPassword, storedPassword).catch(() => false);
}
