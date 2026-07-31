import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatoria"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET debe tener al menos 16 caracteres"),
  FRONTEND_URL: z.string().url().default("http://localhost:5173"),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error("Variables de entorno inválidas:", result.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = result.data;

