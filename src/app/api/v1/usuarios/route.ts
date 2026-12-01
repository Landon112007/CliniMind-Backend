import type { NextRequest } from "next/server";
import { UsuarioController } from "@/controllers/usuario.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling((request: NextRequest) =>
  UsuarioController.index(request)
);

export const POST = withErrorHandling((request: NextRequest) =>
  UsuarioController.store(request)
);
