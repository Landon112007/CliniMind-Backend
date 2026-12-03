import { consultarPostgres } from "@/config/postgres-clinico";

export interface PersonalClinico {
  id_usuario: number;
  username: string;
  nombre: string;
  rol: string;
  activo: boolean;
}

type CredencialClinica = PersonalClinico & { password_hash: string };

const campos = "u.id_usuario, u.username, concat_ws(' ', u.nombres, u.apellidos) AS nombre, r.nombre AS rol, u.activo";
const tablas = "FROM public.usuarios u JOIN public.roles r ON r.id_rol = u.id_rol";

export const PersonalClinicoRepository = {
  async credencial(username: string) {
    const [usuario] = await consultarPostgres<CredencialClinica>(
      `SELECT ${campos}, u.password_hash ${tablas} WHERE u.username = $1`, [username],
    );
    return usuario ?? null;
  },

  async porId(id: number) {
    const [usuario] = await consultarPostgres<PersonalClinico>(
      `SELECT ${campos} ${tablas} WHERE u.id_usuario = $1`, [id],
    );
    return usuario ?? null;
  },
};
