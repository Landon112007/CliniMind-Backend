# Base de datos (PostgreSQL)

Scripts para recrear la base de datos relacional del proyecto **CliniMind** en cualquier equipo.

| Archivo | Contenido |
|---|---|
| `schema.sql` | Tablas, restricciones, índices y trigger (`historias_clinicas_pg`) |
| `seed.sql` | Roles, especialidades, usuarios y datos de demostración |

## Requisitos

- PostgreSQL 14 o superior (probado con 18).
- `psql` disponible en el PATH o en `C:\Program Files\PostgreSQL\18\bin\`.

## Instalación

```bash
# 1) Crear la base de datos (conectado a la base "postgres")
psql -h localhost -p 5432 -U postgres -d postgres \
     -c "CREATE DATABASE historias_clinicas_pg WITH ENCODING 'UTF8';"

# 2) Crear las tablas
psql -h localhost -p 5432 -U postgres -d historias_clinicas_pg \
     -v ON_ERROR_STOP=1 -f db/schema.sql

# 3) Cargar los datos iniciales
psql -h localhost -p 5432 -U postgres -d historias_clinicas_pg \
     -v ON_ERROR_STOP=1 -f db/seed.sql
```

Ambos scripts son **idempotentes**: se pueden volver a ejecutar sin duplicar datos.

## Configurar el backend

Copia `.env.example` a `.env` y ajusta la cadena de conexión:

```env
DATABASE_URL=postgresql://postgres:TU_CLAVE@localhost:5432/historias_clinicas_pg
```

El archivo `.env` está en `.gitignore`; **nunca** lo subas al repositorio.

## Usuarios de demostración

| Usuario | Contraseña | Rol |
|---|---|---|
| `doctor1` | `123456` | DOCTOR |
| `admin1` | `123456` | ADMINISTRACION |
| `admin.hma` | `123456` | ADMINISTRADOR |
| `cmendoza` | `123456` | MEDICO |
| `rflores` | `123456` | ENFERMERO |

Las contraseñas están almacenadas con **scrypt** (`scrypt$<salt>$<hash>`), el mismo
algoritmo de `src/lib/password.ts`. Para generar un hash nuevo:

```ts
import { hashPassword } from "@/lib/password";
const hash = hashPassword("miClaveSegura");
```

## Relación con MongoDB

Los datos clínicos (atenciones, diagnósticos CIE-10, alergias) no viven aquí: están en
MongoDB. El vínculo entre ambas bases es el campo `numero_hc`
(ej. `HC-2026-000001`), replicado como `paciente_pg_id`, `numero_hc` y `dni`.
