import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertValidEmail, requireFields } from "@/lib/validators";
import { UsuarioRepository } from "@/repositories/usuario.repository";
import type {
  CreateUsuarioDto,
  UpdateUsuarioDto,
  UsuarioPublico,
} from "@/models/usuario.model";

export const UsuarioService = {
  async list(): Promise<UsuarioPublico[]> {
    return UsuarioRepository.findAll();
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
      "nombre",
      "correo",
      "contrasena",
      "rol",
    ]);
    assertValidEmail(dto.correo);

    const existing = await UsuarioRepository.findByEmailWithPassword(dto.correo);
    if (existing) {
      throw new ConflictError("El correo ya está registrado.");
    }

    // TODO: Hashear `dto.contrasena` con bcrypt/argon2 antes de persistir
    return UsuarioRepository.create(dto);
  },

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioPublico> {
    if (dto.correo) {
      assertValidEmail(dto.correo);
    }

    const updated = await UsuarioRepository.update(id, dto);
    if (!updated) {
      throw new NotFoundError(`Usuario con id ${id} no encontrado.`);
    }
    return updated;
  },

  async remove(id: number): Promise<void> {
    const deleted = await UsuarioRepository.remove(id);
    if (!deleted) {
      throw new NotFoundError(`Usuario con id ${id} no encontrado.`);
    }
  },
};
