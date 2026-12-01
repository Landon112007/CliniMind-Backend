import { NextResponse } from "next/server";
import type { ApiResponse, PaginationMeta } from "@/models/base.model";

/**
 * Capa View (V en MVC): serializa todas las respuestas exitosas del backend
 * con una estructura JSON uniforme para el frontend.
 */
export const JsonView = {
  ok<T>(data: T, message = "Operación exitosa", meta?: PaginationMeta) {
    const body: ApiResponse<T> = {
      success: true,
      message,
      data,
      ...(meta ? { meta } : {}),
    };
    return NextResponse.json(body, { status: 200 });
  },

  created<T>(data: T, message = "Recurso creado correctamente") {
    const body: ApiResponse<T> = {
      success: true,
      message,
      data,
    };
    return NextResponse.json(body, { status: 201 });
  },

  noContent() {
    return new NextResponse(null, { status: 204 });
  },
};
