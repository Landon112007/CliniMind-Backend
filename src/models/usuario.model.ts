export type RolUsuario =
  | "ADMIN"
  | "ADMINISTRACION"
  | "DOCTOR"
  | "MEDICO"
  | "ENFERMERO"
  | "ARCHIVO";

export interface Usuario {
  id_usuario: number;
  id_rol: number;
  id_especialidad: number | null;
  dni: string;
  nombres: string;
  apellidos: string;
  colegiatura: string | null;
  username: string;
  password_hash: string;
  rol: string;
  especialidad: string | null;
  activo: boolean;
  creado_en: string;
}

/** Proyección pública sin exponer el hash de contraseña. */
export type UsuarioPublico = Omit<Usuario, "password_hash">;

export interface CreateUsuarioDto {
  id_rol: number;
  id_especialidad?: number | null;
  dni: string;
  nombres: string;
  apellidos: string;
  colegiatura?: string | null;
  username: string;
  password: string;
}

export interface UpdateUsuarioDto {
  id_rol?: number;
  id_especialidad?: number | null;
  dni?: string;
  nombres?: string;
  apellidos?: string;
  colegiatura?: string | null;
  username?: string;
  password?: string;
  activo?: boolean;
}

export interface PersonalSaludFilter {
  q?: string;
  rol?: string;
  id_especialidad?: number;
  activo?: boolean;
}

export interface RolCatalogo {
  id_rol: number;
  nombre: string;
  descripcion: string | null;
}

export interface EspecialidadCatalogo {
  id_especialidad: number;
  codigo: string;
  nombre: string;
}

export interface CatalogosPersonalSalud {
  roles: RolCatalogo[];
  especialidades: EspecialidadCatalogo[];
}

export interface LoginDto {
  username?: string;
  password?: string;
  /** Alias opcional por compatibilidad */
  correo?: string;
  contrasena?: string;
}
