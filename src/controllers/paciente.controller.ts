import type { NextRequest } from "next/server";
import { parseJsonBody, parsePositiveIntId } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import type {
  CreatePacienteDto,
  UpdatePacienteDto,
} from "@/models/paciente.model";
import { PacienteService } from "@/services/paciente.service";
import { JsonView } from "@/views/json.view";

export const PacienteController = {
  async index(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

    const { searchParams } = request.nextUrl;
    const pacientes = await PacienteService.list({
      q: searchParams.get("q") ?? undefined,
      dni: searchParams.get("dni") ?? undefined,
      page: Number(searchParams.get("page") ?? 1),
      limit: Number(searchParams.get("limit") ?? 20),
    });

    return JsonView.ok(pacientes, "Listado de pacientes");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

    const id = parsePositiveIntId(rawId, "id");
    const paciente = await PacienteService.getById(id);
    return JsonView.ok(paciente);
  },

  async store(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO"]);

    const body = await parseJsonBody<CreatePacienteDto>(request);
    const created = await PacienteService.create(body, auth.id_usuario);
    return JsonView.created(created, "Paciente registrado correctamente");
  },

  async update(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO"]);

    const id = parsePositiveIntId(rawId, "id");
    const body = await parseJsonBody<UpdatePacienteDto>(request);
    const updated = await PacienteService.update(id, body);
    return JsonView.ok(updated, "Paciente actualizado correctamente");
  },

  async destroy(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    await PacienteService.remove(id);
    return JsonView.ok(null, "Paciente eliminado correctamente");
  },
};
