import { BadRequestError, NotFoundError } from "@/lib/errors";
import { requireFields } from "@/lib/validators";
import { DocumentoRepository } from "@/repositories/documento.repository";
import { HistoriaLegadaRepository } from "@/repositories/historia-legada.repository";
import type {
  CreateDocumentoDto,
  DocumentoEscaneado,
} from "@/models/documento.model";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const DocumentoService = {
  async listByHistoria(idHistoria: number): Promise<DocumentoEscaneado[]> {
    return DocumentoRepository.findByHistoria(idHistoria);
  },

  async getById(id: number): Promise<DocumentoEscaneado> {
    const doc = await DocumentoRepository.findById(id);
    if (!doc) {
      throw new NotFoundError(`Documento con id ${id} no encontrado.`);
    }
    return doc;
  },

  async register(dto: CreateDocumentoDto): Promise<DocumentoEscaneado> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "nombre_original",
      "archivo",
      "tipo_mime",
      "id_historia",
    ]);

    if (!ALLOWED_MIME_TYPES.has(dto.tipo_mime)) {
      throw new BadRequestError(
        "Tipo de archivo no permitido. Solo se aceptan PDF, JPG, PNG o WEBP."
      );
    }

    const historia = await HistoriaLegadaRepository.findById(dto.id_historia);
    if (!historia) {
      throw new NotFoundError(
        `No existe la historia clínica con id ${dto.id_historia}.`
      );
    }

    return DocumentoRepository.create(dto);
  },

  async remove(id: number): Promise<void> {
    const deleted = await DocumentoRepository.remove(id);
    if (!deleted) {
      throw new NotFoundError(`Documento con id ${id} no encontrado.`);
    }
  },
};
