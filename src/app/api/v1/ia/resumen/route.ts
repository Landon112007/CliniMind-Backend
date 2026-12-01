import type { NextRequest } from "next/server";
import { IAController } from "@/controllers/ia.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const POST = withErrorHandling((request: NextRequest) =>
  IAController.generateSummary(request)
);
