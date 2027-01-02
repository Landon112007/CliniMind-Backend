import type { DocumentoEscaneado } from "@/models/documento.model";

export const ESTADOS_DERIVACION = ["GENERADA", "ENTREGADA", "ANULADA"] as const;
export type EstadoDerivacion = (typeof ESTADOS_DERIVACION)[number];

export interface Derivacion {
  id_derivacion: number;
  id_paciente: number;
  id_usuario: number;
  hospital_receptor: string;
  motivo: string;
  observaciones: string | null;
  incluir_historia: boolean;
  incluir_documentos: boolean;
  estado: EstadoDerivacion;
  fecha_derivacion: string;
  fecha_entrega: string | null;
  creado_en: string;
}

/** Derivación con datos desnormalizados del paciente y del profesional que la registró. */
export interface DerivacionResumen extends Derivacion {
  paciente: string;
  numero_hc: string;
  dni_paciente: string;
  profesional: string;
  rol_profesional: string;
}

export interface DerivacionPaciente {
  id_paciente: number;
  numero_hc: string;
  dni: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string | null;
  sexo: string | null;
  grupo_sanguineo: string | null;
  factor_rh: string | null;
  telefono: string | null;
  direccion: string | null;
}

export interface DerivacionHistoria {
  expediente: unknown;
  atenciones: unknown[];
  tiene_mas: boolean;
}

export interface DerivacionDetalle {
  derivacion: DerivacionResumen;
  paciente: DerivacionPaciente;
  historia: DerivacionHistoria | null;
  documentos: DocumentoEscaneado[] | null;
}

export interface CreateDerivacionDto {
  id_paciente?: number;
  hospital_receptor?: string;
  motivo?: string;
  observaciones?: string | null;
  incluir_historia?: boolean;
  incluir_documentos?: boolean;
}

export interface UpdateDerivacionDto {
  estado?: string;
  hospital_receptor?: string;
  motivo?: string;
  observaciones?: string | null;
}

export interface DerivacionSearchFilter {
  id_paciente?: number;
  estado?: EstadoDerivacion;
}
