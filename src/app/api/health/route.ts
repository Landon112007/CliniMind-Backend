import { db } from "@/config/database";
import { withErrorHandling } from "@/middlewares/error-handler";
import { JsonView } from "@/views/json.view";

export const GET = withErrorHandling(async () => {
  const database = await db.healthCheck();
  return JsonView.ok(
    {
      status: "up",
      timestamp: new Date().toISOString(),
      database,
    },
    "Estado del servicio"
  );
});
