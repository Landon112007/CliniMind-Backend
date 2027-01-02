import { consultarPostgres } from "@/config/postgres-clinico";
import type {
  DerivacionResumen,
  DerivacionSearchFilter,
  EstadoDerivacion,
} from "@/models/derivacion.model";

type CreateDerivacionRow = {
  id_paciente: number;
  id_usuario: number;
  hospital_receptor: string;
  motivo: string;
  observaciones: string | null;
  incluir_historia: boolean;
  incluir_documentos: boolean;
};

type UpdateDerivacionRow = {
  hospital_receptor?: string;
  motivo?: string;
  observaciones?: string | null;
  estado?: EstadoDerivacion;
  fecha_entrega?: Date | null;
};

const COLUMNS = `
  d.id_derivacion,
  d.id_paciente,
  d.id_usuario,
  d.hospital_receptor,
  d.motivo,
  d.observaciones,
  d.incluir_historia,
  d.incluir_documentos,
  d.estado,
  d.fecha_derivacion,
  d.fecha_entrega,
  d.creado_en,
  (p.nombres || ' ' || p.apellidos) AS paciente,
  p.numero_hc,
  p.dni AS dni_paciente,
  (u.nombres || ' ' || u.apellidos) AS profesional,
  r.nombre AS rol_profesional
`;

const JOINS = `
  FROM derivaciones d
  INNER JOIN pacientes p ON p.id_paciente = d.id_paciente
  INNER JOIN usuarios u ON u.id_usuario = d.id_usuario
  INNER JOIN roles r ON r.id_rol = u.id_rol
`;

export const DerivacionRepository = {
  async findAll(filter: DerivacionSearchFilter = {}): Promise<DerivacionResumen[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filter.id_paciente !== undefined) {
      values.push(filter.id_paciente);
      conditions.push(`d.id_paciente = $${values.length}`);
    }
    if (filter.estado !== undefined) {
      values.push(filter.estado);
      conditions.push(`d.estado = $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    return consultarPostgres<DerivacionResumen>(
      `SELECT ${COLUMNS}
       ${JOINS}
       ${where}
       ORDER BY d.fecha_derivacion DESC, d.id_derivacion DESC`,
      values
    );
  },

  async findById(id: number): Promise<DerivacionResumen | null> {
    const rows = await consultarPostgres<DerivacionResumen>(
      `SELECT ${COLUMNS}
       ${JOINS}
       WHERE d.id_derivacion = $1
       LIMIT 1`,
      [id]
    );
    return rows[0] ?? null;
  },

  async create(dto: CreateDerivacionRow): Promise<DerivacionResumen> {
    const rows = await consultarPostgres<{ id_derivacion: number }>(
      `INSERT INTO derivaciones
         (id_paciente, id_usuario, hospital_receptor, motivo, observaciones, incluir_historia, incluir_documentos)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id_derivacion`,
      [
        dto.id_paciente,
        dto.id_usuario,
        dto.hospital_receptor,
        dto.motivo,
        dto.observaciones,
        dto.incluir_historia,
        dto.incluir_documentos,
      ]
    );
    const created = await this.findById(rows[0].id_derivacion);
    return created!;
  },

  async update(id: number, dto: UpdateDerivacionRow): Promise<DerivacionResumen | null> {
    const assignments: string[] = [];
    const values: unknown[] = [];
    const add = (column: string, value: unknown) => {
      values.push(value);
      assignments.push(`${column} = $${values.length}`);
    };

    if (dto.hospital_receptor !== undefined) add("hospital_receptor", dto.hospital_receptor);
    if (dto.motivo !== undefined) add("motivo", dto.motivo);
    if (dto.observaciones !== undefined) add("observaciones", dto.observaciones);
    if (dto.estado !== undefined) add("estado", dto.estado);
    if (dto.fecha_entrega !== undefined) add("fecha_entrega", dto.fecha_entrega);

    if (assignments.length > 0) {
      values.push(id);
      await consultarPostgres(
        `UPDATE derivaciones SET ${assignments.join(", ")} WHERE id_derivacion = $${values.length}`,
        values
      );
    }
    return this.findById(id);
  },
};
