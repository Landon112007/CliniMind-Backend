import { readFile } from "fs/promises";
import path from "path";
import type { NextRequest } from "next/server";
import { requireAuth } from "@/middlewares/auth.middleware";
import { DocumentoService } from "@/services/documento.service";
import { JsonView } from "@/views/json.view";
import { AppError, BadRequestError, NotFoundError } from "@/lib/errors";
import type {
  ArchivoSubido,
  CreateDocumentoDto,
  FormatoDocumento,
  TipoDocumento,
} from "@/models/documento.model";

const TIPOS_DOCUMENTO = [
  "HC_FISICA_ANTIGUA",
  "LABORATORIO",
  "IMAGENES",
  "OTRO",
] as const;

const FORMATOS: Record<string, FormatoDocumento> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
};

const MIME_POR_FORMATO: Record<string, string> = {
  PDF: "application/pdf",
  JPG: "image/jpeg",
  PNG: "image/png",
};

const TAMANO_MAXIMO = 10 * 1024 * 1024; // 10 MB

const RAIZ_UPLOADS = path.resolve(process.cwd(), "uploads");

function parseTipoDocumento(valor: FormDataEntryValue | null): TipoDocumento {
  const raw = String(valor ?? "OTRO").trim().toUpperCase();
  return (TIPOS_DOCUMENTO as readonly string[]).includes(raw)
    ? (raw as TipoDocumento)
    : "OTRO";
}

function parseFormato(file: File): FormatoDocumento {
  const formato = FORMATOS[file.type];
  if (!formato) {
    throw new BadRequestError("Formato no permitido. Solo se aceptan PDF, JPG o PNG.");
  }
  return formato;
}

function parseEntero(
  valor: FormDataEntryValue | string | null,
  campo: string,
): number {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) {
    throw new BadRequestError(`El campo ${campo} es obligatorio.`);
  }
  return n;
}

function nombreSeguro(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Convierte la ruta relativa guardada en BD ("/uploads/hc/...") en una
 * ruta absoluta dentro de uploads/, rechazando cualquier intento de salir.
 */
function resolverRutaArchivo(rutaArchivo: string): string {
  const relativa = rutaArchivo.replace(/^\/?uploads[\\/]/, "");
  const absoluta = path.resolve(RAIZ_UPLOADS, relativa);

  if (absoluta !== RAIZ_UPLOADS && !absoluta.startsWith(RAIZ_UPLOADS + path.sep)) {
    throw new BadRequestError("Ruta de archivo inválida.");
  }
  return absoluta;
}

export const DocumentoController = {
  async index(request: NextRequest) {
    await requireAuth(request);

    const idPacienteRaw = request.nextUrl.searchParams.get("id_paciente");
    if (!idPacienteRaw) {
      throw new BadRequestError("Falta el parámetro id_paciente.");
    }

    const idPaciente = parseEntero(idPacienteRaw, "id_paciente");
    const documentos = await DocumentoService.listByPaciente(idPaciente);
    return JsonView.ok(documentos, "Documentos del paciente");
  },

  async store(request: NextRequest) {
    const user = await requireAuth(request);

    const formData = await request.formData();

    const file = formData.get("archivo");
    if (!(file instanceof File)) {
      throw new BadRequestError("El archivo es obligatorio.");
    }

    if (file.size === 0) {
      throw new BadRequestError("El archivo está vacío.");
    }

    if (file.size > TAMANO_MAXIMO) {
      throw new BadRequestError("El archivo supera el límite de 10 MB.");
    }

    parseFormato(file);

    const idPaciente = parseEntero(formData.get("id_paciente"), "id_paciente");

    const dto: CreateDocumentoDto = {
      id_paciente: idPaciente,
      id_usuario_subida: user.id_usuario,
      titulo: String(formData.get("titulo") ?? "").trim(),
      tipo_documento: parseTipoDocumento(formData.get("tipo_documento")),
      fecha_documento_original:
        (formData.get("fecha_documento_original") as string | null) || null,
      resumen_manual: (formData.get("resumen_manual") as string | null) || null,
    };

    const carpeta = `hc/HC-${String(idPaciente).padStart(6, "0")}`;
    const nombreArchivo = `${Date.now()}-${nombreSeguro(file.name)}`;

    const archivo: ArchivoSubido = {
      nombre_original: file.name,
      archivo: `${carpeta}/${nombreArchivo}`,
      tipo_mime: file.type || "application/octet-stream",
      tamano: file.size,
    };

    const contenido = Buffer.from(await file.arrayBuffer());
    const created = await DocumentoService.register(dto, archivo, contenido);
    return JsonView.created(created, "Documento registrado correctamente");
  },

  async show(request: NextRequest, rawId: string) {
    await requireAuth(request);

    const id = parseEntero(rawId, "id");
    const documento = await DocumentoService.getById(id);

    if (!documento) {
      throw new NotFoundError("Documento no encontrado.");
    }
    return JsonView.ok(documento, "Documento encontrado");
  },

  async download(request: NextRequest, rawId: string) {
    await requireAuth(request);

    const id = parseEntero(rawId, "id");
    const documento = await DocumentoService.getById(id);

    if (!documento) {
      throw new NotFoundError("Documento no encontrado.");
    }

    const absoluta = resolverRutaArchivo(documento.ruta_archivo);

    let contenido: Buffer;
    try {
      contenido = await readFile(absoluta);
    } catch {
      throw new NotFoundError("El archivo no existe en el servidor.");
    }

    const nombreDescarga = path.basename(absoluta);

    const tipoMime =
      (documento.formato && MIME_POR_FORMATO[documento.formato]) ||
      "application/octet-stream";

    return new Response(new Uint8Array(contenido), {
      status: 200,
      headers: {
        "Content-Type": tipoMime,
        "Content-Disposition": `inline; filename="${nombreDescarga}"`,
        "Content-Length": String(contenido.length),
        "Cache-Control": "private, no-store",
      },
    });
  },

  async destroy(request: NextRequest, rawId: string) {
    await requireAuth(request);

    const id = parseEntero(rawId, "id");
    await DocumentoService.remove(id);
    return JsonView.ok(null, "Documento eliminado correctamente");
  },
};
