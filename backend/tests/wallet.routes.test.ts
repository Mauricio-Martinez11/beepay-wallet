import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { env } from "../src/config/env.js";
import { pool } from "../src/database/pool.js";

type TestUser = { id: string; email: string };

let mauricio: TestUser;
let lucas: TestUser;
let senderToken: string;

beforeAll(async () => {
  const schemaPath = fileURLToPath(new URL("../src/database/schema.sql", import.meta.url));
  await pool.query(await readFile(schemaPath, "utf8"));
});

beforeEach(async () => {
  await pool.query("TRUNCATE TABLE transfers, users CASCADE");

  const result = await pool.query<TestUser>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Mauricio Martinez', 'mauri@gmail.com', 'hash-no-usado'),
            ('Lucas', 'lucas@gmail.com', 'hash-no-usado')
     RETURNING id, email`,
  );

  mauricio = result.rows.find((user) => user.email === "mauri@gmail.com")!;
  lucas = result.rows.find((user) => user.email === "lucas@gmail.com")!;
  senderToken = jwt.sign({}, env.JWT_SECRET, { subject: mauricio.id, expiresIn: "1h" });
});

afterAll(async () => {
  await pool.end();
});

describe("POST /api/transfers", () => {
  it("rechaza un monto igual a cero sin cambiar los saldos", async () => {
    const response = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${senderToken}`)
      .send({ recipientEmail: lucas.email, amount: 0 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("El monto debe ser mayor a 0.");
    await expectBalances(100_000, 100_000);
  });

  it("rechaza una transferencia cuando el saldo es insuficiente", async () => {
    const response = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${senderToken}`)
      .send({ recipientEmail: lucas.email, amount: 2_000 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Saldo insuficiente.");
    await expectBalances(100_000, 100_000);
  });

  it("rechaza una transferencia al mismo usuario", async () => {
    const response = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${senderToken}`)
      .send({ recipientEmail: mauricio.email, amount: 100 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("No podés transferirte dinero a vos mismo.");
    await expectBalances(100_000, 100_000);
  });

  it("transfiere el dinero y registra el movimiento de forma atómica", async () => {
    const response = await request(app)
      .post("/api/transfers")
      .set("Authorization", `Bearer ${senderToken}`)
      .send({ recipientEmail: lucas.email, amount: 100, description: "Almuerzo" });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Transferencia realizada.");
    await expectBalances(90_000, 110_000);

    const transfers = await pool.query(
      `SELECT sender_id, receiver_id, amount_cents, description FROM transfers`,
    );
    expect(transfers.rows).toHaveLength(1);
    expect(transfers.rows[0]).toMatchObject({
      sender_id: mauricio.id,
      receiver_id: lucas.id,
      amount_cents: "10000",
      description: "Almuerzo",
    });
  });
});

async function expectBalances(expectedMauricio: number, expectedLucas: number) {
  const result = await pool.query<{ email: string; balance_cents: string }>(
    "SELECT email, balance_cents FROM users ORDER BY email",
  );
  const balances = Object.fromEntries(
    result.rows.map((user) => [user.email, Number(user.balance_cents)]),
  );

  expect(balances[mauricio.email]).toBe(expectedMauricio);
  expect(balances[lucas.email]).toBe(expectedLucas);
}
