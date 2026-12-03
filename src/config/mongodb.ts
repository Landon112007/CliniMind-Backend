import { MongoClient, MongoNetworkError, MongoServerError, MongoServerSelectionError } from "mongodb";
import { AppError } from "@/lib/errors";

const globalMongo = globalThis as typeof globalThis & { clinimindMongo?: MongoClient };

export function mongoDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new AppError("MongoDB de historias clínicas todavía no está configurado.", 503, "MONGODB_NOT_CONFIGURED");
  }
  globalMongo.clinimindMongo ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  return globalMongo.clinimindMongo.db(process.env.MONGODB_DATABASE || "historias_clinicas_mongo");
}

export async function withMongo<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof MongoNetworkError || error instanceof MongoServerSelectionError) {
      throw new AppError("MongoDB de historias clínicas no está disponible. Intenta de nuevo.", 503, "MONGODB_UNAVAILABLE");
    }
    if (error instanceof MongoServerError && error.code === 121) {
      throw new AppError("El validador de MongoDB rechazó la estructura de la atención.", 409, "MONGODB_SCHEMA");
    }
    throw error;
  }
}
