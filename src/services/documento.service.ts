import path from "node:path";
import { promises as fs } from "node:fs";
import { consultarPostgres } from "@/config/postgres-clinico";
import { AppError, NotFoundError } from "@/lib/errors";
import type {
  ArchivoSubido,
  CreateDocumentoDto,
  DocumentoEscaneado,
  TipoDocumento,
} from "@/models/documento.model";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

/** Convierte "hc/HC-000001/123-x.pdf" en ruta absoluta dentro de uploads. */
function rutaAbsoluta(relativa: string): string {
  const limpia = relativa
    .replace(/^\/?uploads[\/\\]/, "")
    .replace(/\\/g, "/");
  const abs = path.join(UPLOAD_DIR, limpia);
  if (!abs.startsWith(UPLOAD_DIR)) {
    throw new AppError("Ruta de archivo no válida", 400);
  }
  return abs;
}

export const DocumentoService = {
  async listByPaciente(idPaciente: number): Promise<DocumentoEscaneado[]> {
    return consultarPostgres<DocumentoEscaneado>(
      `SELECT id_documento, id_paciente, id_usuario_subida, titulo, tipo_documento,
              ruta_archivo, formato, fecha_documento_original, resumen_manual, subido_en
         FROM documentos_escaneados
        WHERE id_paciente = $1
        ORDER BY subido_en DESC`,
      [idPaciente],
    );
  },

  async getById(id: number): Promise<DocumentoEscaneado> {
    const [doc] = await consultarPostgres<DocumentoEscaneado>(
      `SELECT id_documento, id_paciente, id_usuario_subida, titulo, tipo_documento,
              ruta_archivo, formato, fecha_documento_original, resumen_manual, subido_en
         FROM documentos_escaneados
        WHERE id_documento = $1`,
      [id],
    );
    if (!doc) throw new NotFoundError("Documento no encontrado");
    return doc;
  },

  async register(
    dto: CreateDocumentoDto,
    archivo: ArchivoSubido,
    contenido: Buffer,
  ): Promise<DocumentoEscaneado> {
    if (!archivo.archivo) {
      throw new AppError("La ruta del archivo está vacía", 400);
    }

    const destino = rutaAbsoluta(archivo.archivo);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, contenido);

    const formato = archivo.tipo_mime.includes("pdf")
      ? "PDF"
      : archivo.tipo_mime.includes("png")
        ? "PNG"
        : "JPG";

    const rutaRelativa = `/uploads/${archivo.archivo.replace(/\\/g, "/")}`;

    try {
      const [row] = await consultarPostgres<DocumentoEscaneado>(
        `INSERT INTO documentos_escaneados
           (id_paciente, id_usuario_subida, titulo, tipo_documento,
            ruta_archivo, formato, fecha_documento_original, resumen_manual)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         RETURNING *`,
        [
          dto.id_paciente,
          dto.id_usuario_subida,
          dto.titulo,
          dto.tipo_documento ?? "OTRO",
          rutaRelativa,
          formato,
          dto.fecha_documento_original ?? null,
          dto.resumen_manual ?? null,
        ],
      );
      return row;
    } catch (error) {
      // Si falla el INSERT, no dejamos el archivo huérfano en disco.
      await fs.unlink(destino).catch(() => undefined);
      throw error;
    }
  },

  async remove(id: number): Promise<void> {
    const doc = await this.getById(id);

    await consultarPostgres(
      `DELETE FROM documentos_escaneados WHERE id_documento = $1`,
      [id],
    );

    await fs.unlink(rutaAbsoluta(doc.ruta_archivo)).catch(() => undefined);
  },
};
