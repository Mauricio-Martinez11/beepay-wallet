import bcrypt from "bcrypt";
import { pool } from "./pool.js";

const passwordHash = await bcrypt.hash("ejemplo123", 12);
const users = [
  ["Mauricio Martinez", "mauri@gmail.com"],
  ["Lucas", "lucas@gmail.com"],
];

for (const [name, email] of users) {
  await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
    [name, email, passwordHash],
  );
}

console.log("Usuarios demo creados. Contraseña para ambos: ejemplo123");
await pool.end();

// Para ejecutar el script de seed, se usa: npm run seed
