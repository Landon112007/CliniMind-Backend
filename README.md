# CliniMind Backend (Next.js MVC)

Backend API REST para la plataforma **CliniMind — Digitalización de Historial Clínico con Chatbot**, construido con **Next.js 16 (App Router Route Handlers)** y **TypeScript** bajo una arquitectura **MVC + Servicios/Repositorios**.

---

## Arquitectura de carpetas (`src/`)

```text
src/
├── proxy.ts                 # CORS y cabeceras de seguridad para /api/* (Next.js 16)
├── app/                     # Ruteo HTTP (solo entrada/salida hacia Controllers)
│   ├── route.ts             # GET / (info del servicio)
│   └── api/
│       ├── health/route.ts  # GET /api/health
│       └── v1/              # Endpoints REST versionados
│           ├── auth/        # login, register, me
│           ├── usuarios/    # CRUD usuarios y roles
│           ├── pacientes/   # CRUD + búsqueda por DNI/nombre
│           ├── historias/   # CRUD historias clínicas
│           ├── documentos/  # Documentos escaneados por historia
│           └── ia/          # Resumen clínico y chatbot contextual
├── config/                  # env.ts y database.ts (adaptador PostgreSQL)
├── database/                # Referencia histórica; esquema vigente en db/schema.sql
├── models/                  # M - Entidades, tipos y DTOs
├── repositories/            # Repositorios de PostgreSQL y MongoDB
├── services/                # Lógica de negocio y reglas clínicas
├── controllers/             # C - Validación de entrada, auth/roles y llamada a Services
├── views/                   # V - Serialización uniforme JSON (JsonView / ErrorView)
├── middlewares/             # auth.middleware.ts (JWT + RBAC) y error-handler.ts
└── lib/                     # Clases de error (AppError) y validadores comunes
```

---

## Flujo de una petición (MVC)

1. **`app/api/v1/.../route.ts`**: Recibe el HTTP `GET/POST/PATCH/DELETE` y lo envuelve con `withErrorHandling`.
2. **`controllers/*.controller.ts`**: Verifica autenticación (`requireAuth`), permisos por rol (`requireRoles`), valida parámetros/body y llama al servicio.
3. **`services/*.service.ts`**: Aplica reglas de negocio (unicidad de DNI/correo, existencia de relaciones, llamadas a IA, hashing).
4. **`repositories/*.repository.ts`**: Consulta PostgreSQL a través de `db.query(...)` y guarda los expedientes en MongoDB.
5. **`views/json.view.ts` / `error.view.ts`**: Devuelve la respuesta JSON estandarizada (`{ success, message, data, meta, error }`).

---

## Inicio rápido

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env.local` y configurar `DATABASE_URL`, `MONGODB_URI` y `JWT_SECRET`.
3. Crear el esquema y los datos iniciales (ver `db/README.md`):
   ```bash
   psql -U postgres -d historias_clinicas_pg -v ON_ERROR_STOP=1 -f db/schema.sql
   psql -U postgres -d historias_clinicas_pg -v ON_ERROR_STOP=1 -f db/seed.sql
   ```
4. Ejecutar en desarrollo (puerto `3001` para no chocar con el frontend en `3000`):
   ```bash
   npm run dev
   ```

### Despliegue

El repositorio incluye `Dockerfile` y `.dockerignore` para desplegar en Dokploy
(servicio en el puerto `3001`). Pasos, variables de entorno y verificación:
[`docs/DESPLIEGUE_DOKPLOY.md`](docs/DESPLIEGUE_DOKPLOY.md).

---

## Guía de trabajo por módulo para el equipo

- **Base de datos**. Prepara PostgreSQL con `db/schema.sql` y usa `db/seed.sql` para datos de desarrollo. La conexión se comparte entre repositorios.
- **Autenticación y RBAC**. El login verifica la cuenta de personal y emite la sesión que protegen `requireAuth` y `requireRoles`.
- **Pacientes / Historias / Documentos**: Ampliar filtros, paginación total (`PaginationMeta`), carga real de archivos (S3/Cloudinary/local) y pistas de auditoría (`audit_logs`).
- **Módulo IA (`src/services/ia.service.ts`)**: Conectar con la API del LLM usando `env.aiApiKey` restringiendo el prompt estrictamente al expediente del paciente.

## Expedientes y atenciones

- Configura `DATABASE_URL` para consultar la tabla `pacientes` de `historias_clinicas_pg` con un usuario de lectura sobre `pacientes`, `usuarios` y `roles`. Para la identidad de pacientes se consultan `id_paciente`, `numero_hc`, `dni`, `nombres`, `apellidos` y `fecha_nacimiento`.
- Configura `MONGODB_URI` y, si corresponde, `MONGODB_DATABASE` (por defecto `historias_clinicas_mongo`). En `historias_clinicas`, cada expediente tiene `paciente_pg_id`, `numero_hc`, `dni`, `etapa_vida`, `fecha_apertura` y un arreglo `atenciones`. Los expedientes existentes se reutilizan sin reemplazar los datos anteriores.
- `GET /api/v1/historias/formatos` devuelve el catálogo. `POST /api/v1/historias/paciente` acepta `{ "referencia": "HC-2026-000001" }` (también DNI) o `{ "paciente_pg_id": 1, "page": 2 }` para paginar las atenciones.
- `POST /api/v1/historias` recibe `paciente_pg_id`, `formato`, `version_formato` y `datos`. Envía `etapa_vida` para abrir un expediente. La cabecera opcional `Idempotency-Key` acepta un UUID v4 para reintentar la misma solicitud del paciente sin duplicarla. Las rutas por identificador operan sobre una atención, no sobre el expediente entero.
- El login acepta las contraseñas bcrypt y scrypt guardadas en PostgreSQL. Configura `JWT_SECRET` con al menos 32 caracteres y `JWT_EXPIRES_IN` para la duración de la sesión. `HISTORIAS_JWT_SECRET` es un alias compatible de la clave compartida. Para probar la API con datos ficticios, puedes activar `HISTORIAS_DEMO_TOKEN` en el backend local. Ese modo registra `id_profesional: null`.
- Desde esta carpeta, `docker build -t clinimind-backend .` construye la imagen. Para una prueba local, ejecútala con `docker run --rm -p 127.0.0.1:3001:3001 --env-file .env.local clinimind-backend`. Las dos conexiones deben ser accesibles desde el contenedor. En Docker Desktop, usa `host.docker.internal` para referirte al host.
