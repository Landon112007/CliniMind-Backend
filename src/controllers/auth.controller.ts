import type { NextRequest } from "next/server";
import { parseJsonBody } from "@/lib/validators";
import { requireAuth } from "@/middlewares/auth.middleware";
import { AuthService } from "@/services/auth.service";
import { JsonView } from "@/views/json.view";

export const AuthController = {
  async login(request: NextRequest) {
    const resultado = await AuthService.login(await parseJsonBody<unknown>(request));
    return JsonView.ok(resultado, "Inicio de sesión exitoso");
  },

  async register(_request: NextRequest) {
    void _request;
    return AuthService.register();
  },

  async me(request: NextRequest) {
    const user = await requireAuth(request);
    const profile = await AuthService.getProfile(user.id_usuario);
    return JsonView.ok(profile, "Perfil de usuario autenticado");
  },
};
