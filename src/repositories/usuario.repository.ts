import { db } from "@/config/database";
import { buildPartialUpdate } from "@/repositories/sql-helpers";
import type {
  CatalogosPersonalSalud,
  CreateUsuarioDto,
  EspecialidadCatalogo,
  PersonalSaludFilter,
  RolCatalogo,
  UpdateUsuarioDto,
  Usuario,
  UsuarioPublico,
} from "@/models/usuario.model";

type UpdateUsuarioRow = Omit<UpdateUsuarioDto, "password"> & {
  password_hash?: string;
};

const PUBLIC_COLUMNS = `
  u.id_usuario,
  u.id_rol,
  u.id_especialidad,
  u.dni,
  u.nombres,
  u.apellidos,
  u.colegiatura,
  u.username,
  u.activo,
  u.creado_en,
  r.nombre AS rol,
  e.nombre AS especialidad
`;

const JOINS = `
  JOIN roles r ON r.id_rol = u.id_rol
  LEFT JOIN especialidades e ON e.id_especialidad = u.id_especialidad
`;

export const UsuarioRepository = {
  async findAll(filter: PersonalSaludFilter = {}): Promise<UsuarioPublico[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    const add = (sql: (index: number) => string, value: unknown) => {
      values.push(value);
      conditions.push(sql(values.length));
    };

    if (filter.q?.trim()) {
      add(
        (i) => `(u.nombres || ' ' || u.apellidos ILIKE $${i} OR u.dni ILIKE $${i} OR u.username ILIKE $${i} OR COALESCE(u.colegiatura, '') ILIKE $${i})`,
        `%${filter.q.trim()}%`
      );
    }
    if (filter.rol?.trim()) {
      add((i) => `UPPER(r.nombre) = UPPER($${i})`, filter.rol.trim());
    }
    if (filter.id_especialidad !== undefined) {
      add((i) => `u.id_especialidad = $${i}`, filter.id_especialidad);
    }
    if (filter.activo !== undefined) {
      add((i) => `u.activo = $${i}`, filter.activo);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS}
       FROM usuarios u
       ${JOINS}
       ${where}
       ORDER BY u.apellidos ASC, u.nombres ASC`,
      values
    );
    return result.rows;
  },

  async findById(id: number): Promise<UsuarioPublico | null> {
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS}
       FROM usuarios u
       ${JOINS}
       WHERE u.id_usuario = $1
       LIMIT 1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async findByDni(dni: string): Promise<UsuarioPublico | null> {
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS}
       FROM usuarios u
       ${JOINS}
       WHERE u.dni = $1
       LIMIT 1`,
      [dni.trim()]
    );
    return result.rows[0] ?? null;
  },

  async findByUsernameWithPassword(username: string): Promise<Usuario | null> {
    const result = await db.query<Usuario>(
      `SELECT ${PUBLIC_COLUMNS}, u.password_hash
       FROM usuarios u
       ${JOINS}
       WHERE LOWER(u.username) = LOWER($1)
       LIMIT 1`,
      [username.trim()]
    );
    return result.rows[0] ?? null;
  },

  async create(dto: CreateUsuarioDto): Promise<UsuarioPublico> {
    const inserted = await db.query<{ id_usuario: number }>(
      `INSERT INTO usuarios (id_rol, id_especialidad, dni, nombres, apellidos, colegiatura, username, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id_usuario`,
      [
        dto.id_rol,
        dto.id_especialidad ?? null,
        dto.dni.trim(),
        dto.nombres.trim(),
        dto.apellidos.trim(),
        dto.colegiatura?.trim() || null,
        dto.username.trim().toLowerCase(),
        dto.password,
      ]
    );
    const created = await this.findById(inserted.rows[0].id_usuario);
    return created!;
  },

  async update(id: number, dto: UpdateUsuarioRow): Promise<UsuarioPublico | null> {
    const { setClause, values, nextIndex } = buildPartialUpdate(dto, [
      "id_rol",
      "id_especialidad",
      "dni",
      "nombres",
      "apellidos",
      "colegiatura",
      "username",
      "password_hash",
      "activo",
    ] as const);
    if (!setClause) return this.findById(id);

    await db.query(
      `UPDATE usuarios
       SET ${setClause}
       WHERE id_usuario = $${nextIndex}`,
      [...values, id]
    );
    return this.findById(id);
  },

  async remove(id: number): Promise<boolean> {
    const result = await db.query(
      `UPDATE usuarios SET activo = FALSE WHERE id_usuario = $1`,
      [id]
    );
    return result.rowCount > 0;
  },

  async catalogos(): Promise<CatalogosPersonalSalud> {
    const [roles, especialidades] = await Promise.all([
      db.query<RolCatalogo>(
        `SELECT id_rol, nombre, descripcion FROM roles ORDER BY id_rol ASC`
      ),
      db.query<EspecialidadCatalogo>(
        `SELECT id_especialidad, codigo, nombre
         FROM especialidades
         WHERE activo = TRUE
         ORDER BY nombre ASC`
      ),
    ]);
    return { roles: roles.rows, especialidades: especialidades.rows };
  },
};
