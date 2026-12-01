import { env } from "@/config/env";

/**
 * Contrato genérico de cliente SQL para desacoplar los repositorios
 * del driver concreto (ej. `pg`, `postgres` o Prisma `$queryRaw`).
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

/**
 * Placeholder inicial de conexión a PostgreSQL.
 *
 * TODO (Encargado de BD):
 * 1. Instalar el driver elegido: `npm install pg` y `npm install -D @types/pg`
 *    (o configurar Prisma ORM con `npx prisma init`).
 * 2. Reemplazar esta implementación por el `Pool` real de `pg` usando `env.databaseUrl`.
 */
class PostgresPlaceholderClient implements DatabaseClient {
  private readonly connectionString = env.databaseUrl;

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = []
  ): Promise<QueryResult<T>> {
    void sql;
    void params;
    throw new Error(
      `Base de datos PostgreSQL aún no conectada (${this.maskUrl(this.connectionString)}). Configura el driver en src/config/database.ts.`
    );
  }

  async healthCheck() {
    return {
      connected: false,
      driver: "postgresql (pendiente de conectar)",
      message:
        "Estructura lista. Instala `pg` o `prisma` y conecta DATABASE_URL en src/config/database.ts.",
    };
  }

  private maskUrl(url: string): string {
    return url.replace(/:\/\/([^:]+):([^@]+)@/, "://$1:***@");
  }
}

const globalForDb = globalThis as unknown as {
  clinimindDb?: DatabaseClient;
};

/**
 * Instancia singleton reutilizable entre invocaciones (evita abrir múltiples pools en hot-reload).
 */
export const db: DatabaseClient =
  globalForDb.clinimindDb ?? new PostgresPlaceholderClient();

if (env.nodeEnv !== "production") {
  globalForDb.clinimindDb = db;
}
