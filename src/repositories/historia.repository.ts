import { db } from "@/config/database";
import { buildPartialUpdate } from "@/repositories/sql-helpers";
import type {
  CreateHistoriaClinicaDto,
  HistoriaClinica,
  HistoriaSearchFilter,
  UpdateHistoriaClinicaDto,
} from "@/models/historia.model";

export const HistoriaRepository = {
  async findAll(filter: HistoriaSearchFilter = {}): Promise<HistoriaClinica[]> {
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    if (filter.id_paciente) {
      const result = await db.query<HistoriaClinica>(
        `SELECT * FROM historias_clinicas
         WHERE id_paciente = $1
         ORDER BY fecha DESC, id_historia DESC
         LIMIT $2 OFFSET $3`,
        [filter.id_paciente, limit, offset]
      );
      return result.rows;
    }

    if (filter.codigo) {
      const result = await db.query<HistoriaClinica>(
        `SELECT * FROM historias_clinicas
         WHERE codigo ILIKE $1
         ORDER BY fecha DESC
         LIMIT $2 OFFSET $3`,
        [`%${filter.codigo.trim()}%`, limit, offset]
      );
      return result.rows;
    }

    const result = await db.query<HistoriaClinica>(
      `SELECT * FROM historias_clinicas
       ORDER BY fecha DESC, id_historia DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  },

  async findById(id: number): Promise<HistoriaClinica | null> {
    const result = await db.query<HistoriaClinica>(
      `SELECT * FROM historias_clinicas WHERE id_historia = $1 LIMIT 1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async create(
    dto: CreateHistoriaClinicaDto & { codigo: string },
    idUsuario: number
  ): Promise<HistoriaClinica> {
    const result = await db.query<HistoriaClinica>(
      `INSERT INTO historias_clinicas (codigo, fecha, diagnostico, tratamiento, id_paciente, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        dto.codigo,
        dto.fecha,
        dto.diagnostico.trim(),
        dto.tratamiento.trim(),
        dto.id_paciente,
        idUsuario,
      ]
    );
    return result.rows[0];
  },

  async update(
    id: number,
    dto: UpdateHistoriaClinicaDto
  ): Promise<HistoriaClinica | null> {
    const { setClause, values, nextIndex } = buildPartialUpdate(dto, [
      "fecha",
      "diagnostico",
      "tratamiento",
    ]);
    if (!setClause) return this.findById(id);

    const result = await db.query<HistoriaClinica>(
      `UPDATE historias_clinicas
       SET ${setClause}, actualizado_en = NOW()
       WHERE id_historia = $${nextIndex}
       RETURNING *`,
      [...values, id]
    );
    return result.rows[0] ?? null;
  },

  async remove(id: number): Promise<boolean> {
    const result = await db.query(
      `DELETE FROM historias_clinicas WHERE id_historia = $1`,
      [id]
    );
    return result.rowCount > 0;
  },
};
