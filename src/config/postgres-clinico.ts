import { DatabaseError } from "pg";
import { db } from "@/config/database";
import { AppError } from "@/lib/errors";

export async function consultarPostgres<T>(
  sql: string,
  params: unknown[] = [],
) {
  try {
    return (await db.query<T>(sql, params)).rows;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (
      error instanceof DatabaseError &&
      (error.code === "42P01" || error.code === "42703")
    ) {
      throw new AppError(
        "El esquema de PostgreSQL no coincide con el esperado por CliniMind.",
        503,
        "POSTGRES_SCHEMA",
      );
    }
    throw new AppError(
      "La conexión clínica a PostgreSQL no está disponible.",
      503,
      "POSTGRES_UNAVAILABLE",
    );
  }
}
