import type { NextRequest } from "next/server";
import { parseJsonBody, parsePositiveIntId } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import type {
  CreateHistoriaClinicaDto,
  UpdateHistoriaClinicaDto,
} from "@/models/historia.model";
import { HistoriaService } from "@/services/historia.service";
import { JsonView } from "@/views/json.view";

export const HistoriaController = {
  async index(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

    const { searchParams } = request.nextUrl;
    const rawPacienteId = searchParams.get("id_paciente");
    const historias = await HistoriaService.list({
      id_paciente: rawPacienteId
        ? parsePositiveIntId(rawPacienteId, "id_paciente")
        : undefined,
      codigo: searchParams.get("codigo") ?? undefined,
      page: Number(searchParams.get("page") ?? 1),
      limit: Number(searchParams.get("limit") ?? 20),
    });

    return JsonView.ok(historias, "Listado de historias clínicas");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

    const id = parsePositiveIntId(rawId, "id");
    const historia = await HistoriaService.getById(id);
    return JsonView.ok(historia);
  },

  async store(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["MEDICO", "ADMIN"]);

    const body = await parseJsonBody<CreateHistoriaClinicaDto>(request);
    const created = await HistoriaService.create(body, auth.id_usuario);
    return JsonView.created(created, "Historia clínica creada correctamente");
  },

  async update(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["MEDICO", "ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    const body = await parseJsonBody<UpdateHistoriaClinicaDto>(request);
    const updated = await HistoriaService.update(id, body);
    return JsonView.ok(updated, "Historia clínica actualizada correctamente");
  },

  async destroy(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    await HistoriaService.remove(id);
    return JsonView.ok(null, "Historia clínica eliminada correctamente");
  },
};
