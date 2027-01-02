import type { NextRequest } from "next/server";
import { DerivacionController } from "@/controllers/derivacion.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return DerivacionController.show(request, id);
  }
);

export const PATCH = withErrorHandling(
  async (request: NextRequest, { params }: RouteContext) => {
    const { id } = await params;
    return DerivacionController.update(request, id);
  }
);
