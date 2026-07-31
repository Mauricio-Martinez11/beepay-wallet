import { config as loadEnv } from "dotenv";
import pg from "pg";
import { defineConfig } from "vitest/config";

loadEnv({ path: ".env.test" });
loadEnv({ path: ".env" });

const usesAutomaticTestDatabase = !process.env.TEST_DATABASE_URL;

if (usesAutomaticTestDatabase) {
  if (!process.env.DATABASE_URL) {
    throw new Error("Falta DATABASE_URL o TEST_DATABASE_URL para ejecutar los tests.");
  }

  const testUrl = new URL(process.env.DATABASE_URL);
  testUrl.pathname = "/beepay_test";
  process.env.TEST_DATABASE_URL = testUrl.toString();
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

export default defineConfig(async () => {
  if (usesAutomaticTestDatabase) {
    await ensureTestDatabase(process.env.TEST_DATABASE_URL!);
  }

  return {
    test: {
      environment: "node",
      fileParallelism: false,
      sequence: { concurrent: false },
    },
  };
});

async function ensureTestDatabase(testDatabaseUrl: string) {
  const testUrl = new URL(testDatabaseUrl);
  const databaseName = testUrl.pathname.slice(1);

  if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
    throw new Error("El nombre de la base de pruebas no es válido.");
  }

  const adminUrl = new URL(testUrl);
  adminUrl.pathname = "/postgres";
  const client = new pg.Client({ connectionString: adminUrl.toString() });

  try {
    await client.connect();
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [databaseName],
    );
    if (!result.rowCount) {
      await client.query(`CREATE DATABASE "${databaseName}"`);
    }
  } catch (error) {
    throw new Error(
      `No se pudo comprobar o crear la base ${databaseName}. Verificá que PostgreSQL esté encendido y que el usuario de backend/.env pueda crear bases.`,
      { cause: error },
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}
