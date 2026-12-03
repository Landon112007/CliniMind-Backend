import { BadRequestError, ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { rolClinico, signJwt } from "@/lib/jwt";
import { verifyPassword } from "@/lib/password";
import { UsuarioRepository } from "@/repositories/usuario.repository";
import type { UsuarioPublico } from "@/models/usuario.model";

const hashDeComparacion = "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

export const AuthService = {
  async login(entrada: unknown) {
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
      throw new BadRequestError("Ingresa un usuario y una contraseña válidos.");
    }
    const body = entrada as Record<string, unknown>;
    const nombre = body.username ?? body.correo;
    const password = body.password ?? body.contrasena;
    const username = typeof nombre === "string" ? nombre.trim() : "";
    if (!username || username.length > 50 || typeof password !== "string" || !password ||
        Buffer.byteLength(password, "utf8") > 1024) {
      throw new BadRequestError("Ingresa un usuario y una contraseña válidos.");
    }

    const usuario = await UsuarioRepository.findByUsernameWithPassword(username);
    const valida = await verifyPassword(password, usuario?.password_hash ?? hashDeComparacion);
    const rol = usuario && rolClinico(usuario.rol);
    if (!valida || !usuario?.activo || !rol) throw new UnauthorizedError("Usuario o contraseña incorrectos.");

    const { password_hash, ...perfil } = usuario;
    void password_hash;
    const sesion = await signJwt({ sub: perfil.id_usuario, username: perfil.username, rol });
    return { ...sesion, usuario: perfil };
  },

  async register(): Promise<never> {
    throw new ForbiddenError("El registro público está deshabilitado. Las cuentas se asignan al personal.");
  },

  async getProfile(idUsuario: number): Promise<UsuarioPublico> {
    const usuario = await UsuarioRepository.findById(idUsuario);
    if (!usuario?.activo || !rolClinico(usuario.rol)) {
      throw new UnauthorizedError("La cuenta ya no tiene acceso al sistema clínico.");
    }
    return usuario;
  },
};
