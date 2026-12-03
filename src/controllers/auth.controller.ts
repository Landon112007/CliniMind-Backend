import type { NextRequest } from "next/server";
import { parseJsonBody } from "@/lib/validators";
import { requireHistoriaAuth } from "@/middlewares/historia-auth.middleware";
import type { CreateUsuarioDto } from "@/models/usuario.model";
import { AuthService } from "@/services/auth.service";
import { SesionClinicaService } from "@/services/sesion-clinica.service";
import { JsonView } from "@/views/json.view";

export const AuthController = {
  async login(request: NextRequest) {
    const body = await parseJsonBody<unknown>(request);
    const result = await SesionClinicaService.iniciar(body);
    return JsonView.ok(result, "Inicio de sesión exitoso");
  },

  async register(request: NextRequest) {
    const body = await parseJsonBody<CreateUsuarioDto>(request);
    const created = await AuthService.register(body);
    return JsonView.created(created, "Usuario registrado correctamente");
  },

  async me(request: NextRequest) {
    const user = await requireHistoriaAuth(request);
    const profile = await SesionClinicaService.obtener(user.id_usuario);
    return JsonView.ok(profile, "Perfil de usuario autenticado");
  },
};
