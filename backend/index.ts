import cookieParser from "cookie-parser";
import express from "express";
import { pool } from "./src/db/pool.js";
import { errorHandler } from "./src/middleware/error-handler.js";
import { securityHeaders } from "./src/middleware/security-headers.js";
import { api } from "./src/router/api.js";

const app = express();
// ไม่บอกว่าใช้ Express
app.disable("x-powered-by");
app.use(securityHeaders);
app.use(express.json());
app.use(cookieParser());

app.use("/api", api);

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1 FROM patients LIMIT 1");
    res.json({ status: "ok", database: "ok" });
  } catch (err) {
    console.error("health check failed:", err);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.use(errorHandler);

const port = Number(process.env.PORT) || 8000;
app.listen(port, (err) => {
  if (err) throw err;
  console.log(`backend listening on :${port}`);
});
