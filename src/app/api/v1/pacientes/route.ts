import type { NextRequest } from "next/server";
import { PacienteController } from "@/controllers/paciente.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling((request: NextRequest) =>
  PacienteController.index(request)
);

export const POST = withErrorHandling((request: NextRequest) =>
  PacienteController.store(request)
);
