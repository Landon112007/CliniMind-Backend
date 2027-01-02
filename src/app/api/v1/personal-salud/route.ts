import type { NextRequest } from "next/server";
import { PersonalSaludController } from "@/controllers/personal-salud.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const GET = withErrorHandling((request: NextRequest) =>
  PersonalSaludController.index(request)
);

export const POST = withErrorHandling((request: NextRequest) =>
  PersonalSaludController.store(request)
);
