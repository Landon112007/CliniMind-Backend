import { compare, truncates } from "bcryptjs";
import { BadRequestError, UnauthorizedError } from "@/lib/errors";
import { objetoHistoria } from "@/lib/historia-validation";
import { firmarSesion, rolClinico } from "@/lib/sesion-historias";
import { PersonalClinicoRepository, type PersonalClinico } from "@/repositories/personal-clinico.repository";

const hashBcrypt = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
const hashDeComparacion = "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

function perfil(personal: PersonalClinico | null) {
  const rol = personal && rolClinico(personal.rol);
  if (!personal?.activo || !rol) return null;
  return { id_usuario: personal.id_usuario, username: personal.username, nombre: personal.nombre, rol };
}

export const SesionClinicaService = {
  async iniciar(entrada: unknown) {
    const body = objetoHistoria(entrada, "El inicio de sesión");
    const username = typeof body.username === "string" ? body.username.trim() : "";
    if (!username || username.length > 50 || typeof body.contrasena !== "string" ||
        !body.contrasena || truncates(body.contrasena)) {
      throw new BadRequestError("Ingresa un usuario y una contraseña válidos.");
    }

    const personal = await PersonalClinicoRepository.credencial(username);
    const hash = personal?.password_hash ?? "";
    const usable = hashBcrypt.test(hash);
    const valida = await compare(body.contrasena, usable ? hash : hashDeComparacion).catch(() => false);
    const usuario = perfil(personal);
    if (!usable || !valida || !usuario) throw new UnauthorizedError("Usuario o contraseña incorrectos.");

    return { ...await firmarSesion(usuario.id_usuario, usuario.rol), usuario };
  },

  async obtener(id: number) {
    const usuario = perfil(await PersonalClinicoRepository.porId(id));
    if (!usuario) throw new UnauthorizedError("La cuenta ya no tiene acceso al sistema clínico.");
    return usuario;
  },
};
