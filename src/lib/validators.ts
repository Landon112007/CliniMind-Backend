import { BadRequestError } from "@/lib/errors";

/**
 * Parsea y valida un identificador numérico proveniente de parámetros de ruta.
 */
export function parsePositiveIntId(rawId: string, fieldName = "id"): number {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new BadRequestError(`El parámetro '${fieldName}' debe ser un entero positivo.`);
  }
  return parsed;
}

/**
 * Valida que los campos indicados existan y no estén vacíos en un payload JSON.
 */
export function requireFields<T extends Record<string, unknown>>(
  payload: T,
  fields: (keyof T)[]
): void {
  const missing = fields.filter((field) => {
    const value = payload[field];
    return value === undefined || value === null || String(value).trim() === "";
  });

  if (missing.length > 0) {
    throw new BadRequestError("Faltan campos obligatorios.", {
      missingFields: missing,
    });
  }
}

/**
 * Valida formato básico de correo electrónico.
 */
export function assertValidEmail(email: string): void {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    throw new BadRequestError("El formato del correo electrónico no es válido.");
  }
}

/**
 * Valida formato básico de DNI peruano (8 dígitos) o documento equivalente.
 */
export function assertValidDni(dni: string): void {
  const trimmed = dni.trim();
  if (!/^\d{8,12}$/.test(trimmed)) {
    throw new BadRequestError("El DNI debe contener entre 8 y 12 dígitos numéricos.");
  }
}

/**
 * Lee el body JSON de un Request lanzando BadRequestError si el JSON está malformado.
 */
export async function parseJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new BadRequestError("El cuerpo de la petición debe ser un JSON válido.");
  }
}
