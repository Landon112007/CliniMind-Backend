import { consultarPostgres } from "@/config/postgres-clinico";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "@/lib/errors";
import {
  ESTADOS_DERIVACION,
  type CreateDerivacionDto,
  type DerivacionDetalle,
  type DerivacionPaciente,
  type DerivacionResumen,
  type DerivacionSearchFilter,
  type EstadoDerivacion,
  type UpdateDerivacionDto,
} from "@/models/derivacion.model";
import { DerivacionRepository } from "@/repositories/derivacion.repository";
import { HistoriaRepository } from "@/repositories/historia.repository";
import { PacienteClinicoRepository } from "@/repositories/paciente-clinico.repository";
import { DocumentoService } from "@/services/documento.service";

function textoRequerido(valor: unknown, campo: string, maximo: number): string {
  if (typeof valor !== "string" || !valor.trim()) {
    throw new BadRequestError(`${campo} es obligatorio.`);
  }
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw new BadRequestError(`${campo} no puede superar los ${maximo} caracteres.`);
  }
  return texto;
}

function textoOpcional(valor: unknown, campo: string, maximo: number): string | null {
  if (valor === undefined || valor === null) return null;
  if (typeof valor !== "string") {
    throw new BadRequestError(`${campo} debe ser un texto.`);
  }
  const texto = valor.trim();
  if (texto.length > maximo) {
    throw new BadRequestError(`${campo} no puede superar los ${maximo} caracteres.`);
  }
  return texto || null;
}

function esEstado(valor: unknown): valor is EstadoDerivacion {
  return typeof valor === "string" && (ESTADOS_DERIVACION as readonly string[]).includes(valor);
}

export const DerivacionService = {
  async list(filter: DerivacionSearchFilter): Promise<DerivacionResumen[]> {
    return DerivacionRepository.findAll(filter);
  },

  async getById(id: number): Promise<DerivacionResumen> {
    const derivacion = await DerivacionRepository.findById(id);
    if (!derivacion) throw new NotFoundError(`Derivación con id ${id} no encontrada.`);
    return derivacion;
  },

  async create(dto: CreateDerivacionDto, idUsuario: number): Promise<DerivacionResumen> {
    const idPaciente = dto.id_paciente;
    if (typeof idPaciente !== "number" || !Number.isInteger(idPaciente) || idPaciente < 1) {
      throw new BadRequestError("Selecciona un paciente válido.");
    }
    const hospitalReceptor = textoRequerido(dto.hospital_receptor, "El hospital receptor", 200);
    const motivo = textoRequerido(dto.motivo, "El motivo de derivación", 2000);
    const observaciones = textoOpcional(dto.observaciones, "Las observaciones", 2000);

    // Verifica que el paciente exista y tenga identidad clínica completa.
    await PacienteClinicoRepository.buscar("id_paciente", idPaciente);

    return DerivacionRepository.create({
      id_paciente: idPaciente,
      id_usuario: idUsuario,
      hospital_receptor: hospitalReceptor,
      motivo,
      observaciones,
      incluir_historia: dto.incluir_historia !== false,
      incluir_documentos: dto.incluir_documentos !== false,
    });
  },

  async update(id: number, dto: UpdateDerivacionDto): Promise<DerivacionResumen> {
    const actual = await DerivacionRepository.findById(id);
    if (!actual) throw new NotFoundError(`Derivación con id ${id} no encontrada.`);
    if (actual.estado === "ANULADA") {
      throw new ConflictError("Una derivación anulada ya no puede modificarse.");
    }

    const cambios: {
      hospital_receptor?: string;
      motivo?: string;
      observaciones?: string | null;
      estado?: EstadoDerivacion;
      fecha_entrega?: Date | null;
    } = {};

    const tocaDatos = dto.hospital_receptor !== undefined
      || dto.motivo !== undefined
      || dto.observaciones !== undefined;
    if (tocaDatos && actual.estado !== "GENERADA") {
      throw new ConflictError("Solo se pueden editar derivaciones que aún no han sido entregadas.");
    }
    if (dto.hospital_receptor !== undefined) {
      cambios.hospital_receptor = textoRequerido(dto.hospital_receptor, "El hospital receptor", 200);
    }
    if (dto.motivo !== undefined) {
      cambios.motivo = textoRequerido(dto.motivo, "El motivo de derivación", 2000);
    }
    if (dto.observaciones !== undefined) {
      cambios.observaciones = textoOpcional(dto.observaciones, "Las observaciones", 2000);
    }

    if (dto.estado !== undefined) {
      const estado = dto.estado.trim().toUpperCase();
      if (!esEstado(estado)) {
        throw new BadRequestError("El estado debe ser GENERADA, ENTREGADA o ANULADA.");
      }
      if (estado !== actual.estado) {
        if (actual.estado === "ENTREGADA" && estado !== "ANULADA") {
          throw new ConflictError("Una derivación entregada solo puede pasar a anulada.");
        }
        cambios.estado = estado;
        cambios.fecha_entrega = estado === "ENTREGADA" ? new Date() : null;
      }
    }

    if (Object.keys(cambios).length === 0) {
      throw new BadRequestError("Envía al menos un campo para actualizar.");
    }
    const updated = await DerivacionRepository.update(id, cambios);
    if (!updated) throw new NotFoundError(`Derivación con id ${id} no encontrada.`);
    return updated;
  },

  async detalle(id: number): Promise<DerivacionDetalle> {
    const derivacion = await DerivacionRepository.findById(id);
    if (!derivacion) throw new NotFoundError(`Derivación con id ${id} no encontrada.`);

    const pacientes = await consultarPostgres<DerivacionPaciente>(
      `SELECT id_paciente, numero_hc, dni, nombres, apellidos,
              to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento,
              sexo, grupo_sanguineo, factor_rh, telefono, direccion
       FROM pacientes
       WHERE id_paciente = $1
       LIMIT 1`,
      [derivacion.id_paciente]
    );
    const paciente = pacientes[0];
    if (!paciente) throw new NotFoundError("El paciente de la derivación ya no existe.");

    const historia = derivacion.incluir_historia
      ? await HistoriaRepository.expedientePaciente({
          paciente_pg_id: paciente.id_paciente,
          numero_hc: paciente.numero_hc,
          dni: paciente.dni,
          nombres: paciente.nombres,
          apellidos: paciente.apellidos,
          fecha_nacimiento: paciente.fecha_nacimiento,
        }, 1, 100)
      : null;
    const documentos = derivacion.incluir_documentos
      ? await DocumentoService.listByPaciente(paciente.id_paciente)
      : null;

    return { derivacion, paciente, historia, documentos };
  },
};
