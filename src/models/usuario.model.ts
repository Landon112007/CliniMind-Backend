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
  nombres?: string;
  apellidos?: string;
  colegiatura?: string | null;
  activo?: boolean;
}

export interface LoginDto {
  username?: string;
  password?: string;
  /** Alias opcional por compatibilidad */
  correo?: string;
  contrasena?: string;
}
