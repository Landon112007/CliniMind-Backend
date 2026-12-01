import { db } from "@/config/database";
import { buildPartialUpdate } from "@/repositories/sql-helpers";
import type {
  CreateUsuarioDto,
  UpdateUsuarioDto,
  Usuario,
  UsuarioPublico,
} from "@/models/usuario.model";

const PUBLIC_COLUMNS =
  "id_usuario, nombre, correo, rol, activo, creado_en, actualizado_en";

export const UsuarioRepository = {
  async findAll(): Promise<UsuarioPublico[]> {
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS} FROM usuarios ORDER BY id_usuario DESC`
    );
    return result.rows;
  },

  async findById(id: number): Promise<UsuarioPublico | null> {
    const result = await db.query<UsuarioPublico>(
      `SELECT ${PUBLIC_COLUMNS} FROM usuarios WHERE id_usuario = $1 LIMIT 1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async findByEmailWithPassword(correo: string): Promise<Usuario | null> {
    const result = await db.query<Usuario>(
      `SELECT * FROM usuarios WHERE LOWER(correo) = LOWER($1) LIMIT 1`,
      [correo.trim()]
    );
    return result.rows[0] ?? null;
  },

  async create(dto: CreateUsuarioDto): Promise<UsuarioPublico> {
    const result = await db.query<UsuarioPublico>(
      `INSERT INTO usuarios (nombre, correo, contrasena, rol)
       VALUES ($1, $2, $3, $4)
       RETURNING ${PUBLIC_COLUMNS}`,
      [dto.nombre.trim(), dto.correo.trim().toLowerCase(), dto.contrasena, dto.rol]
    );
    return result.rows[0];
  },

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioPublico | null> {
    const { setClause, values, nextIndex } = buildPartialUpdate(dto, [
      "nombre",
      "correo",
      "rol",
      "activo",
    ]);
    if (!setClause) return this.findById(id);

    const result = await db.query<UsuarioPublico>(
      `UPDATE usuarios
       SET ${setClause}, actualizado_en = NOW()
       WHERE id_usuario = $${nextIndex}
       RETURNING ${PUBLIC_COLUMNS}`,
      [...values, id]
    );
    return result.rows[0] ?? null;
  },

  async remove(id: number): Promise<boolean> {
    const result = await db.query(
      `DELETE FROM usuarios WHERE id_usuario = $1`,
      [id]
    );
    return result.rowCount > 0;
  },
};
