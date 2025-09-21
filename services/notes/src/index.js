import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import jwt from "jsonwebtoken";
import { Pool } from "pg";
import { v4 as uuidv4 } from "uuid";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(helmet());
app.use(morgan("tiny"));
app.use(cors());

const {
  PORT = 5000,
  DB_HOST = "postgres",
  DB_PORT = 5432,
  DB_USER = "notesuser",
  DB_PASSWORD = "notespass",
  DB_NAME = "notesdb",
  JWT_SECRET = "change-me-in-prod"
} = process.env;

const pool = new Pool({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  max: 10,
  idleTimeoutMillis: 30000
});

async function init() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS notes_user_idx ON notes(user_id);
    `);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    console.error("DB init failed:", e);
    process.exit(1);
  } finally {
    client.release();
  }
}

app.get("/healthz", (req, res) => res.json({ ok: true }));

function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  const [, token] = h.split(" ");
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// List notes
app.get("/api/notes", requireAuth, async (req, res) => {
  const userId = req.user.sub;
  const result = await pool.query(
    "SELECT id, title, content, created_at, updated_at FROM notes WHERE user_id=$1 ORDER BY updated_at DESC",
    [userId]
  );
  res.json(result.rows);
});

// Create note
app.post("/api/notes", requireAuth, async (req, res) => {
  const userId = req.user.sub;
  const { title, content } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: "title and content required" });
  const id = uuidv4();
  const result = await pool.query(
    "INSERT INTO notes (id, user_id, title, content) VALUES ($1,$2,$3,$4) RETURNING id, title, content, created_at, updated_at",
    [id, userId, title, content]
  );
  res.status(201).json(result.rows[0]);
});

// Get one
app.get("/api/notes/:id", requireAuth, async (req, res) => {
  const userId = req.user.sub;
  const id = req.params.id;
  const result = await pool.query(
    "SELECT id, title, content, created_at, updated_at FROM notes WHERE id=$1 AND user_id=$2",
    [id, userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: "not found" });
  res.json(result.rows[0]);
});

// Update
app.put("/api/notes/:id", requireAuth, async (req, res) => {
  const userId = req.user.sub;
  const id = req.params.id;
  const { title, content } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: "title and content required" });
  const result = await pool.query(
    "UPDATE notes SET title=$1, content=$2, updated_at=NOW() WHERE id=$3 AND user_id=$4 RETURNING id, title, content, created_at, updated_at",
    [title, content, id, userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: "not found" });
  res.json(result.rows[0]);
});

// Delete
app.delete("/api/notes/:id", requireAuth, async (req, res) => {
  const userId = req.user.sub;
  const id = req.params.id;
  const result = await pool.query(
    "DELETE FROM notes WHERE id=$1 AND user_id=$2 RETURNING id",
    [id, userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: "not found" });
  res.status(204).end();
});

app.use((req, res) => res.status(404).json({ error: "not found" }));

init().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`notes service listening on ${PORT}`);
  });
});
