export type TipoDocumento = "HC_FISICA_ANTIGUA" | "LABORATORIO" | "IMAGENES" | "OTRO";
export type FormatoDocumento = "PDF" | "JPG" | "PNG";

export type CreateDocumentoDto = {
  id_paciente: number;
  id_usuario_subida: number;
  titulo: string;
  tipo_documento?: TipoDocumento;
  fecha_documento_original?: string | null;
  resumen_manual?: string | null;
};

export type ArchivoSubido = {
  nombre_original: string;
  archivo: string;
  tipo_mime: string;
  tamano: number;
};

export type DocumentoEscaneado = {
  id_documento: number;
  id_paciente: number;
  id_usuario_subida: number;
  titulo: string;
  tipo_documento: TipoDocumento | null;
  ruta_archivo: string;
  formato: FormatoDocumento | null;
  fecha_documento_original: string | null;
  resumen_manual: string | null;
  subido_en: string;
};

