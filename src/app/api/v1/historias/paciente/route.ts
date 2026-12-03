import { HistoriaController } from "@/controllers/historia.controller";
import { withErrorHandling } from "@/middlewares/error-handler";

export const POST = withErrorHandling(HistoriaController.buscarPaciente);
