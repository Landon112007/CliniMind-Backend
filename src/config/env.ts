/**
 * Configuración centralizada de variables de entorno del backend.
 * Los valores por defecto permiten arrancar en desarrollo local sin bloquear al equipo.
 */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgresql://postgres:password@localhost:5432/historias_clinicas_pg",
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-in-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  aiProvider: process.env.AI_PROVIDER ?? "gemini",
  aiApiKey: process.env.AI_API_KEY ?? "",
} as const;
