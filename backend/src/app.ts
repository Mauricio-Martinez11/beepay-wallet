import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.routes.js";
import { walletRouter } from "./routes/wallet.routes.js";

export const app = express();
app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json({ limit: "20kb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRouter);
app.use("/api", walletRouter);
app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada." }));
app.use(errorHandler);

