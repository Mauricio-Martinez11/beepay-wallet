import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./database/pool.js";

await pool.query("SELECT 1");
app.listen(env.PORT, () => {
  console.log(`API de BeePay disponible en http://localhost:${env.PORT}`);
});

