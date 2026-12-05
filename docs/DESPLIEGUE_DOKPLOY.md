# Despliegue en Dokploy (VPS)

Arquitectura real del sistema: **cuatro servicios** en el mismo proyecto de Dokploy.

```
Navegador
   │  https://clinimind.TU-DOMINIO
   ▼
frontend (Next.js :3000)   ← cookie httpOnly `clinimind_sesion`
   │  rutas /api/sesion, /api/pacientes, /api/historias (proxy)
   │  CLINIMIND_BACKEND_URL
   ▼
backend (Next.js :3001)
   ├── PostgreSQL :5432  (usuarios, pacientes, roles, auditoría, noticias)
   └── MongoDB :27017    (historias clínicas)
```

El navegador **nunca** llama al backend directamente: llama al frontend, y el
servidor de Next.js reenvía la petición al backend por la red interna. Por eso el
backend no necesita dominio público y `NEXT_PUBLIC_API_URL` no se usa en producción.

---

## 1. PostgreSQL

Servicio *Database → PostgreSQL*.

- Base de datos: `historias_clinicas_pg`
- Encoding: `UTF8`
- **No** publiques el puerto `5432` a Internet: Dokploy conecta por red interna.

Inicializar el esquema desde los scripts de `db/` (en el repo del backend). Dos formas:

**a) pgAdmin** (la más simple): conéctate a `historias_clinicas_pg` en la VPS y pega
el contenido de `db/schema.sql` en el *Query Tool*; después el de `db/seed.sql`.

**b)** Desde tu equipo, con `psql` y el repo clonado:

```bash
psql -h TU_HOST -p 5432 -U postgres -d historias_clinicas_pg -v ON_ERROR_STOP=1 -f db/schema.sql
psql -h TU_HOST -p 5432 -U postgres -d historias_clinicas_pg -v ON_ERROR_STOP=1 -f db/seed.sql
```

> Los scripts **no** están dentro del contenedor de Postgres: `-f /app/db/schema.sql`
> desde su terminal falla. Usa la opción (a) o (b).

`db/schema.sql` es idempotente. `db/seed.sql` inserta datos de demostración: si la
base ya tiene datos reales, **no** lo ejecutes.

---

## 2. MongoDB

Servicio *Database → MongoDB*.

- Base de datos: `historias_clinicas_mongo`
- Colección: `historias_clinicas` (la crea el backend al guardar la primera historia)
- **No** publiques el puerto `27017`.

Si el backend arranca sin `MONGODB_URI`, el login funciona pero **Historia clínica**
responde `503` con el mensaje "MongoDB de historias clínicas todavía no está configurado".

---

## 3. Backend (`CliniMind-Backend`)

- Build: **Dockerfile** (incluido en la raíz del repo).
- Puerto del contenedor: `3001`.
- Variables de entorno (runtime):

```env
NODE_ENV=production
PORT=3001

DATABASE_URL=postgresql://postgres:TU_CLAVE@postgres:5432/historias_clinicas_pg
MONGODB_URI=mongodb://mongo:27017
MONGODB_DATABASE=historias_clinicas_mongo

JWT_SECRET=una-cadena-larga-y-aleatoria
JWT_EXPIRES_IN=8h

CORS_ORIGIN=https://clinimind.TU-DOMINIO
```

> `postgres` y `mongo` son los **nombres de los servicios** en Dokploy. Si los
> llamaste distinto, usa esos nombres en las URLs. `localhost` no funciona entre
> contenedores.

Comprobar el estado del backend desde otro contenedor de la red interna:

```bash
curl http://backend:3001/api/health
```

Debe devolver `"database": { "connected": true }`.

---

## 4. Frontend (`CliniMind-Frontend`)

- Build: **Dockerfile** (incluido en la raíz del repo).
- Puerto del contenedor: `3000`.
- Dominio: `clinimind.TU-DOMINIO`.
- Variable de entorno (runtime, **no** build arg):

```env
CLINIMIND_BACKEND_URL=http://backend:3001
```

Es la única variable que necesita el frontend en producción. Si falta, el valor por
defecto es `http://127.0.0.1:3001`, que dentro del contenedor del frontend no existe:
el login responde `503`.

---

## 5. Diagnóstico: mensajes exactos

| Mensaje que ves | Código | Causa | Solución |
|---|---|---|---|
| `Origen de la solicitud inválido.` | 403 | La petición no trae cabecera `Origin`, o el `Host` que ve Next.js no coincide con el dominio (proxy mal configurado) | Abrir la web desde el dominio correcto (`https://`), sin mezclar `http`, `www` o IP |
| `Usuario o contraseña incorrectos.` | 401 | El usuario no existe, está inactivo, su rol no es clínico o su `password_hash` no se puede verificar | Ejecutar `db/reparar_usuarios.sql` (repara roles y hashes; ver `db/README.md`) |
| `El servicio de historias clínicas no respondió.` | 503 | `CLINIMIND_BACKEND_URL` mal definida o backend caído | Revisar la variable y los logs del backend |
| `MongoDB de historias clínicas todavía no está configurado.` | 503 | Falta `MONGODB_URI` | Añadir la variable y redeploy |
| `404` en `/api/sesion` | 404 | Está desplegada otra versión del frontend (sin las rutas proxy) | Redeploy desde `main` |

El hash de contraseña debe ser `scrypt$<salt>$<hash>` o un bcrypt real. Un hash
bcrypt de relleno no valida con ninguna contraseña: hay que reemplazarlo con
`UPDATE usuarios SET password_hash = ...`.

---

## 6. Verificación

```bash
curl -i -X POST https://clinimind.TU-DOMINIO/api/sesion \
  -H "Content-Type: application/json" \
  -H "Origin: https://clinimind.TU-DOMINIO" \
  -d '{"username":"doctor1","contrasena":"123456"}'
```

| Caso | Resultado esperado |
|---|---|
| Credenciales correctas | `200` + `Set-Cookie: clinimind_sesion=...` |
| Contraseña incorrecta | `401` |
| Sin cabecera `Origin` | `403` |
| Backend inalcanzable | `503` |

Después, en el navegador: iniciar sesión con `doctor1` / `123456` y comprobar que
aparece el panel de doctor.

---

## 7. Credenciales de demostración

| Usuario | Contraseña | Rol |
|---|---|---|
| `doctor1` | `123456` | DOCTOR |
| `admin1` | `123456` | ADMINISTRACION |
| `admin.hma` | `123456` | ADMINISTRADOR |
| `cmendoza` | `123456` | MEDICO |
| `mvargas` | `123456` | MEDICO |
| `jrojas` | `123456` | MEDICO |
| `rflores` | `123456` | ENFERMERO |
