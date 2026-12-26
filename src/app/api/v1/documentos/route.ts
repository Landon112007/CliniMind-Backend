import type { NextRequest } from "next/server";
import { DocumentoController } from "@/controllers/documento.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling(async (request: NextRequest) => {
  return DocumentoController.index(request);
});

export const POST = withErrorHandling(async (request: NextRequest) => {
  return DocumentoController.store(request);
});
