import { ConflictError, UnauthorizedError } from "@/lib/errors";
import { assertValidEmail, requireFields } from "@/lib/validators";
import { UsuarioRepository } from "@/repositories/usuario.repository";
import type {
  CreateUsuarioDto,
  LoginDto,
  UsuarioPublico,
} from "@/models/usuario.model";

export const AuthService = {
  async login(dto: LoginDto): Promise<{ token: string; usuario: UsuarioPublico }> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "correo",
      "contrasena",
    ]);
    assertValidEmail(dto.correo);

    const usuario = await UsuarioRepository.findByEmailWithPassword(dto.correo);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedError("Credenciales inválidas.");
    }

    // TODO (Encargado de Auth): Verificar hash con bcrypt/argon2 (`bcrypt.compare`)
    if (usuario.contrasena !== dto.contrasena) {
      throw new UnauthorizedError("Credenciales inválidas.");
    }

    const { contrasena: _omit, ...usuarioPublico } = usuario;
    void _omit;

    // TODO (Encargado de Auth): Firmar JWT real con `jose` o `jsonwebtoken`
    const token = `dev-${usuario.id_usuario}-${usuario.rol}`;
    return { token, usuario: usuarioPublico };
  },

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

  async getProfile(idUsuario: number): Promise<UsuarioPublico> {
    const usuario = await UsuarioRepository.findById(idUsuario);
    if (!usuario) {
      throw new UnauthorizedError("Sesión inválida.");
    }
    return usuario;
  },
};
