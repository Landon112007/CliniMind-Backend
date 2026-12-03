export type ValorSimple = string | number | boolean;
export type DatosHistoria = Record<string, ValorSimple | Record<string, ValorSimple>[]>;

export interface PacienteClinico {
  paciente_pg_id: number;
  numero_hc: string;
  dni: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string | null;
}

export const etapasVida = [
  { id: "NINO", etiqueta: "Niño/a" },
  { id: "ADOLESCENTE", etiqueta: "Adolescente" },
  { id: "JOVEN", etiqueta: "Joven" },
  { id: "ADULTO", etiqueta: "Adulto/a" },
  { id: "ADULTO_MAYOR", etiqueta: "Adulto/a mayor" },
] as const;

export interface AtencionClinica {
  id_atencion: string;
  id_profesional: number | null;
  formato: string;
  version_formato: number;
  datos: DatosHistoria;
  creado_en: Date;
  actualizado_en: Date;
  huella_solicitud: string;
}

export type HistoriaClinica = Omit<AtencionClinica, "huella_solicitud"> & {
  paciente_pg_id: number;
  numero_hc: string;
};

export interface HistoriaSearchFilter {
  numero_hc?: string;
  paciente_pg_id?: number;
  formato?: string;
  page: number;
  limit: number;
}
