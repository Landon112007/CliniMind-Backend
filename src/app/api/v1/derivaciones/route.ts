import type { NextRequest } from "next/server";
import { DerivacionController } from "@/controllers/derivacion.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling((request: NextRequest) =>
  DerivacionController.index(request)
);

export const POST = withErrorHandling((request: NextRequest) =>
  DerivacionController.store(request)
);
