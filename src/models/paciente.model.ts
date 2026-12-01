export interface Paciente {
  id_paciente: number;
  dni: string;
  nombre: string;
  apellido: string;
  alergias: string;
  antecedentes: string;
  creado_por: number | null;
  creado_en: string;
  actualizado_en: string;
}

export interface CreatePacienteDto {
  dni: string;
  nombre: string;
  apellido: string;
  alergias?: string;
  antecedentes?: string;
}

export interface UpdatePacienteDto {
  dni?: string;
  nombre?: string;
  apellido?: string;
  alergias?: string;
  antecedentes?: string;
}

export interface PacienteSearchFilter {
  q?: string;
  dni?: string;
  page?: number;
  limit?: number;
}
