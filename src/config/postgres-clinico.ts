import { DatabaseError, Pool, type QueryResultRow } from "pg";
import { AppError } from "@/lib/errors";

const runtime = globalThis as typeof globalThis & { clinimindPacientesPool?: Pool };

function conectar(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new AppError("Configura DATABASE_URL para usar el sistema clínico.", 503, "POSTGRES_NOT_CONFIGURED");
  }
  if (!runtime.clinimindPacientesPool) {
    runtime.clinimindPacientesPool = new Pool({
      connectionString, max: 5, connectionTimeoutMillis: 4000, statement_timeout: 4500,
    });
    runtime.clinimindPacientesPool.on("error", () => console.error("Se perdió una conexión inactiva a PostgreSQL."));
  }
  return runtime.clinimindPacientesPool;
}

export async function consultarPostgres<T extends QueryResultRow>(sql: string, params: (string | number)[]) {
  const pool = conectar();
  try {
    return (await pool.query<T>(sql, params)).rows;
  } catch (error) {
    if (error instanceof DatabaseError && (error.code === "42P01" || error.code === "42703")) {
      throw new AppError("El esquema de PostgreSQL no coincide con el esperado por CliniMind.", 503, "POSTGRES_SCHEMA");
    }
    throw new AppError("La conexión clínica a PostgreSQL no está disponible.", 503, "POSTGRES_UNAVAILABLE");
  }
}
