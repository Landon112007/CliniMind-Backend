import type { NextRequest } from "next/server";
import { BadRequestError } from "@/lib/errors";
import { parseJsonBody, parsePositiveIntId } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import type { CreateDocumentoDto } from "@/models/documento.model";
import { DocumentoService } from "@/services/documento.service";
import { JsonView } from "@/views/json.view";

export const DocumentoController = {
  async index(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

    const rawHistoriaId = request.nextUrl.searchParams.get("id_historia");
    if (!rawHistoriaId) {
      throw new BadRequestError("El query param 'id_historia' es obligatorio.");
    }

    const idHistoria = parsePositiveIntId(rawHistoriaId, "id_historia");
    const documentos = await DocumentoService.listByHistoria(idHistoria);
    return JsonView.ok(documentos, "Listado de documentos escaneados");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"]);

    const id = parsePositiveIntId(rawId, "id");
    const doc = await DocumentoService.getById(id);
    return JsonView.ok(doc);
  },

  async store(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "MEDICO", "ARCHIVO"]);

    const body = await parseJsonBody<CreateDocumentoDto>(request);
    const created = await DocumentoService.register(body);
    return JsonView.created(created, "Documento registrado correctamente");
  },

  async destroy(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN", "ARCHIVO"]);

    const id = parsePositiveIntId(rawId, "id");
    await DocumentoService.remove(id);
    return JsonView.ok(null, "Documento eliminado correctamente");
  },
};
