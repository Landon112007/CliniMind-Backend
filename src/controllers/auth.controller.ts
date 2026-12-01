import type { NextRequest } from "next/server";
import { parseJsonBody } from "@/lib/validators";
import { requireAuth } from "@/middlewares/auth.middleware";
import type { CreateUsuarioDto, LoginDto } from "@/models/usuario.model";
import { AuthService } from "@/services/auth.service";
import { JsonView } from "@/views/json.view";

export const AuthController = {
  async login(request: NextRequest) {
    const body = await parseJsonBody<LoginDto>(request);
    const result = await AuthService.login(body);
    return JsonView.ok(result, "Inicio de sesión exitoso");
  },

  async register(request: NextRequest) {
    const body = await parseJsonBody<CreateUsuarioDto>(request);
    const created = await AuthService.register(body);
    return JsonView.created(created, "Usuario registrado correctamente");
  },

  async me(request: NextRequest) {
    const user = await requireAuth(request);
    const profile = await AuthService.getProfile(user.id_usuario);
    return JsonView.ok(profile, "Perfil de usuario autenticado");
  },
};
