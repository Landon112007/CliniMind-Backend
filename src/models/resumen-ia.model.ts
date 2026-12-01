export interface ResumenIA {
  id_resumen: number;
  contenido: string;
  fecha_generado: string;
  id_historia: number;
}

export interface GenerateResumenDto {
  id_historia: number;
}

export interface ChatClinicoDto {
  id_historia: number;
  pregunta: string;
}

export interface ChatClinicoRespuesta {
  id_historia: number;
  pregunta: string;
  respuesta: string;
  generado_en: string;
}
