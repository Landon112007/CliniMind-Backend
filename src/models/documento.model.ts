export interface DocumentoEscaneado {
  id_documento: number;
  nombre_original: string;
  archivo: string;
  tipo_mime: string;
  fecha_subida: string;
  id_historia: number;
}

export interface CreateDocumentoDto {
  nombre_original: string;
  archivo: string;
  tipo_mime: string;
  id_historia: number;
}
