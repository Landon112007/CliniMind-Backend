import { BadRequestError, NotFoundError } from "@/lib/errors";
import { requireFields } from "@/lib/validators";
import { HistoriaLegadaRepository } from "@/repositories/historia-legada.repository";
import { PacienteRepository } from "@/repositories/paciente.repository";
import { ResumenIARepository } from "@/repositories/resumen-ia.repository";
import type {
  ChatClinicoDto,
  ChatClinicoRespuesta,
  GenerateResumenDto,
  ResumenIA,
} from "@/models/resumen-ia.model";

export const IAService = {
  /**
   * Genera un resumen clínico sintetizado basado estrictamente en la historia
   * y antecedentes del paciente.
   */
  async generarResumen(dto: GenerateResumenDto): Promise<ResumenIA> {
    requireFields(dto as unknown as Record<string, unknown>, ["id_historia"]);

    const historia = await HistoriaLegadaRepository.findById(dto.id_historia);
    if (!historia) {
      throw new NotFoundError(
        `Historia clínica con id ${dto.id_historia} no encontrada.`
      );
    }

    const paciente = await PacienteRepository.findById(historia.id_paciente);

    // TODO (Encargado de IA): Conectar con LLM usando `env.aiApiKey` y prompt clínico acotado
    const contenido = [
      `Resumen asistido de historia ${historia.codigo}:`,
      paciente
        ? `Paciente: ${paciente.nombre} ${paciente.apellido} (DNI ${paciente.dni}).`
        : "",
      paciente?.alergias ? `Alergias: ${paciente.alergias}.` : "",
      paciente?.antecedentes ? `Antecedentes: ${paciente.antecedentes}.` : "",
      `Diagnóstico registrado: ${historia.diagnostico}.`,
      `Tratamiento registrado: ${historia.tratamiento}.`,
    ]
      .filter(Boolean)
      .join(" ");

    return ResumenIARepository.create(historia.id_historia, contenido);
  },

  /**
   * Responde preguntas puntuales acotadas exclusivamente al expediente clínico abierto.
   */
  async responderConsulta(dto: ChatClinicoDto): Promise<ChatClinicoRespuesta> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "id_historia",
      "pregunta",
    ]);

    if (dto.pregunta.trim().length < 3) {
      throw new BadRequestError("La pregunta es demasiado corta.");
    }

    const historia = await HistoriaLegadaRepository.findById(dto.id_historia);
    if (!historia) {
      throw new NotFoundError(
        `Historia clínica con id ${dto.id_historia} no encontrada.`
      );
    }

    // TODO (Encargado de IA): Enviar contexto del expediente al proveedor LLM (`env.aiProvider`)
    return {
      id_historia: historia.id_historia,
      pregunta: dto.pregunta.trim(),
      respuesta:
        "Respuesta de ejemplo (pendiente integrar API LLM). La respuesta debe basarse exclusivamente en el expediente clínico seleccionado.",
      generado_en: new Date().toISOString(),
    };
  },
};
