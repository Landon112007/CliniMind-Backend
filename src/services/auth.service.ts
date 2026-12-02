import { BadRequestError, ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { signJwt } from "@/lib/jwt";
import { verifyPassword } from "@/lib/password";
import { UsuarioRepository } from "@/repositories/usuario.repository";
import type {
  CreateUsuarioDto,
  LoginDto,
  UsuarioPublico,
} from "@/models/usuario.model";

export const AuthService = {
  async login(dto: LoginDto): Promise<{ token: string; usuario: UsuarioPublico }> {
    const username = (dto.username ?? dto.correo ?? "").trim();
    const password = dto.password ?? dto.contrasena ?? "";

    if (!username || !password) {
      throw new BadRequestError("Los campos 'username' y 'password' son obligatorios.");
    }

    const usuario = await UsuarioRepository.findByUsernameWithPassword(username);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedError("Credenciales inválidas.");
    }

    if (!verifyPassword(password, usuario.password_hash)) {
      throw new UnauthorizedError("Credenciales inválidas.");
    }

    const { password_hash: _omit, ...usuarioPublico } = usuario;
    void _omit;

    const token = signJwt({
      sub: usuario.id_usuario,
      username: usuario.username,
      rol: usuario.rol,
    });
    return { token, usuario: usuarioPublico };
  },

  async register(_dto: CreateUsuarioDto): Promise<UsuarioPublico> {
    void _dto;
    throw new ForbiddenError(
      "El registro público está deshabilitado. Los usuarios se crean desde la base de datos."
    );
  },

  async getProfile(idUsuario: number): Promise<UsuarioPublico> {
    const usuario = await UsuarioRepository.findById(idUsuario);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedError("Sesión inválida.");
    }
    return usuario;
  },
};
