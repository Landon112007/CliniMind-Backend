import type { NextRequest } from "next/server";
import { HistoriaController } from "@/controllers/historia.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return HistoriaController.show(request, id);
  }
);

export const PATCH = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return HistoriaController.update(request, id);
  }
);

export const DELETE = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return HistoriaController.destroy(request, id);
  }
);
