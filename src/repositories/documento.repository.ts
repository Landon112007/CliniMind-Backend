import { db } from "@/config/database";
import type {
  CreateDocumentoDto,
  DocumentoEscaneado,
} from "@/models/documento.model";

export const DocumentoRepository = {
  async findByHistoria(idHistoria: number): Promise<DocumentoEscaneado[]> {
    const result = await db.query<DocumentoEscaneado>(
      `SELECT * FROM documentos_escaneados
       WHERE id_historia = $1
       ORDER BY fecha_subida DESC`,
      [idHistoria]
    );
    return result.rows;
  },

  async findById(id: number): Promise<DocumentoEscaneado | null> {
    const result = await db.query<DocumentoEscaneado>(
      `SELECT * FROM documentos_escaneados WHERE id_documento = $1 LIMIT 1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async create(dto: CreateDocumentoDto): Promise<DocumentoEscaneado> {
    const result = await db.query<DocumentoEscaneado>(
      `INSERT INTO documentos_escaneados (nombre_original, archivo, tipo_mime, id_historia)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [dto.nombre_original, dto.archivo, dto.tipo_mime, dto.id_historia]
    );
    return result.rows[0];
  },

  async remove(id: number): Promise<boolean> {
    const result = await db.query(
      `DELETE FROM documentos_escaneados WHERE id_documento = $1`,
      [id]
    );
    return result.rowCount > 0;
  },
};
