import { BadRequestError } from "@/lib/errors";
import type { CampoHistoria, CampoSimple, FormatoHistoria } from "@/models/historia-formatos";
import type { DatosHistoria, ValorSimple } from "@/models/historia.model";

export function objetoHistoria(value: unknown, etiqueta: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new BadRequestError(`${etiqueta} debe ser un objeto JSON.`);
  }
  return value as Record<string, unknown>;
}

function fechaValida(value: string): boolean {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/;

function validarSimple(campo: CampoSimple, value: unknown, ruta: string): ValorSimple {
  switch (campo.tipo) {
    case "texto":
    case "textarea":
      if (typeof value === "string" && value.trim() && value.trim().length <= campo.maxLongitud) return value.trim();
      break;
    case "numero": {
      if (typeof value !== "number" || !Number.isFinite(value)) break;
      const escala = 10 ** campo.decimales;
      const escalado = value * escala;
      const tolerancia = Number.EPSILON * Math.max(1, Math.abs(escalado));
      if (value >= campo.minimo && value <= campo.maximo && Math.abs(escalado - Math.round(escalado)) <= tolerancia) return value;
      break;
    }
    case "booleano":
      if (typeof value === "boolean") return value;
      break;
    case "date":
      if (typeof value === "string" && fechaValida(value)) return value;
      break;
    case "time":
      if (typeof value === "string" && horaValida.test(value)) return value;
      break;
    case "datetime-local":
      if (typeof value === "string" && value.length === 16 && value[10] === "T" &&
          fechaValida(value.slice(0, 10)) && horaValida.test(value.slice(11))) return value;
      break;
  }
  throw new BadRequestError(`El campo «${campo.etiqueta}» tiene un valor inválido.`, { campo: ruta });
}

function validarCampos<T extends CampoHistoria>(
  campos: T[],
  entrada: unknown,
  ruta: string,
  parcial: boolean,
  leer: (campo: T, value: unknown, ruta: string) => DatosHistoria[string],
): DatosHistoria {
  const datos = objetoHistoria(entrada, ruta);
  const claves = new Set(campos.map(({ clave }) => clave));
  if (Object.keys(datos).some((clave) => !claves.has(clave))) {
    throw new BadRequestError(`Hay campos ajenos al formato en ${ruta}.`);
  }
  const normalizados: DatosHistoria = {};
  for (const campo of campos) {
    const ubicacion = `${ruta}.${campo.clave}`;
    const value = datos[campo.clave];
    if (value === undefined) {
      if (!parcial && "requerido" in campo && campo.requerido) {
        throw new BadRequestError(`Completa el campo «${campo.etiqueta}».`, { campo: ubicacion });
      }
      continue;
    }
    normalizados[campo.clave] = leer(campo, value, ubicacion);
  }
  return normalizados;
}

export function validarDatosHistoria(formato: FormatoHistoria, datos: unknown, parcial = false): DatosHistoria {
  return validarCampos(formato.secciones.flatMap(({ campos }) => campos), datos, "datos", parcial, (campo, valor, ruta) => {
    if (campo.tipo !== "repetible") return validarSimple(campo, valor, ruta);
    if (!Array.isArray(valor) || valor.length > 100) {
      throw new BadRequestError(`«${campo.etiqueta}» admite hasta 100 filas.`, { campo: ruta });
    }
    return valor.map((fila, index) =>
      validarCampos(campo.campos, fila, `${ruta}[${index}]`, false, validarSimple) as Record<string, ValorSimple>
    );
  });
}
