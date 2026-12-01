export type RolUsuario = "ADMIN" | "MEDICO" | "ENFERMERO" | "ARCHIVO";

export interface Usuario {
  id_usuario: number;
  nombre: string;
  correo: string;
  contrasena: string;
  rol: RolUsuario;
  activo: boolean;
  creado_en: string;
  actualizado_en: string;
}

/** Proyección pública sin exponer el hash de contraseña. */
export type UsuarioPublico = Omit<Usuario, "contrasena">;

export interface CreateUsuarioDto {
  nombre: string;
  correo: string;
  contrasena: string;
  rol: RolUsuario;
}

export interface UpdateUsuarioDto {
  nombre?: string;
  correo?: string;
  rol?: RolUsuario;
  activo?: boolean;
}

export interface LoginDto {
  correo: string;
  contrasena: string;
}
