import { db } from "@/config/database";
import { buildPartialUpdate } from "@/repositories/sql-helpers";
import type {
  CreateUsuarioDto,
  UpdateUsuarioDto,
  Usuario,
  UsuarioPublico,
} from "@/models/usuario.model";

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
  r.nombre AS rol
`;

export const UsuarioRepository = {
  async findAll(): Promise<UsuarioPublico[]> {
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS}
       FROM usuarios u
       INNER JOIN roles r ON r.id_rol = u.id_rol
       ORDER BY u.id_usuario DESC`
    );
    return result.rows;
  },

  async findById(id: number): Promise<UsuarioPublico | null> {
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS}
       FROM usuarios u
       INNER JOIN roles r ON r.id_rol = u.id_rol
       WHERE u.id_usuario = $1
       LIMIT 1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async findByUsernameWithPassword(username: string): Promise<Usuario | null> {
    const result = await db.query<Usuario>(
      `SELECT ${PUBLIC_COLUMNS}, u.password_hash
       FROM usuarios u
       INNER JOIN roles r ON r.id_rol = u.id_rol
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
        dto.colegiatura ?? null,
        dto.username.trim().toLowerCase(),
        dto.password,
      ]
    );
    const created = await this.findById(inserted.rows[0].id_usuario);
    return created!;
  },

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioPublico | null> {
    const { setClause, values, nextIndex } = buildPartialUpdate(dto, [
      "id_rol",
      "id_especialidad",
      "nombres",
      "apellidos",
      "colegiatura",
      "activo",
    ]);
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
      `DELETE FROM usuarios WHERE id_usuario = $1`,
      [id]
    );
    return result.rowCount > 0;
  },
};
