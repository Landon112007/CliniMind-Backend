import type { NextRequest } from "next/server";
import { BadRequestError } from "@/lib/errors";
import { parseJsonBody } from "@/lib/validators";
import { requireRoles } from "@/middlewares/auth.middleware";
import { requireHistoriaAuth } from "@/middlewares/historia-auth.middleware";
import { formatosHistoria } from "@/models/historia-formatos";
import { HistoriaService, idHistoria, pacientePgId } from "@/services/historia.service";
import { JsonView } from "@/views/json.view";

const leer = ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"] as const;
const escribir = ["MEDICO", "ADMIN"] as const;

function paginar(params: URLSearchParams, clave: string, defecto: number, maximo: number) {
  const valor = Number(params.get(clave) ?? defecto);
  if (!Number.isSafeInteger(valor) || valor < 1 || valor > maximo) {
    throw new BadRequestError(`«${clave}» debe ser un entero entre 1 y ${maximo}.`);
  }
  return valor;
}

export const HistoriaController = {
  async formatos() {
    return JsonView.ok(formatosHistoria, "Formatos de historias clínicas");
  },

  async buscarPaciente(request: NextRequest) {
    const auth = await requireHistoriaAuth(request);
    requireRoles(auth, [...leer]);
    return JsonView.ok(await HistoriaService.buscarPaciente(await parseJsonBody<unknown>(request)));
  },

  async index(request: NextRequest) {
    const auth = await requireHistoriaAuth(request);
    requireRoles(auth, [...leer]);
    const { searchParams } = request.nextUrl;
    return JsonView.ok(await HistoriaService.list({
      numero_hc: searchParams.get("numero_hc")?.trim().toUpperCase() || undefined,
      paciente_pg_id: searchParams.has("paciente_pg_id") ? pacientePgId(Number(searchParams.get("paciente_pg_id"))) : undefined,
      formato: searchParams.get("formato")?.trim() || undefined,
      page: paginar(searchParams, "page", 1, 1000000),
      limit: paginar(searchParams, "limit", 20, 100),
    }), "Listado de historias clínicas");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireHistoriaAuth(request);
    requireRoles(auth, [...leer]);
    return JsonView.ok(await HistoriaService.getById(idHistoria(rawId)));
  },

  async store(request: NextRequest) {
    const auth = await requireHistoriaAuth(request);
    requireRoles(auth, [...escribir]);
    const body = await parseJsonBody<unknown>(request);
    const resultado = await HistoriaService.create(body, auth.id_usuario || null, request.headers.get("idempotency-key"));
    const data = { ...resultado.historia, expediente: resultado.expediente };
    if (!resultado.creada) return JsonView.ok(data, "La atención ya fue guardada.");
    return JsonView.created(data, "Atención registrada en la historia clínica");
  },

  async update(request: NextRequest, rawId: string) {
    const auth = await requireHistoriaAuth(request);
    requireRoles(auth, [...escribir]);
    const body = await parseJsonBody<unknown>(request);
    return JsonView.ok(await HistoriaService.update(idHistoria(rawId), body), "Atención actualizada correctamente");
  },

  async destroy(request: NextRequest, rawId: string) {
    const auth = await requireHistoriaAuth(request);
    requireRoles(auth, ["ADMIN"]);
    await HistoriaService.remove(idHistoria(rawId));
    return JsonView.ok(null, "Atención eliminada correctamente");
  },
};
