import type { NextRequest } from "next/server";
import { DocumentoController } from "@/controllers/documento.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return DocumentoController.show(request, id);
  }
);

export const DELETE = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return DocumentoController.destroy(request, id);
  }
);
