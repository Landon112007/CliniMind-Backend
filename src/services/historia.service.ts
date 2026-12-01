import { NotFoundError } from "@/lib/errors";
import { requireFields } from "@/lib/validators";
import { HistoriaRepository } from "@/repositories/historia.repository";
import { PacienteRepository } from "@/repositories/paciente.repository";
import type {
  CreateHistoriaClinicaDto,
  HistoriaClinica,
  HistoriaSearchFilter,
  UpdateHistoriaClinicaDto,
} from "@/models/historia.model";

export const HistoriaService = {
  async list(filter: HistoriaSearchFilter): Promise<HistoriaClinica[]> {
    return HistoriaRepository.findAll(filter);
  },

  async getById(id: number): Promise<HistoriaClinica> {
    const historia = await HistoriaRepository.findById(id);
    if (!historia) {
      throw new NotFoundError(`Historia clínica con id ${id} no encontrada.`);
    }
    return historia;
  },

  async create(
    dto: CreateHistoriaClinicaDto,
    idUsuario: number
  ): Promise<HistoriaClinica> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "fecha",
      "diagnostico",
      "tratamiento",
      "id_paciente",
    ]);

    const paciente = await PacienteRepository.findById(dto.id_paciente);
    if (!paciente) {
      throw new NotFoundError(
        `No existe el paciente con id ${dto.id_paciente}.`
      );
    }

    const codigo =
      dto.codigo?.trim() ||
      `HC-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

    return HistoriaRepository.create({ ...dto, codigo }, idUsuario);
  },

  async update(
    id: number,
    dto: UpdateHistoriaClinicaDto
  ): Promise<HistoriaClinica> {
    const updated = await HistoriaRepository.update(id, dto);
    if (!updated) {
      throw new NotFoundError(`Historia clínica con id ${id} no encontrada.`);
    }
    return updated;
  },

  async remove(id: number): Promise<void> {
    const deleted = await HistoriaRepository.remove(id);
    if (!deleted) {
      throw new NotFoundError(`Historia clínica con id ${id} no encontrada.`);
    }
  },
};
