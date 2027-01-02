import type { NextRequest } from "next/server";
import { BadRequestError } from "@/lib/errors";
import { parseJsonBody, parsePositiveIntId } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import {
  ESTADOS_DERIVACION,
  type CreateDerivacionDto,
  type EstadoDerivacion,
  type UpdateDerivacionDto,
} from "@/models/derivacion.model";
import { DerivacionService } from "@/services/derivacion.service";
import { JsonView } from "@/views/json.view";

const LECTURA = ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"] as const;
const ESCRITURA = ["ADMIN", "MEDICO"] as const;

function leerEstado(valor: string | null): EstadoDerivacion | undefined {
  if (!valor) return undefined;
  const estado = valor.trim().toUpperCase();
  if (!(ESTADOS_DERIVACION as readonly string[]).includes(estado)) {
    throw new BadRequestError("El estado debe ser GENERADA, ENTREGADA o ANULADA.");
  }
  return estado as EstadoDerivacion;
}

export const DerivacionController = {
  async index(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...LECTURA]);

    const { searchParams } = request.nextUrl;
    const idPacienteRaw = searchParams.get("id_paciente");
    const derivaciones = await DerivacionService.list({
      id_paciente: idPacienteRaw ? parsePositiveIntId(idPacienteRaw, "id_paciente") : undefined,
      estado: leerEstado(searchParams.get("estado")),
    });
    return JsonView.ok(derivaciones, "Listado de derivaciones");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...LECTURA]);

    const id = parsePositiveIntId(rawId, "id");
    const detalle = await DerivacionService.detalle(id);
    return JsonView.ok(detalle);
  },

  async store(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...ESCRITURA]);

    const body = await parseJsonBody<CreateDerivacionDto>(request);
    const created = await DerivacionService.create(body, auth.id_usuario);
    return JsonView.created(created, "Derivación registrada correctamente");
  },

  async update(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...ESCRITURA]);

    const id = parsePositiveIntId(rawId, "id");
    const body = await parseJsonBody<UpdateDerivacionDto>(request);
    const updated = await DerivacionService.update(id, body);
    return JsonView.ok(updated, "Derivación actualizada correctamente");
  },
};
