import type { NextRequest } from "next/server";
import { parseJsonBody, parsePositiveIntId } from "@/lib/validators";
import { requireAuth, requireRoles } from "@/middlewares/auth.middleware";
import type {
  CreateUsuarioDto,
  UpdateUsuarioDto,
} from "@/models/usuario.model";
import { UsuarioService } from "@/services/usuario.service";
import { JsonView } from "@/views/json.view";

export const UsuarioController = {
  async index(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const usuarios = await UsuarioService.list();
    return JsonView.ok(usuarios, "Listado de usuarios");
  },

  async show(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    const usuario = await UsuarioService.getById(id);
    return JsonView.ok(usuario);
  },

  async store(request: NextRequest) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const body = await parseJsonBody<CreateUsuarioDto>(request);
    const created = await UsuarioService.create(body);
    return JsonView.created(created, "Usuario creado correctamente");
  },

  async update(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    const body = await parseJsonBody<UpdateUsuarioDto>(request);
    const updated = await UsuarioService.update(id, body);
    return JsonView.ok(updated, "Usuario actualizado correctamente");
  },

  async destroy(request: NextRequest, rawId: string) {
    const auth = await requireAuth(request);
    requireRoles(auth, ["ADMIN"]);

    const id = parsePositiveIntId(rawId, "id");
    await UsuarioService.remove(id);
    return JsonView.ok(null, "Usuario eliminado correctamente");
  },
};
