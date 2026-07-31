import { Router } from "express";
import { z } from "zod";
import { pool } from "../database/pool.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/error.js";

export const walletRouter = Router();
walletRouter.use(requireAuth);


walletRouter.get("/me", async (req, res) => {
  const result = await pool.query(
    "SELECT id, name, email, balance_cents, created_at FROM users WHERE id = $1",
    [req.userId],
  );
  if (!result.rows[0]) throw new ApiError(404, "Usuario no encontrado.");
  const row = result.rows[0];
  res.json({ ...row, balance_cents: Number(row.balance_cents) });
});

const transferSchema = z.object({
  recipientEmail: z.string().trim().email("Ingresá un email válido.").transform((v) => v.toLowerCase()),
  amount: z.number().positive("El monto debe ser mayor a 0.").multipleOf(0.01, "El monto admite hasta 2 decimales.").finite(),
  description: z.string().trim().max(200, "La descripción no puede superar 200 caracteres.").optional(),
});


walletRouter.post("/transfers", async (req, res) => {
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "Datos inválidos.");

  const amountCents = Math.round(parsed.data.amount * 100);
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new ApiError(400, "El monto debe ser mayor a 0 y tener hasta 2 decimales.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const senderResult = await client.query<{ id: string; email: string; balance_cents: string }>(
      "SELECT id, email, balance_cents FROM users WHERE id = $1 FOR UPDATE",
      [req.userId],
    );
    const sender = senderResult.rows[0];
    if (!sender) throw new ApiError(404, "Usuario emisor no encontrado.");

    const receiverResult = await client.query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1",
      [parsed.data.recipientEmail],
    );
    const receiver = receiverResult.rows[0];
    if (!receiver) throw new ApiError(404, "No existe un usuario con ese email.");
    if (receiver.id === sender.id) throw new ApiError(400, "No podés transferirte dinero a vos mismo.");
    if (Number(sender.balance_cents) < amountCents) throw new ApiError(400, "Saldo insuficiente.");

    await client.query("UPDATE users SET balance_cents = balance_cents - $1 WHERE id = $2", [
      amountCents, sender.id,
    ]);
    await client.query("UPDATE users SET balance_cents = balance_cents + $1 WHERE id = $2", [
      amountCents, receiver.id,
    ]);

    const transfer = await client.query(
      `INSERT INTO transfers (sender_id, receiver_id, amount_cents, description)
       VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
      [sender.id, receiver.id, amountCents, parsed.data.description || null],
    );

    await client.query("COMMIT");
    res.status(201).json({ message: "Transferencia realizada.", transfer: transfer.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});


walletRouter.get("/transfers", async (req, res) => {
  const result = await pool.query(
    `SELECT t.id, t.amount_cents, t.description, t.created_at,
       CASE WHEN t.sender_id = $1 THEN 'sent' ELSE 'received' END AS type,
       CASE WHEN t.sender_id = $1 THEN receiver.name ELSE sender.name END AS counterpart_name,
       CASE WHEN t.sender_id = $1 THEN receiver.email ELSE sender.email END AS counterpart_email
     FROM transfers t
     JOIN users sender ON sender.id = t.sender_id
     JOIN users receiver ON receiver.id = t.receiver_id
     WHERE t.sender_id = $1 OR t.receiver_id = $1
     ORDER BY t.created_at DESC`,
    [req.userId],
  );
  res.json(result.rows.map((row) => ({ ...row, amount_cents: Number(row.amount_cents) })));
});
