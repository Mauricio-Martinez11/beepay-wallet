import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const schemaPath = fileURLToPath(new URL("./schema.sql", import.meta.url));
const sql = await readFile(schemaPath, "utf8");
await pool.query(sql);
console.log("Base de datos preparada.");
await pool.end();

