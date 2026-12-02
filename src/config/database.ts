import { Pool } from "pg";
import { env } from "@/config/env";

/**
 * Contrato genérico de cliente SQL para desacoplar los repositorios
 * del driver concreto (`pg`).
 */
export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface DatabaseClient {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<QueryResult<T>>;
  healthCheck(): Promise<{ connected: boolean; driver: string; message: string }>;
}

class PostgresClient implements DatabaseClient {
  private readonly pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = []
  ): Promise<QueryResult<T>> {
    const result = await this.pool.query(sql, params);
    return {
      rows: result.rows as T[],
      rowCount: result.rowCount ?? result.rows.length,
    };
  }

  async healthCheck() {
    try {
      await this.pool.query("SELECT 1");
      return {
        connected: true,
        driver: "pg (PostgreSQL)",
        message: "Conexión a PostgreSQL establecida correctamente.",
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error desconocido al conectar con PostgreSQL.";
      return {
        connected: false,
        driver: "pg (PostgreSQL)",
        message,
      };
    }
  }
}

const globalForDb = globalThis as unknown as {
  clinimindDb?: DatabaseClient;
};

/**
 * Instancia singleton reutilizable entre invocaciones (evita abrir múltiples pools en hot-reload).
 */
export const db: DatabaseClient =
  globalForDb.clinimindDb ?? new PostgresClient(env.databaseUrl);

if (env.nodeEnv !== "production") {
  globalForDb.clinimindDb = db;
}
