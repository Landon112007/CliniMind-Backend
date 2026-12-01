-- ============================================================================
-- CliniMind - Esquema inicial PostgreSQL
-- Basado en el Diagrama de Clases UML y Requerimientos (RF01 - RF12)
-- ============================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(150) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL,
  rol VARCHAR(30) NOT NULL CHECK (rol IN ('ADMIN', 'MEDICO', 'ENFERMERO', 'ARCHIVO')),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pacientes (
  id_paciente SERIAL PRIMARY KEY,
  dni VARCHAR(20) NOT NULL UNIQUE,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  alergias TEXT NOT NULL DEFAULT '',
  antecedentes TEXT NOT NULL DEFAULT '',
  creado_por INTEGER REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pacientes_dni ON pacientes (dni);
CREATE INDEX IF NOT EXISTS idx_pacientes_nombre_apellido ON pacientes (apellido, nombre);

CREATE TABLE IF NOT EXISTS historias_clinicas (
  id_historia SERIAL PRIMARY KEY,
  codigo VARCHAR(30) NOT NULL UNIQUE,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  diagnostico TEXT NOT NULL,
  tratamiento TEXT NOT NULL,
  id_paciente INTEGER NOT NULL REFERENCES pacientes(id_paciente) ON DELETE CASCADE,
  id_usuario INTEGER NOT NULL REFERENCES usuarios(id_usuario) ON DELETE RESTRICT,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_historias_paciente ON historias_clinicas (id_paciente);
CREATE INDEX IF NOT EXISTS idx_historias_fecha ON historias_clinicas (fecha DESC);

CREATE TABLE IF NOT EXISTS documentos_escaneados (
  id_documento SERIAL PRIMARY KEY,
  nombre_original VARCHAR(255) NOT NULL,
  archivo VARCHAR(500) NOT NULL,
  tipo_mime VARCHAR(100) NOT NULL,
  fecha_subida TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  id_historia INTEGER NOT NULL REFERENCES historias_clinicas(id_historia) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_documentos_historia ON documentos_escaneados (id_historia);

CREATE TABLE IF NOT EXISTS resumenes_ia (
  id_resumen SERIAL PRIMARY KEY,
  contenido TEXT NOT NULL,
  fecha_generado TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  id_historia INTEGER NOT NULL REFERENCES historias_clinicas(id_historia) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resumenes_historia ON resumenes_ia (id_historia);

CREATE TABLE IF NOT EXISTS audit_logs (
  id_log SERIAL PRIMARY KEY,
  id_usuario INTEGER REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
  accion VARCHAR(80) NOT NULL,
  entidad VARCHAR(80) NOT NULL,
  id_entidad INTEGER,
  detalle JSONB,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
