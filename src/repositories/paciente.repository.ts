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
      `INSERT INTO pacientes (numero_hc, dni, nombres, apellidos, fecha_nacimiento, sexo, grupo_sanguineo, factor_rh, telefono, direccion)
   VALUES (
     (SELECT 'HC-' || EXTRACT(YEAR FROM CURRENT_DATE)::text || '-' || LPAD((COALESCE(MAX(CAST(SUBSTRING(numero_hc FROM 9) AS INTEGER)), 0) + 1)::text, 6, '0') FROM pacientes WHERE numero_hc LIKE 'HC-' || EXTRACT(YEAR FROM CURRENT_DATE)::text || '-%'),
     $1, $2, $3, $4, $5, $6, $7, $8, $9
   )
   RETURNING *`,
      [
        dto.dni.trim(),
        ((dto as any).nombre ?? (dto as any).nombres ?? "").trim(),
        ((dto as any).apellido ?? (dto as any).apellidos ?? "").trim(),
        (dto as any).fecha_nacimiento,
        (dto as any).sexo,
        (dto as any).grupo_sanguineo ?? null,
        (dto as any).factor_rh ?? null,
        (dto as any).telefono ?? null,
        (dto as any).direccion ?? null,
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
