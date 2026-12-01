export interface HistoriaClinica {
  id_historia: number;
  codigo: string;
  fecha: string;
  diagnostico: string;
  tratamiento: string;
  id_paciente: number;
  id_usuario: number;
  creado_en: string;
  actualizado_en: string;
}

export interface CreateHistoriaClinicaDto {
  codigo?: string;
  fecha: string;
  diagnostico: string;
  tratamiento: string;
  id_paciente: number;
}

export interface UpdateHistoriaClinicaDto {
  fecha?: string;
  diagnostico?: string;
  tratamiento?: string;
}

export interface HistoriaSearchFilter {
  id_paciente?: number;
  codigo?: string;
  page?: number;
  limit?: number;
}
