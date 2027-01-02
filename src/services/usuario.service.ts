import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { assertValidDni, requireFields } from "@/lib/validators";
import { UsuarioRepository } from "@/repositories/usuario.repository";
import type {
  CatalogosPersonalSalud,
  CreateUsuarioDto,
  PersonalSaludFilter,
  UpdateUsuarioDto,
  UsuarioPublico,
} from "@/models/usuario.model";

type UpdateUsuarioRow = Omit<UpdateUsuarioDto, "password"> & {
  password_hash?: string;
};

function validarUsername(username: string) {
  const limpio = username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,50}$/.test(limpio)) {
    throw new BadRequestError(
      "El nombre de usuario debe tener entre 3 y 50 caracteres (letras, números, punto, guion o guion bajo)."
    );
  }
  return limpio;
}

function validarPassword(password: string) {
  if (typeof password !== "string" || password.length < 6) {
    throw new BadRequestError("La contraseña debe tener al menos 6 caracteres.");
  }
}

export const UsuarioService = {
  async list(filter: PersonalSaludFilter = {}): Promise<UsuarioPublico[]> {
    return UsuarioRepository.findAll(filter);
  },

  async catalogos(): Promise<CatalogosPersonalSalud> {
    return UsuarioRepository.catalogos();
  },

  async getById(id: number): Promise<UsuarioPublico> {
    const usuario = await UsuarioRepository.findById(id);
    if (!usuario) {
      throw new NotFoundError(`Usuario con id ${id} no encontrado.`);
    }
    return usuario;
  },

  async create(dto: CreateUsuarioDto): Promise<UsuarioPublico> {
    requireFields(dto as unknown as Record<string, unknown>, [
      "id_rol",
      "dni",
      "nombres",
      "apellidos",
      "username",
      "password",
    ]);
    assertValidDni(dto.dni);
    const username = validarUsername(dto.username);
    validarPassword(dto.password);

    const existingUsername = await UsuarioRepository.findByUsernameWithPassword(username);
    if (existingUsername) {
      throw new ConflictError("El nombre de usuario ya está registrado.");
    }
    const existingDni = await UsuarioRepository.findByDni(dto.dni);
    if (existingDni) {
      throw new ConflictError("El DNI ya está registrado para otro usuario.");
    }

    return UsuarioRepository.create({
      ...dto,
      dni: dto.dni.trim(),
      nombres: dto.nombres.trim(),
      apellidos: dto.apellidos.trim(),
      username,
      password: hashPassword(dto.password),
    });
  },

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioPublico> {
    const actual = await UsuarioRepository.findById(id);
    if (!actual) {
      throw new NotFoundError(`Usuario con id ${id} no encontrado.`);
    }

    const cambios: UpdateUsuarioRow = {};
    if (dto.id_rol !== undefined) cambios.id_rol = dto.id_rol;
    if (dto.id_especialidad !== undefined) cambios.id_especialidad = dto.id_especialidad;
    if (dto.activo !== undefined) cambios.activo = dto.activo;
    if (dto.colegiatura !== undefined) {
      cambios.colegiatura = dto.colegiatura?.trim() || null;
    }
    if (dto.nombres !== undefined) {
      const nombres = dto.nombres.trim();
      if (!nombres) throw new BadRequestError("Los nombres no pueden estar vacíos.");
      cambios.nombres = nombres;
    }
    if (dto.apellidos !== undefined) {
      const apellidos = dto.apellidos.trim();
      if (!apellidos) throw new BadRequestError("Los apellidos no pueden estar vacíos.");
      cambios.apellidos = apellidos;
    }
    if (dto.dni !== undefined) {
      assertValidDni(dto.dni);
      const existente = await UsuarioRepository.findByDni(dto.dni);
      if (existente && existente.id_usuario !== id) {
        throw new ConflictError("El DNI ya está registrado para otro usuario.");
      }
      cambios.dni = dto.dni.trim();
    }
    if (dto.username !== undefined) {
      const username = validarUsername(dto.username);
      const existente = await UsuarioRepository.findByUsernameWithPassword(username);
      if (existente && existente.id_usuario !== id) {
        throw new ConflictError("El nombre de usuario ya está registrado.");
      }
      cambios.username = username;
    }
    if (dto.password !== undefined && dto.password !== "") {
      validarPassword(dto.password);
      cambios.password_hash = hashPassword(dto.password);
    }

    const updated = await UsuarioRepository.update(id, cambios);
    if (!updated) {
      throw new NotFoundError(`Usuario con id ${id} no encontrado.`);
    }
    return updated;
  },

  /** Baja lógica: conserva el historial clínico y las referencias del usuario. */
  async remove(id: number): Promise<void> {
    const deleted = await UsuarioRepository.remove(id);
    if (!deleted) {
      throw new NotFoundError(`Usuario con id ${id} no encontrado.`);
    }
  },
};
