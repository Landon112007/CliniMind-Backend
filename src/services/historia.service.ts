import { createHash, randomUUID } from "node:crypto";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { objetoHistoria, validarDatosHistoria } from "@/lib/historia-validation";
import { formatosHistoria } from "@/models/historia-formatos";
import { etapasVida, type HistoriaClinica, type HistoriaSearchFilter } from "@/models/historia.model";
import { HistoriaRepository } from "@/repositories/historia.repository";
import { PacienteClinicoRepository } from "@/repositories/paciente-clinico.repository";

const uuidV4 = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function idHistoria(rawId: string): string {
  if (!uuidV4.test(rawId)) throw new BadRequestError("Identificador de atención inválido.");
  return rawId.toLowerCase();
}

export function pacientePgId(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 2147483647) {
    throw new BadRequestError("Selecciona un paciente válido.");
  }
  return value;
}

function idParaPaciente(paciente: number, solicitud: string) {
  const hex = createHash("sha256").update(`${paciente}:${idHistoria(solicitud)}`).digest("hex");
  const variante = (8 + (Number.parseInt(hex[16], 16) & 3)).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variante}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function formatoPorId(id: unknown, version: unknown) {
  const formato = formatosHistoria.find((item) => item.id === id && item.version === version);
  if (!formato) throw new BadRequestError("El formato o la versión de historia clínica no están disponibles.");
  return formato;
}

export const HistoriaService = {
  list(filter: HistoriaSearchFilter) {
    return HistoriaRepository.findAll(filter);
  },

  async buscarPaciente(entrada: unknown) {
    const payload = objetoHistoria(entrada, "La búsqueda");
    const pagina = payload.page ?? 1;
    if (typeof pagina !== "number" || !Number.isInteger(pagina) || pagina < 1 || pagina > 100000) {
      throw new BadRequestError("La página de atenciones debe ser un entero válido.");
    }
    const referencia = typeof payload.referencia === "string" ? payload.referencia.trim().toUpperCase() : "";
    const paciente = payload.paciente_pg_id !== undefined
      ? await PacienteClinicoRepository.buscar("id_paciente", pacientePgId(payload.paciente_pg_id))
      : /^\d{8}$/.test(referencia)
        ? await PacienteClinicoRepository.buscar("dni", referencia)
        : await PacienteClinicoRepository.buscar("numero_hc", validarNumeroHC(referencia));

    return { paciente, etapas_vida: etapasVida, ...await HistoriaRepository.expedientePaciente(paciente, pagina, 10) };
  },

  async getById(id: string): Promise<HistoriaClinica> {
    const historia = await HistoriaRepository.findById(id);
    if (!historia) throw new NotFoundError("Atención no encontrada.");
    return historia;
  },

  async create(entrada: unknown, idProfesional: number | null, claveSolicitud: string | null) {
    const payload = objetoHistoria(entrada, "La atención");
    const pacienteId = pacientePgId(payload.paciente_pg_id);
    const formato = formatoPorId(payload.formato, payload.version_formato);
    const datos = validarDatosHistoria(formato, payload.datos);
    const etapa = payload.etapa_vida ?? null;
    if (etapa !== null && !etapasVida.some(({ id }) => id === etapa)) {
      throw new BadRequestError("Selecciona una etapa de vida válida.");
    }
    const id = claveSolicitud === null ? randomUUID() : idParaPaciente(pacienteId, claveSolicitud);
    const paciente = await PacienteClinicoRepository.buscar("id_paciente", pacienteId);
    const ahora = new Date();
    const huella = createHash("sha256").update(JSON.stringify([idProfesional, formato.id, formato.version, etapa, datos])).digest("hex");

    return HistoriaRepository.append(paciente, etapa as string | null, {
      id_atencion: id,
      id_profesional: idProfesional,
      formato: formato.id,
      version_formato: formato.version,
      datos,
      creado_en: ahora,
      actualizado_en: ahora,
      huella_solicitud: huella,
    });
  },

  async update(id: string, entrada: unknown): Promise<HistoriaClinica> {
    const payload = objetoHistoria(entrada, "La actualización");
    const historia = await this.getById(id);
    const formato = formatoPorId(historia.formato, historia.version_formato);
    const datos = validarDatosHistoria(formato, payload.datos, true);
    if (Object.keys(datos).length === 0) return historia;
    const updated = await HistoriaRepository.update(id, datos);
    if (!updated) throw new NotFoundError("Atención no encontrada.");
    return updated;
  },

  async remove(id: string): Promise<void> {
    if (!await HistoriaRepository.remove(id)) throw new NotFoundError("Atención no encontrada.");
  },
};

function validarNumeroHC(referencia: string) {
  if (!/^HC-\d{4}-\d{6}$/.test(referencia)) {
    throw new BadRequestError("Ingresa un DNI de 8 dígitos o un número de historia como HC-2026-000001.");
  }
  return referencia;
}
