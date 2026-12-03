import { ConflictError, NotFoundError } from "@/lib/errors";
import { hashPassword } from "@/lib/password";
import { requireFields } from "@/lib/validators";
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
      "id_rol",
      "dni",
      "nombres",
      "apellidos",
      "username",
      "password",
    ]);

    const existing = await UsuarioRepository.findByUsernameWithPassword(dto.username);
    if (existing) {
      throw new ConflictError("El nombre de usuario ya está registrado.");
    }

    return UsuarioRepository.create({
      ...dto,
      password: hashPassword(dto.password),
    });
  },

  async update(id: number, dto: UpdateUsuarioDto): Promise<UsuarioPublico> {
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
