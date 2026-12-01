import type { NextRequest } from "next/server";
import { HistoriaController } from "@/controllers/historia.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling((request: NextRequest) =>
  HistoriaController.index(request)
);

export const POST = withErrorHandling((request: NextRequest) =>
  HistoriaController.store(request)
);
