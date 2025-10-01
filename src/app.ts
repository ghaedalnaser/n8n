// src/app.ts
import express from "express";
import bodyParser from "body-parser";
import authRoutes from "./routes/auth";
import credRoutes from "./routes/credentials";
import wfRoutes from "./routes/workflows";
import aiGenerate from "./routes/aiGenerate";
import n8nCallbacks from "./routes/n8nCallbacks";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(bodyParser.json({ limit: "2mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/credentials", credRoutes);
app.use("/api/workflows", wfRoutes);
app.use("/api", aiGenerate);
app.use("/api", n8nCallbacks);
app.get("/health", (req, res) => res.json({ ok: true }));

export default app;
