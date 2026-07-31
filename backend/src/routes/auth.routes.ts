import bcrypt from "bcrypt";
import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { pool } from "../database/pool.js";
import { ApiError } from "../middleware/error.js";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.string().trim().email("Ingresá un email válido.").transform((v) => v.toLowerCase()),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
});

const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres.").max(100),
});

function tokenFor(id: string) {
  return jwt.sign({}, env.JWT_SECRET, { subject: id, expiresIn: "8h" });
}


authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "Datos inválidos.");

  const { name, email, password } = parsed.data;
  const exists = await pool.query("SELECT 1 FROM users WHERE email = $1", [email]);
  if (exists.rowCount) throw new ApiError(409, "Ya existe una cuenta con ese email.");

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await pool.query<{ id: string; name: string; email: string }>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3) RETURNING id, name, email`,
    [name, email, passwordHash],
  );
  const user = result.rows[0]!;
  res.status(201).json({ token: tokenFor(user.id), user });
});

authRouter.post("/login", async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, "Email o contraseña inválidos.");

  const result = await pool.query<{
    id: string; name: string; email: string; password_hash: string;
  }>("SELECT id, name, email, password_hash FROM users WHERE email = $1", [parsed.data.email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    throw new ApiError(401, "Email o contraseña incorrectos.");
  }
  res.json({
    token: tokenFor(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});

