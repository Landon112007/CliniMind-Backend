import type { NextRequest } from "next/server";
import { BadRequestError } from "@/lib/errors";
import { parseJsonBody, parsePositiveIntId } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import type {
  CreateUsuarioDto,
  UpdateUsuarioDto,
} from "@/models/usuario.model";
import { UsuarioService } from "@/services/usuario.service";
import { JsonView } from "@/views/json.view";

const LECTURA = ["ADMIN", "MEDICO", "ENFERMERO", "ARCHIVO"] as const;

function parseBooleanoOpcional(valor: string | null): boolean | undefined {
  if (valor === null || valor.trim() === "") return undefined;
  if (valor === "true" || valor === "1") return true;
  if (valor === "false" || valor === "0") return false;
  throw new BadRequestError("El parámetro 'activo' debe ser true o false.");
}

function parseEnteroOpcional(valor: string | null, campo: string): number | undefined {
  if (valor === null || valor.trim() === "") return undefined;
  return parsePositiveIntId(valor, campo);
}

export const PersonalSaludController = {
  async index(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...LECTURA]);

    const { searchParams } = request.nextUrl;
    const personal = await UsuarioService.list({
      q: searchParams.get("q") ?? undefined,
      rol: searchParams.get("rol") ?? undefined,
      id_especialidad: parseEnteroOpcional(searchParams.get("id_especialidad"), "id_especialidad"),
      activo: parseBooleanoOpcional(searchParams.get("activo")),
    });
    return JsonView.ok(personal, "Directorio del personal de salud");
  },

  async catalogos(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...LECTURA]);

    const catalogos = await UsuarioService.catalogos();
    return JsonView.ok(catalogos, "Catálogos del personal de salud");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, [...LECTURA]);

    const id = parsePositiveIntId(rawId, "id");
    const persona = await UsuarioService.getById(id);
    return JsonView.ok(persona);
  },

  async store(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const body = await parseJsonBody<CreateUsuarioDto>(request);
    const created = await UsuarioService.create(body);
    return JsonView.created(created, "Personal de salud registrado correctamente");
  },

  async update(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    const body = await parseJsonBody<UpdateUsuarioDto>(request);
    if (id === auth.id_usuario && body.activo === false) {
      throw new BadRequestError("No puedes desactivar tu propio usuario.");
    }
    const updated = await UsuarioService.update(id, body);
    return JsonView.ok(updated, "Personal de salud actualizado correctamente");
  },

  async destroy(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    if (id === auth.id_usuario) {
      throw new BadRequestError("No puedes desactivar tu propio usuario.");
    }
    await UsuarioService.remove(id);
    return JsonView.ok(null, "Personal de salud dado de baja correctamente");
  },
};
