import type { NextRequest } from "next/server";
import { UsuarioController } from "@/controllers/usuario.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return UsuarioController.show(request, id);
  }
);

export const PATCH = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return UsuarioController.update(request, id);
  }
);

export const DELETE = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return UsuarioController.destroy(request, id);
  }
);
