import type { NextRequest } from "next/server";
import { DocumentoController } from "@/controllers/documento.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling((request: NextRequest) =>
  DocumentoController.index(request)
);

export const POST = withErrorHandling((request: NextRequest) =>
  DocumentoController.store(request)
);
