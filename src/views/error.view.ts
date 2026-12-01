import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { env } from "@/config/env";
import type { ApiResponse } from "@/models/base.model";

/**
 * Capa View de errores: convierte cualquier excepción controlada o inesperada
 * en una respuesta HTTP JSON limpia sin filtrar detalles sensibles en producción.
 */
export const ErrorView = {
  fromError(error: unknown) {
    if (error instanceof AppError) {
      const body: ApiResponse<null> = {
        success: false,
        message: error.message,
        error: {
          code: error.code,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      };
      return NextResponse.json(body, { status: error.statusCode });
    }

    const message =
      error instanceof Error && env.nodeEnv !== "production"
        ? error.message
        : "Error interno del servidor";

    if (env.nodeEnv !== "production") {
      console.error("[CliniMind Backend Error]", error);
    }

    const body: ApiResponse<null> = {
      success: false,
      message,
      error: {
        code: "INTERNAL_ERROR",
      },
    };
    return NextResponse.json(body, { status: 500 });
  },
};
