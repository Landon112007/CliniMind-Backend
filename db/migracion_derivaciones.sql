-- ============================================================================
-- Migración: módulo de Derivación de historias clínicas
-- Base de datos: PostgreSQL de CliniMind
-- Idempotente: puede ejecutarse varias veces sin errores.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/migracion_derivaciones.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS derivaciones (
    id_derivacion       SERIAL PRIMARY KEY,
    id_paciente         INT NOT NULL REFERENCES pacientes(id_paciente) ON UPDATE CASCADE ON DELETE CASCADE,
    id_usuario          INT NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    hospital_receptor   VARCHAR(200) NOT NULL,
    motivo              TEXT NOT NULL,
    observaciones       TEXT,
    incluir_historia    BOOLEAN NOT NULL DEFAULT TRUE,
    incluir_documentos  BOOLEAN NOT NULL DEFAULT TRUE,
    estado              VARCHAR(20) NOT NULL DEFAULT 'GENERADA',
    fecha_derivacion    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_entrega       TIMESTAMPTZ,
    creado_en           TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_derivaciones_estado CHECK (estado IN ('GENERADA', 'ENTREGADA', 'ANULADA'))
);

CREATE INDEX IF NOT EXISTS idx_derivaciones_paciente
    ON derivaciones (id_paciente, fecha_derivacion DESC);

CREATE INDEX IF NOT EXISTS idx_derivaciones_estado
    ON derivaciones (estado);
