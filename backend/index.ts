import express from "express";
import { pool } from "./src/db/pool.js";

const app = express();
app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1 FROM patients LIMIT 1");
    res.json({ status: "ok", database: "ok" });
  } catch (err) {
    console.error("health check failed:", err);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

const port = Number(process.env.PORT) || 4000;
app.listen(port, (err) => {
  if (err) throw err;
  console.log(`backend listening on :${port}`);
});
