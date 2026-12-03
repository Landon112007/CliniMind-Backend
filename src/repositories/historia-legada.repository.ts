import { db } from "@/config/database";

interface HistoriaLegada {
  id_historia: number;
  id_paciente: number;
  codigo: string;
  diagnostico: string;
  tratamiento: string;
}

// Documentos y resúmenes anteriores usan referencias SQL numéricas.
export const HistoriaLegadaRepository = {
  async findById(id: number): Promise<HistoriaLegada | null> {
    const result = await db.query<HistoriaLegada>(
      `SELECT id_historia, id_paciente, codigo, diagnostico, tratamiento
       FROM historias_clinicas WHERE id_historia = $1 LIMIT 1`,
      [id],
    );
    return result.rows[0] ?? null;
  },
};
