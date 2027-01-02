-- ============================================================================
-- CliniMind — Esquema de la base de datos relacional
-- Base de datos: historias_clinicas_pg (PostgreSQL)
-- Proyecto: Digitalización de Historial Clínico con Chatbot
-- Norma: NTS N.° 022-MINSA/DGSP-V.02 | Ley N.° 29733
-- ============================================================================
-- Este archivo es idempotente: puede ejecutarse varias veces sin errores.
--
-- 1) Crear la base (si no existe), conectado a "postgres":
--      CREATE DATABASE historias_clinicas_pg WITH ENCODING 'UTF8';
--
-- 2) Ejecutar el esquema:
--      psql -h localhost -p 5432 -U postgres -d historias_clinicas_pg \
--           -v ON_ERROR_STOP=1 -f db/schema.sql
--
-- 3) Cargar los datos iniciales:
--      psql -h localhost -p 5432 -U postgres -d historias_clinicas_pg \
--           -v ON_ERROR_STOP=1 -f db/seed.sql
-- ============================================================================

-- 1. Roles del sistema (RF01, RF12)
CREATE TABLE IF NOT EXISTS roles (
    id_rol      SERIAL PRIMARY KEY,
    nombre      VARCHAR(30) UNIQUE NOT NULL,
    descripcion TEXT,
    CONSTRAINT chk_roles_nombre CHECK (nombre IN (
        'ADMINISTRADOR',
        'MEDICO',
        'ENFERMERO',
        'DOCTOR',
        'ADMINISTRACION'
    ))
);

-- 2. Especialidades médicas (portal institucional + perfil médico)
CREATE TABLE IF NOT EXISTS especialidades (
    id_especialidad SERIAL PRIMARY KEY,
    codigo          VARCHAR(10) UNIQUE NOT NULL,
    nombre          VARCHAR(80) UNIQUE NOT NULL,
    descripcion     TEXT,
    activo          BOOLEAN DEFAULT TRUE
);

-- 3. Usuarios y personal de salud (RF01, RF12)
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario      SERIAL PRIMARY KEY,
    id_rol          INT NOT NULL REFERENCES roles(id_rol) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_especialidad INT NULL REFERENCES especialidades(id_especialidad) ON UPDATE CASCADE ON DELETE SET NULL,
    dni             CHAR(8) UNIQUE NOT NULL,
    nombres         VARCHAR(100) NOT NULL,
    apellidos       VARCHAR(100) NOT NULL,
    colegiatura     VARCHAR(20),
    username        VARCHAR(50) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    activo          BOOLEAN DEFAULT TRUE,
    creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Pacientes / filiación maestra (RF02, RF06)
CREATE TABLE IF NOT EXISTS pacientes (
    id_paciente      SERIAL PRIMARY KEY,
    numero_hc        VARCHAR(20) UNIQUE NOT NULL,
    dni              VARCHAR(15) UNIQUE NOT NULL,
    nombres          VARCHAR(100) NOT NULL,
    apellidos        VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    sexo             CHAR(1) NOT NULL CHECK (sexo IN ('M', 'F')),
    grupo_sanguineo  VARCHAR(5) CHECK (grupo_sanguineo IS NULL OR grupo_sanguineo IN ('O', 'A', 'B', 'AB')),
    factor_rh        CHAR(1) CHECK (factor_rh IS NULL OR factor_rh IN ('+', '-')),
    telefono         VARCHAR(20),
    direccion        TEXT,
    creado_en        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Documentos escaneados / historias físicas adjuntas (RF05, RF07)
CREATE TABLE IF NOT EXISTS documentos_escaneados (
    id_documento             SERIAL PRIMARY KEY,
    id_paciente              INT NOT NULL REFERENCES pacientes(id_paciente) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_usuario_subida        INT NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    titulo                   VARCHAR(150) NOT NULL,
    tipo_documento           VARCHAR(50) CHECK (tipo_documento IN ('HC_FISICA_ANTIGUA', 'LABORATORIO', 'IMAGENES', 'OTRO')),
    ruta_archivo             TEXT NOT NULL,
    formato                  VARCHAR(10) CHECK (formato IN ('PDF', 'JPG', 'PNG')),
    fecha_documento_original DATE,
    resumen_manual           TEXT,
    subido_en                TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Auditoría de accesos y trazabilidad (RF12, RNF01)
CREATE TABLE IF NOT EXISTS auditoria_accesos (
    id_auditoria BIGSERIAL PRIMARY KEY,
    id_usuario   INT NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    id_paciente  INT NULL REFERENCES pacientes(id_paciente) ON UPDATE CASCADE ON DELETE SET NULL,
    accion       VARCHAR(50) NOT NULL CHECK (accion IN (
                     'LOGIN',
                     'VER_HC',
                     'CREAR_HC',
                     'AGREGAR_ATENCION',
                     'SUBIR_DOC',
                     'EXPORTAR_PDF',
                     'CONSULTA_CHATBOT'
                 )),
    detalle      TEXT,
    ip_origen    VARCHAR(45),
    fecha_hora   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Noticias y anuncios del portal institucional
CREATE TABLE IF NOT EXISTS noticias (
    id_noticia        SERIAL PRIMARY KEY,
    id_usuario_autor  INT NOT NULL REFERENCES usuarios(id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT,
    categoria         VARCHAR(30) CHECK (categoria IN ('NOTICIA', 'ANUNCIO')),
    titulo            VARCHAR(200) NOT NULL,
    resumen           TEXT,
    contenido         TEXT NOT NULL,
    imagen_url        TEXT,
    fecha_publicacion DATE DEFAULT CURRENT_DATE,
    activo            BOOLEAN DEFAULT TRUE
);

-- ============================================================================
-- Índices (RNF02: búsqueda de pacientes en menos de 2 segundos)
-- ============================================================================
-- dni y numero_hc ya quedan indexados por sus restricciones UNIQUE.
CREATE INDEX IF NOT EXISTS idx_pacientes_apellidos_nombres ON pacientes (apellidos, nombres);
CREATE INDEX IF NOT EXISTS idx_documentos_paciente ON documentos_escaneados (id_paciente, subido_en DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario_fecha ON auditoria_accesos (id_usuario, fecha_hora DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_paciente_fecha ON auditoria_accesos (id_paciente, fecha_hora DESC);
CREATE INDEX IF NOT EXISTS idx_noticias_activas_fecha ON noticias (activo, fecha_publicacion DESC);

-- ============================================================================
-- Trigger: mantener actualizado_en al modificar un paciente
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_actualizar_timestamp_pacientes()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pacientes_actualizado_en ON pacientes;
CREATE TRIGGER trg_pacientes_actualizado_en
    BEFORE UPDATE ON pacientes
    FOR EACH ROW
    EXECUTE FUNCTION fn_actualizar_timestamp_pacientes();

-- ============================================================================
-- Derivaciones de historias clinicas (modulo de Derivacion)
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
CREATE INDEX IF NOT EXISTS idx_derivaciones_paciente ON derivaciones (id_paciente, fecha_derivacion DESC);
CREATE INDEX IF NOT EXISTS idx_derivaciones_estado ON derivaciones (estado);
