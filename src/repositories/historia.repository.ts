import { MongoServerError, ObjectId, type Filter } from "mongodb";
import { mongoDatabase, withMongo } from "@/config/mongodb";
import { ConflictError } from "@/lib/errors";
import type {
  AtencionClinica, DatosHistoria, HistoriaClinica, HistoriaSearchFilter, PacienteClinico,
} from "@/models/historia.model";

type Cabecera = {
  _id: ObjectId;
  paciente_pg_id: number;
  numero_hc: string;
  dni: string;
  etapa_vida: string;
  fecha_apertura: Date;
};

type AtencionAnterior = Record<string, unknown>;
type ExpedienteMongo = Cabecera & { atenciones: (AtencionClinica | AtencionAnterior)[] };

const cabecera = { paciente_pg_id: 1, numero_hc: 1, dni: 1, etapa_vida: 1, fecha_apertura: 1 } as const;
const identidad = { paciente_pg_id: 1, numero_hc: 1 } as const;

function coleccion() {
  return mongoDatabase().collection<ExpedienteMongo>("historias_clinicas");
}

function esAtencion(atencion: AtencionClinica | AtencionAnterior): atencion is AtencionClinica {
  return typeof atencion.huella_solicitud === "string" && typeof atencion.id_atencion === "string";
}

type Identidad = Pick<Cabecera, "paciente_pg_id" | "numero_hc">;

function serializar(documento: Identidad, atencion: AtencionClinica): HistoriaClinica {
  const { huella_solicitud, ...datos } = atencion;
  void huella_solicitud;
  return { ...datos, paciente_pg_id: documento.paciente_pg_id, numero_hc: documento.numero_hc };
}

function mostrarCabecera(documento: Cabecera) {
  return { etapa_vida: documento.etapa_vida, fecha_apertura: documento.fecha_apertura };
}

async function expediente(paciente: PacienteClinico): Promise<Cabecera | null> {
  const documentos = await withMongo(() => coleccion().find<Cabecera>({
    $or: [{ paciente_pg_id: paciente.paciente_pg_id }, { numero_hc: paciente.numero_hc }],
  }, { projection: cabecera }).limit(2).toArray());
  const [documento] = documentos;
  if (!documento) return null;
  if (documentos.length > 1 || documento.paciente_pg_id !== paciente.paciente_pg_id ||
      documento.numero_hc !== paciente.numero_hc) {
    throw new ConflictError("Los identificadores del paciente no coinciden entre PostgreSQL y MongoDB.");
  }
  return documento;
}

async function atencionPorId(id: string, expedienteId?: ObjectId) {
  const filtro: Filter<ExpedienteMongo> = { "atenciones.id_atencion": id };
  if (expedienteId) filtro._id = expedienteId;
  const documento = await withMongo(() => coleccion().findOne(filtro, {
    projection: { ...cabecera, atenciones: { $elemMatch: { id_atencion: id } } },
  }));
  const atencion = documento?.atenciones[0];
  return documento && atencion && esAtencion(atencion) ? { documento, atencion } : null;
}

export const HistoriaRepository = {
  async expedientePaciente(paciente: PacienteClinico, page: number, limit: number) {
    const documento = await expediente(paciente);
    if (!documento) return { expediente: null, atenciones: [], tiene_mas: false };

    const [pagina] = await withMongo(() => coleccion().aggregate<Pick<ExpedienteMongo, "atenciones">>([
      { $match: { _id: documento._id } },
      { $project: { atenciones: {
        $slice: [
          { $reverseArray: { $ifNull: ["$atenciones", []] } },
          (page - 1) * limit,
          limit + 1,
        ],
      } } },
    ]).toArray());
    const atenciones = pagina?.atenciones ?? [];
    return {
      expediente: mostrarCabecera(documento),
      tiene_mas: atenciones.length > limit,
      atenciones: atenciones.slice(0, limit).map((atencion) => {
        if (esAtencion(atencion)) return { tipo: "formato" as const, ...serializar(documento, atencion) };
        const fecha = atencion.fecha_atencion ?? atencion.fecha;
        return { tipo: "anterior" as const, fecha: typeof fecha === "string" || fecha instanceof Date ? fecha : null };
      }),
    };
  },

  async findAll(filter: HistoriaSearchFilter): Promise<HistoriaClinica[]> {
    const query: Filter<ExpedienteMongo> = {};
    if (filter.numero_hc) query.numero_hc = filter.numero_hc;
    if (filter.paciente_pg_id) query.paciente_pg_id = filter.paciente_pg_id;
    const filas = await withMongo(() => coleccion().aggregate<Identidad & { atenciones: AtencionClinica }>([
      { $match: query },
      { $unwind: "$atenciones" },
      { $match: {
        "atenciones.huella_solicitud": { $type: "string" },
        ...(filter.formato ? { "atenciones.formato": filter.formato } : {}),
      } },
      { $sort: { "atenciones.datos.fecha_atencion": -1, "atenciones.datos.hora_atencion": -1, "atenciones.id_atencion": -1 } },
      { $skip: (filter.page - 1) * filter.limit },
      { $limit: filter.limit },
      { $project: { ...identidad, atenciones: 1 } },
    ]).toArray());
    return filas.map((fila) => serializar(fila, fila.atenciones));
  },

  async findById(id: string): Promise<HistoriaClinica | null> {
    const encontrada = await atencionPorId(id);
    return encontrada ? serializar(encontrada.documento, encontrada.atencion) : null;
  },

  async append(paciente: PacienteClinico, etapaVida: string | null, atencion: AtencionClinica) {
    let documento = await expediente(paciente);
    if (!documento) {
      if (!etapaVida) throw new ConflictError("Selecciona la etapa de vida para abrir el expediente.");
      // La clave determinista evita dos aperturas simultáneas desde CliniMind.
      const nuevo: ExpedienteMongo = {
        _id: new ObjectId("0000000000000000" + paciente.paciente_pg_id.toString(16).padStart(8, "0")),
        paciente_pg_id: paciente.paciente_pg_id,
        numero_hc: paciente.numero_hc,
        dni: paciente.dni,
        etapa_vida: etapaVida,
        fecha_apertura: atencion.creado_en,
        atenciones: [atencion],
      };
      try {
        await withMongo(() => coleccion().insertOne(nuevo));
        return { creada: true, historia: serializar(nuevo, atencion), expediente: mostrarCabecera(nuevo) };
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
        documento = await expediente(paciente);
        if (!documento) throw new ConflictError("No se pudo abrir un expediente único para el paciente.");
      }
    }

    const result = await withMongo(() => coleccion().updateOne(
      { _id: documento._id, "atenciones.id_atencion": { $ne: atencion.id_atencion } },
      { $push: { atenciones: atencion } },
    ));
    if (result.modifiedCount > 0) {
      return { creada: true, historia: serializar(documento, atencion), expediente: mostrarCabecera(documento) };
    }
    const anterior = await atencionPorId(atencion.id_atencion, documento._id);
    if (!anterior || anterior.atencion.huella_solicitud !== atencion.huella_solicitud) {
      throw new ConflictError("El expediente cambió o el identificador de la solicitud ya se usó con otros datos.");
    }
    return { creada: false, historia: serializar(anterior.documento, anterior.atencion), expediente: mostrarCabecera(anterior.documento) };
  },

  async update(id: string, datos: DatosHistoria): Promise<HistoriaClinica | null> {
    const cambios = Object.fromEntries(Object.entries(datos).map(([clave, valor]) => [`atenciones.$.datos.${clave}`, valor]));
    const documento = await withMongo(() => coleccion().findOneAndUpdate(
      { atenciones: { $elemMatch: { id_atencion: id, huella_solicitud: { $type: "string" } } } },
      { $set: { ...cambios, "atenciones.$.actualizado_en": new Date() } },
      { returnDocument: "after", projection: { ...identidad, atenciones: { $elemMatch: { id_atencion: id } } } },
    ));
    const atencion = documento?.atenciones[0];
    return documento && atencion && esAtencion(atencion) ? serializar(documento, atencion) : null;
  },

  async remove(id: string): Promise<boolean> {
    const result = await withMongo(() => coleccion().updateOne(
      { "atenciones.id_atencion": id },
      { $pull: { atenciones: { id_atencion: id, huella_solicitud: { $type: "string" } } } },
    ));
    return result.modifiedCount > 0;
  },
};
