import type { NextRequest } from "next/server";
import { PacienteController } from "@/controllers/paciente.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return PacienteController.show(request, id);
  }
);

export const PATCH = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return PacienteController.update(request, id);
  }
);

export const DELETE = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return PacienteController.destroy(request, id);
  }
);
