import { db } from "@/config/database";
import type { ResumenIA } from "@/models/resumen-ia.model";

export const ResumenIARepository = {
  async findByHistoria(idHistoria: number): Promise<ResumenIA[]> {
    const result = await db.query<ResumenIA>(
      `SELECT * FROM resumenes_ia
       WHERE id_historia = $1
       ORDER BY fecha_generado DESC`,
      [idHistoria]
    );
    return result.rows;
  },

  async create(idHistoria: number, contenido: string): Promise<ResumenIA> {
    const result = await db.query<ResumenIA>(
      `INSERT INTO resumenes_ia (id_historia, contenido)
       VALUES ($1, $2)
       RETURNING *`,
      [idHistoria, contenido]
    );
    return result.rows[0];
  },
};
