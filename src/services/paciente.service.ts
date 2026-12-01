import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertValidDni, requireFields } from "@/lib/validators";
import { PacienteRepository } from "@/repositories/paciente.repository";
import type {
  CreatePacienteDto,
  Paciente,
  PacienteSearchFilter,
  UpdatePacienteDto,
} from "@/models/paciente.model";

export const PacienteService = {
  async list(filter: PacienteSearchFilter): Promise<Paciente[]> {
    return PacienteRepository.findAll(filter);
  },

  async getById(id: number): Promise<Paciente> {
    const paciente = await PacienteRepository.findById(id);
    if (!paciente) {
      throw new NotFoundError(`Paciente con id ${id} no encontrado.`);
    }
    return paciente;
  },

  async create(
    dto: CreatePacienteDto,
    idUsuario: number
  ): Promise<Paciente> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "dni",
      "nombre",
      "apellido",
    ]);
    assertValidDni(dto.dni);

    const existing = await PacienteRepository.findByDni(dto.dni);
    if (existing) {
      throw new ConflictError(`Ya existe un paciente con DNI ${dto.dni}.`);
    }

    return PacienteRepository.create(dto, idUsuario);
  },

  async update(id: number, dto: UpdatePacienteDto): Promise<Paciente> {
    if (dto.dni) {
      assertValidDni(dto.dni);
    }

    const updated = await PacienteRepository.update(id, dto);
    if (!updated) {
      throw new NotFoundError(`Paciente con id ${id} no encontrado.`);
    }
    return updated;
  },

  async remove(id: number): Promise<void> {
    const deleted = await PacienteRepository.remove(id);
    if (!deleted) {
      throw new NotFoundError(`Paciente con id ${id} no encontrado.`);
    }
  },
};
