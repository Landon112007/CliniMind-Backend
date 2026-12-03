import { consultarPostgres } from "@/config/postgres-clinico";
import { AppError, NotFoundError } from "@/lib/errors";
import type { PacienteClinico } from "@/models/historia.model";

type Columna = "id_paciente" | "dni" | "numero_hc";
const consultas = {
  id_paciente: "WHERE id_paciente = $1",
  dni: "WHERE dni = $1",
  numero_hc: "WHERE numero_hc = $1",
} as const;

async function buscar(columna: Columna, valor: string | number): Promise<PacienteClinico> {
  const [paciente] = await consultarPostgres<PacienteClinico>(
    `SELECT id_paciente AS paciente_pg_id, numero_hc, dni, nombres, apellidos,
            to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento
     FROM public.pacientes ${consultas[columna]} LIMIT 1`,
    [valor],
  );
  if (!paciente) throw new NotFoundError("No se encontró un paciente con ese dato en PostgreSQL.");
  if (!paciente.numero_hc?.trim() || !paciente.dni?.trim()) {
    throw new AppError("El paciente no tiene DNI o número de historia en PostgreSQL.", 409, "PATIENT_IDENTITY_INCOMPLETE");
  }
  return paciente;
}

export const PacienteClinicoRepository = { buscar };
