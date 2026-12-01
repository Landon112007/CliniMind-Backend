import type { NextRequest } from "next/server";
import { parseJsonBody } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import type {
  ChatClinicoDto,
  GenerateResumenDto,
} from "@/models/resumen-ia.model";
import { IAService } from "@/services/ia.service";
import { JsonView } from "@/views/json.view";

export const IAController = {
  async generateSummary(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["MEDICO", "ADMIN"]);

    const body = await parseJsonBody<GenerateResumenDto>(request);
    const resumen = await IAService.generarResumen(body);
    return JsonView.created(resumen, "Resumen clínico generado correctamente");
  },

  async chat(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["MEDICO", "ENFERMERO", "ADMIN"]);

    const body = await parseJsonBody<ChatClinicoDto>(request);
    const respuesta = await IAService.responderConsulta(body);
    return JsonView.ok(respuesta, "Consulta respondida correctamente");
  },
};
