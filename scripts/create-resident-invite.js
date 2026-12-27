import "dotenv/config";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Set DATABASE_URL in .env before generating a resident invitation.");
}

const pool = new Pool({
  connectionString,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 5000,
});

const code = randomBytes(24).toString("base64url");
const codeHash = createHash("sha256").update(code).digest("hex");
const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

try {
  await pool.query(
    "INSERT INTO resident_invites (id, code_hash, expires_at) VALUES ($1, $2, $3)",
    [randomUUID(), codeHash, expiresAt],
  );
  console.log(`One-time resident invitation (expires ${expiresAt.toISOString()}):\n${code}`);
  console.log("Share this code privately. It can be redeemed only once.");
} catch (error) {
  console.error(`Could not create a resident invitation: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
