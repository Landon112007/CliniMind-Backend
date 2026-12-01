import { db } from "@/config/database";
import { buildPartialUpdate } from "@/repositories/sql-helpers";
import type {
  CreatePacienteDto,
  Paciente,
  PacienteSearchFilter,
  UpdatePacienteDto,
} from "@/models/paciente.model";

export const PacienteRepository = {
  async findAll(filter: PacienteSearchFilter = {}): Promise<Paciente[]> {
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    if (filter.dni) {
      const result = await db.query<Paciente>(
        `SELECT * FROM pacientes WHERE dni = $1 LIMIT $2 OFFSET $3`,
        [filter.dni.trim(), limit, offset]
      );
      return result.rows;
    }

    if (filter.q) {
      const pattern = `%${filter.q.trim()}%`;
      const result = await db.query<Paciente>(
        `SELECT * FROM pacientes
         WHERE dni ILIKE $1 OR nombre ILIKE $1 OR apellido ILIKE $1
         ORDER BY apellido ASC, nombre ASC
         LIMIT $2 OFFSET $3`,
        [pattern, limit, offset]
      );
      return result.rows;
    }

    const result = await db.query<Paciente>(
      `SELECT * FROM pacientes ORDER BY id_paciente DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  },

  async findById(id: number): Promise<Paciente | null> {
    const result = await db.query<Paciente>(
      `SELECT * FROM pacientes WHERE id_paciente = $1 LIMIT 1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async findByDni(dni: string): Promise<Paciente | null> {
    const result = await db.query<Paciente>(
      `SELECT * FROM pacientes WHERE dni = $1 LIMIT 1`,
      [dni.trim()]
    );
    return result.rows[0] ?? null;
  },

  async create(
    dto: CreatePacienteDto,
    creadoPor: number | null
  ): Promise<Paciente> {
    const result = await db.query<Paciente>(
      `INSERT INTO pacientes (dni, nombre, apellido, alergias, antecedentes, creado_por)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        dto.dni.trim(),
        dto.nombre.trim(),
        dto.apellido.trim(),
        dto.alergias ?? "",
        dto.antecedentes ?? "",
        creadoPor,
      ]
    );
    return result.rows[0];
  },

  async update(id: number, dto: UpdatePacienteDto): Promise<Paciente | null> {
    const { setClause, values, nextIndex } = buildPartialUpdate(dto, [
      "dni",
      "nombre",
      "apellido",
      "alergias",
      "antecedentes",
    ]);
    if (!setClause) return this.findById(id);

    const result = await db.query<Paciente>(
      `UPDATE pacientes
       SET ${setClause}, actualizado_en = NOW()
       WHERE id_paciente = $${nextIndex}
       RETURNING *`,
      [...values, id]
    );
    return result.rows[0] ?? null;
  },

  async remove(id: number): Promise<boolean> {
    const result = await db.query(
      `DELETE FROM pacientes WHERE id_paciente = $1`,
      [id]
    );
    return result.rowCount > 0;
  },
};
