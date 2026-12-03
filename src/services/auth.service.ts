import { ConflictError } from "@/lib/errors";
import { assertValidEmail, requireFields } from "@/lib/validators";
import { UsuarioRepository } from "@/repositories/usuario.repository";
import type {
  CreateUsuarioDto,
  UsuarioPublico,
} from "@/models/usuario.model";

export const AuthService = {
  async register(dto: CreateUsuarioDto): Promise<UsuarioPublico> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "nombre",
      "correo",
      "contrasena",
      "rol",
    ]);
    assertValidEmail(dto.correo);

    const existing = await UsuarioRepository.findByEmailWithPassword(dto.correo);
    if (existing) {
      throw new ConflictError("Ya existe un usuario registrado con ese correo.");
    }

    // TODO (Encargado de Auth): Hashear contraseña con bcrypt/argon2 antes de guardar
    return UsuarioRepository.create(dto);
  },

};
