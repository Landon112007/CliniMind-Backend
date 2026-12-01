import type { NextRequest } from "next/server";
import { AuthController } from "@/controllers/auth.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const POST = withErrorHandling((request: NextRequest) =>
  AuthController.register(request)
);
