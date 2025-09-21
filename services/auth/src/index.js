import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { v4 as uuidv4 } from "uuid";

const app = express();
app.use(express.json({ limit: "512kb" }));
app.use(helmet());
app.use(morgan("tiny"));

// CORS is mostly unnecessary when UI is served by same origin through Nginx gateway,
// but we keep it relaxed to simplify local dev.
app.use(cors());

const {
  PORT = 4000,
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
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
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

// Helper to sign JWTs
function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "2h" }
  );
}

app.get("/healthz", (req, res) => res.json({ ok: true }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email, password required" });
    }
    const hash = await bcrypt.hash(password, 10);
    const id = uuidv4();

    const result = await pool.query(
      "INSERT INTO users (id, name, email, password_hash) VALUES ($1,$2,$3,$4) RETURNING id, name, email, created_at",
      [id, name, email.toLowerCase(), hash]
    );

    const user = result.rows[0];
    const token = signToken({ id, email: user.email, name: user.name });
    return res.status(201).json({ token });
  } catch (e) {
    if (e.code === "23505") {
      return res.status(409).json({ error: "Email already registered" });
    }
    console.error(e);
    return res.status(500).json({ error: "Internal error" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "email, password required" });
    }
    const result = await pool.query("SELECT * FROM users WHERE email=$1", [email.toLowerCase()]);
    if (result.rowCount === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = signToken(user);
    return res.json({ token });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Internal error" });
  }
});

// Auth middleware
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

app.get("/api/auth/me", requireAuth, async (req, res) => {
  // Return a safe profile
  res.json({ id: req.user.sub, email: req.user.email, name: req.user.name });
});

app.use((req, res) => res.status(404).json({ error: "not found" }));

init().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`auth service listening on ${PORT}`);
  });
});
