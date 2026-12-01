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
├── database/                # schema.sql (DDL inicial para PostgreSQL)
├── models/                  # M - Entidades, tipos y DTOs
├── repositories/            # Acceso a datos SQL / ORM contra PostgreSQL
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
4. **`repositories/*.repository.ts`**: Ejecuta las consultas SQL hacia PostgreSQL usando `db.query(...)`.
5. **`views/json.view.ts` / `error.view.ts`**: Devuelve la respuesta JSON estandarizada (`{ success, message, data, meta, error }`).

---

## Inicio rápido

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env.local` y configurar `DATABASE_URL`, `JWT_SECRET` y `AI_API_KEY`.
3. Ejecutar en desarrollo (puerto `3001` para no chocar con el frontend en `3000`):
   ```bash
   npm run dev
   ```

---

## Guía de trabajo por módulo para el equipo

- **Base de datos (`src/config/database.ts` + `src/database/schema.sql`)**: Instalar `pg` (`npm install pg` y `npm install -D @types/pg`) o Prisma y reemplazar `PostgresPlaceholderClient` por el `Pool` real de PostgreSQL.
- **Autenticación y RBAC (`src/middlewares/auth.middleware.ts` + `src/services/auth.service.ts`)**: Integrar `bcryptjs` para contraseñas y `jose` / `jsonwebtoken` para JWT real.
- **Pacientes / Historias / Documentos**: Ampliar filtros, paginación total (`PaginationMeta`), carga real de archivos (S3/Cloudinary/local) y pistas de auditoría (`audit_logs`).
- **Módulo IA (`src/services/ia.service.ts`)**: Conectar con la API del LLM usando `env.aiApiKey` restringiendo el prompt estrictamente al expediente del paciente.
