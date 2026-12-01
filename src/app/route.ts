import { JsonView } from "@/views/json.view";

export async function GET() {
  return JsonView.ok(
    {
      service: "CliniMind Backend API",
      version: "1.0.0",
      health: "/api/health",
      baseApi: "/api/v1",
    },
    "Servidor CliniMind operativo"
  );
}
